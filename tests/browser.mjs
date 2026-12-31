// Layout and behaviour checks in headless Chrome, driven over its DevTools protocol. No packages needed.
// Usage: node tests/browser.mjs [suite…] [--pages=a.html,b.html]
//   suites: layout, menu, home, resume, posts (none named runs every suite that has tests)
//   --pages limits layout and menu to these pages; without it they cover every page
// Set CHROME to use a Chrome binary from another location.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SUITES = ['layout', 'menu', 'home', 'resume', 'posts'];
const PRIVATE = /^(docs|\.superpowers|\.git)(\/|$)/;
const LOAD_TIMEOUT = 15_000;
const TEST_TIMEOUT = 60_000;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.pdf': 'application/pdf', '.woff2': 'font/woff2',
};

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const matches = (url, pattern) => pattern instanceof RegExp ? pattern.test(url) : url.includes(pattern);

export function check(condition, message) {
  if (!condition) throw new Error(message);
}

const tests = [];
export function test(suite, name, fn) {
  tests.push({ suite, name, fn });
}

// Serves the repo under /website/, as GitHub Pages does, so root-absolute links break here too.
async function serve() {
  const server = http.createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    let file = path.posix.normalize(decodeURIComponent(pathname)).replace(/^\/website\//, '');
    if (file === '' || file.endsWith('/')) file += 'index.html';
    const full = path.join(ROOT, file);
    if (file.startsWith('/') || PRIVATE.test(file) || !existsSync(full) || !statSync(full).isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream' });
    res.end(readFileSync(full));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } };
}

async function launchChrome() {
  const profile = mkdtempSync(path.join(os.tmpdir(), 'site-tests-'));
  const child = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--hide-scrollbars', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const removeProfile = () => rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  // Covers Ctrl+C and crashes, where close() below never runs.
  const onExit = () => { child.kill('SIGKILL'); try { removeProfile(); } catch {} };
  process.once('exit', onExit);

  const address = await new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(() => reject(new Error(`Chrome did not start:\n${output}`)), 20_000);
    child.stderr.on('data', chunk => {
      output += chunk;
      const found = output.match(/DevTools listening on (ws:\S+)/);
      if (found) { clearTimeout(timer); resolve(found[1]); }
    });
    child.once('error', reject);
    child.once('exit', code => reject(new Error(`Chrome exited early (${code}):\n${output}`)));
  });

  const socket = new WebSocket(address);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = () => reject(new Error('cannot connect to Chrome')); });
  const pending = new Map();
  const sessions = new Map();
  let lastId = 0;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (!message.id) return sessions.get(message.sessionId)?.(message.method, message.params);
    const { resolve, reject, method } = pending.get(message.id);
    pending.delete(message.id);
    message.error ? reject(new Error(`${method}: ${message.error.message}`)) : resolve(message.result);
  };
  socket.onclose = () => pending.forEach(({ reject }) => reject(new Error('Chrome closed')));

  return {
    sessions,
    send: (method, params = {}, sessionId) => new Promise((resolve, reject) => {
      pending.set(++lastId, { resolve, reject, method });
      socket.send(JSON.stringify({ id: lastId, method, params, sessionId }));
    }),
    async close() {
      if (child.exitCode === null && child.signalCode === null) {
        const gone = new Promise(resolve => child.once('exit', resolve));
        child.kill();
        const force = setTimeout(() => child.kill('SIGKILL'), 5000);
        await gone;
        clearTimeout(force);
      }
      removeProfile();
      process.off('exit', onExit);
    },
  };
}

// One tab in its own private context, so tests share no cache, storage or stubs.
async function openPage(chrome, origin) {
  const { browserContextId } = await chrome.send('Target.createBrowserContext');
  const { targetId } = await chrome.send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await chrome.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => chrome.send(method, params, sessionId);

  const seen = new Map();
  const problems = [];
  // No test may reach the real contact form; page.stub() can answer for it instead.
  const stubs = [{ pattern: /formspree\.io/i, fail: true }];
  const loaded = new Set();
  let onLoad = () => {};

  async function answer({ requestId, request }) {
    const stub = stubs.findLast(s => matches(request.url, s.pattern));
    if (!stub) return send('Fetch.continueRequest', { requestId });
    if (stub.fail) return send('Fetch.failRequest', { requestId, errorReason: 'InternetDisconnected' });
    const body = typeof stub.body === 'string' ? stub.body : JSON.stringify(stub.body ?? {});
    return send('Fetch.fulfillRequest', {
      requestId,
      responseCode: request.method === 'OPTIONS' ? 204 : stub.status ?? 200,
      responseHeaders: Object.entries({
        'Content-Type': typeof stub.body === 'string' ? 'text/plain' : 'application/json',
        'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*',
      }).map(([name, value]) => ({ name, value })),
      body: request.method === 'OPTIONS' ? '' : Buffer.from(body).toString('base64'),
    });
  }

  const local = url => url?.startsWith(origin);
  const events = {
    'Page.lifecycleEvent': ({ name, loaderId }) => { if (name === 'load') { loaded.add(loaderId); onLoad(); } },
    // A request paused while the tab closes can no longer be answered; that is harmless.
    'Fetch.requestPaused': event => answer(event).catch(() => {}),
    'Network.requestWillBeSent': ({ requestId, request }) => {
      // Skips the browser's own CORS preflights, so counts show what the page sent.
      if (request.method !== 'OPTIONS') seen.set(requestId, { url: request.url, method: request.method, body: request.postData });
    },
    'Network.responseReceived': ({ response }) => {
      if (local(response.url) && response.status >= 400) problems.push(`${response.status} ${response.url}`);
    },
    'Network.loadingFailed': ({ requestId, errorText, canceled }) => {
      const url = seen.get(requestId)?.url;
      if (local(url) && !canceled) problems.push(`${errorText} ${url}`);
    },
    'Runtime.exceptionThrown': ({ exceptionDetails: d }) => problems.push(d.exception?.description ?? d.text),
    'Runtime.consoleAPICalled': ({ type, args }) => {
      if (type === 'error' || type === 'assert') problems.push(`console: ${args.map(a => a.value ?? a.description).join(' ')}`);
    },
    // Failed requests are judged above, where same-origin and external ones can be told apart.
    'Log.entryAdded': ({ entry }) => {
      if (entry.level === 'error' && entry.source !== 'network' && !(entry.url && !local(entry.url))) problems.push(`console: ${entry.text}`);
    },
  };
  chrome.sessions.set(sessionId, (method, params) => events[method]?.(params));

  await Promise.all(['Page', 'Network', 'Runtime', 'Log'].map(domain => send(`${domain}.enable`)));
  await send('Page.setLifecycleEventsEnabled', { enabled: true });
  await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });

  const page = {
    // Raw protocol access, for anything not covered here (print media, PDF, screenshots).
    send,
    // Opens a path from the repo root, such as 'pages/blog.html#notes'.
    async goto(file) {
      const url = new URL(file, `${origin}/website/`).href;
      const { loaderId, errorText } = await send('Page.navigate', { url });
      check(!errorText, `cannot open ${file}: ${errorText}`);
      if (!loaderId) return; // Only the #fragment changed.
      const done = new Promise(resolve => { onLoad = () => loaded.has(loaderId) && resolve(true); onLoad(); });
      // A slow external font or image must not hold the test up: stop waiting for it and carry on.
      if (!await Promise.race([done, sleep(LOAD_TIMEOUT)])) await send('Page.stopLoading');
    },
    size: (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }),
    // Evaluates a JavaScript expression in the page, awaiting promises, and returns its JSON value.
    async eval(expression) {
      const { result, exceptionDetails: error } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
      check(!error, `eval failed: ${error?.exception?.description ?? error?.text}`);
      return result.value;
    },
    // Real mouse click in the middle of the element, so an element covered by another one fails.
    async click(selector) {
      const at = await page.eval(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return 'not found';
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
        const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
        const top = document.elementFromPoint(x, y);
        return r.width && el.contains(top) ? { x, y } : 'hidden or covered';
      })()`);
      check(typeof at === 'object', `cannot click ${selector}: ${at}`);
      for (const type of ['mousePressed', 'mouseReleased'])
        await send('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 });
    },
    // Real key press: 'Tab', 'Escape' or 'Enter'.
    async press(key) {
      const code = { Tab: 9, Escape: 27, Enter: 13 }[key];
      check(code, `unsupported key: ${key}`);
      const event = { key, code: key, windowsVirtualKeyCode: code };
      await send('Input.dispatchKeyEvent', { type: 'keyDown', ...event, ...(key === 'Enter' && { text: '\r' }) });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
    },
    // Call before goto().
    async emulate({ reducedMotion, js }) {
      if (reducedMotion !== undefined)
        await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reducedMotion ? 'reduce' : 'no-preference' }] });
      if (js !== undefined) await send('Emulation.setScriptExecutionDisabled', { value: !js });
    },
    // Answers matching requests itself: { status, body } replies, { fail: true } acts like no network. The latest match wins.
    stub(pattern, { status, body, fail } = {}) { stubs.push({ pattern, status, body, fail }); },
    // Requests made so far as { url, method, body }. Patterns are part of the URL, or a RegExp.
    requests: pattern => [...seen.values()].filter(r => matches(r.url, pattern)),
    // Console errors, uncaught exceptions and failed same-origin requests so far.
    errors: () => [...problems],
  };
  const close = async () => {
    await chrome.send('Target.disposeBrowserContext', { browserContextId });
    chrome.sessions.delete(sessionId);
  };
  return { page, close };
}

// Runs the registered tests of these suites; returns true if all passed.
export async function run(suites) {
  for (const suite of suites) {
    if (tests.some(t => t.suite === suite)) continue;
    console.log(`FAIL ${suite}: ${SUITES.includes(suite) ? 'no tests yet' : `unknown suite, use ${SUITES.join(', ')}`}`);
    return false;
  }
  let failures = 0;
  let chrome;
  const server = await serve();
  try {
    chrome = await launchChrome();
    for (const { suite, name, fn } of tests.filter(t => suites.includes(t.suite))) {
      const { page, close } = await openPage(chrome, server.origin);
      let timer;
      try {
        await Promise.race([fn(page), new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error(`took longer than ${TEST_TIMEOUT / 1000}s`)), TEST_TIMEOUT);
        })]);
        console.log(`ok   ${suite}: ${name}`);
      } catch (error) {
        failures++;
        console.log(`FAIL ${suite}: ${name}: ${error.message}`);
      } finally {
        clearTimeout(timer);
        await close();
      }
    }
  } finally {
    await chrome?.close();
    server.close();
  }
  return failures === 0;
}

function allPages() {
  return execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '*.html', ':!google*.html', ':!tools'], { cwd: ROOT, encoding: 'utf8' })
    .split('\0').filter(f => f && !PRIVATE.test(f) && existsSync(path.join(ROOT, f)));
}

function sharedTests(pages) {
  for (const file of pages) {
    for (const width of [360, 768, 1440]) {
      test('layout', `${file} at ${width}`, async page => {
        await page.size(width, 900);
        await page.goto(file);
        const wide = await page.eval('({ content: document.documentElement.scrollWidth, window: innerWidth })');
        check(wide.window === width, `window is ${wide.window}px wide, not ${width}px`);
        check(wide.content <= wide.window, `scrolls sideways: content is ${wide.content}px wide`);
        // External images may be unreachable from here, so only this site's own images are required.
        const broken = await page.eval(`(async () => {
          for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
            scrollTo({ top: y, behavior: 'instant' });
            await new Promise(r => setTimeout(r, 30));
          }
          const own = [...document.images].filter(i => new URL(i.currentSrc || i.src, location).origin === location.origin);
          for (let i = 0; i < 50 && own.some(i => !i.complete); i++) await new Promise(r => setTimeout(r, 100));
          return own.filter(i => !i.naturalWidth).map(i => i.getAttribute('src'));
        })()`);
        check(!broken.length, `images did not load: ${broken.join(', ')}`);
        check(!page.errors().length, page.errors().join('; '));
      });
    }

    // Boxes of the menu button, nav, nav links and h1; null when not rendered.
    const boxes = `(() => {
      const box = el => { const r = el?.getBoundingClientRect(); return r?.width && r.height && getComputedStyle(el).visibility === 'visible' ? { top: r.top, bottom: r.bottom } : null; };
      return {
        button: box(document.querySelector('.menu')), nav: box(document.querySelector('#nav')), h1: box(document.querySelector('h1')),
        links: [...document.querySelectorAll('#nav a')].filter(box).length,
        expanded: document.querySelector('.menu')?.getAttribute('aria-expanded'),
      };
    })()`;

    test('menu', `${file} opens and closes at 360`, async page => {
      await page.size(360, 740);
      await page.goto(file);
      let now = await page.eval(boxes);
      check(now.button, 'Menu button is not visible');
      check(!now.nav, 'nav is visible before the menu is opened');
      check(now.expanded === 'false', `aria-expanded is ${now.expanded} before the menu is opened`);
      check(now.h1.top >= now.button.bottom, 'header covers the h1');

      await page.click('.menu');
      now = await page.eval(boxes);
      check(now.links === 5, `${now.links} of 5 links visible after opening`);
      check(now.expanded === 'true', `aria-expanded is ${now.expanded} after opening`);
      check(now.h1.top >= now.nav.bottom, 'open menu covers the h1');

      await page.press('Tab');
      check(await page.eval(`document.activeElement === document.querySelector('#nav a')`), 'Tab does not move from the button to the first link');
      await page.press('Escape');
      now = await page.eval(boxes);
      check(!now.nav && now.expanded === 'false', 'Escape does not close the menu');
      check(await page.eval(`document.activeElement.matches('.menu')`), 'Escape does not return focus to the button');
    });

    test('menu', `${file} closes when a link is followed at 360`, async page => {
      await page.size(360, 740);
      await page.goto(file);
      await page.click('.menu');
      // Stay on the page: only same-page links leave the menu on screen in real use.
      await page.eval(`document.querySelector('#nav a').addEventListener('click', e => e.preventDefault())`);
      await page.click('#nav a');
      check(!(await page.eval(boxes)).nav, 'menu stays open');
    });

    test('menu', `${file} shows its links without JavaScript at 360`, async page => {
      await page.emulate({ js: false });
      await page.size(360, 740);
      await page.goto(file);
      const now = await page.eval(boxes);
      check(now.links === 5, `${now.links} of 5 links visible`);
      check(!now.button, 'Menu button shows although it cannot work');
      check(now.h1.top >= now.nav.bottom, 'nav covers the h1');
    });

    test('menu', `${file} shows its links without a button at 1440`, async page => {
      await page.size(1440, 900);
      await page.goto(file);
      const now = await page.eval(boxes);
      check(now.links === 5, `${now.links} of 5 links visible`);
      check(!now.button, 'Menu button is visible');
    });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => process.exit(130));
  const args = process.argv.slice(2);
  const pages = args.find(a => a.startsWith('--pages='))?.slice('--pages='.length).split(',').filter(Boolean);
  const named = args.filter(a => !a.startsWith('--'));
  sharedTests(pages ?? allPages());
  const ok = await run(named.length ? named : SUITES.filter(s => tests.some(t => t.suite === s)));
  process.exit(ok ? 0 : 1);
}
