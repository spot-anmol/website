// File-level checks for every page: head tags, shared header and footer, links, private or banned content.
// Usage: node tests/static.mjs [file…]   (paths from the repo root; no arguments checks every page)
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = realpathSync.native(path.resolve(import.meta.dirname, '..'));
const SITE = 'https://spot-anmol.github.io/website/';
const PRIVATE = /^(docs|\.superpowers)\//;

const HEADER = `
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="brand" href="../index.html">Anmol Gupta</a>
  <button class="menu" aria-expanded="false" aria-controls="nav" hidden>Menu</button>
  <nav id="nav" aria-label="Main">
    <a href="../index.html#work">Work</a>
    <a href="../index.html#experience">Experience</a>
    <a href="../pages/blog.html">Writing</a>
    <a href="../pages/resume.html">Resume</a>
    <a href="../index.html#contact">Contact</a>
  </nav>
</header>`;
const FOOTER = `
<footer class="end">
  <p>Anmol Gupta</p>
  <nav aria-label="Elsewhere">
    <a href="mailto:gupta.anmol103@gmail.com">Email</a>
    <a href="https://www.linkedin.com/in/spot-anmol/">LinkedIn</a>
    <a href="https://github.com/spot-anmol">GitHub</a>
    <a href="https://topmate.io/spot_anmol">Topmate</a>
  </nav>
</footer>
<script src="../assets/js/site.js" defer></script>`;

const PHONE = [/\b[6-9]\d{9}\b/, /\+91/];
const BANNED_TEXT = [
  /anmol94gupta/i, /timbletech\.com/i, /Ceritfications/i, /Practicle/i,
];
const BANNED_LINK = /\/\/([\w-]+\.)*(facebook\.com|twitter\.com|timbletech\.com)|anmol94gupta/i;
const OLD_THEME = /bootstrap|jquery|fullpage|(?<![a-z])owl(?![a-z])|templatemo|video-bg/i;
const URL_ATTRS = ['href', 'src', 'poster', 'data'];
const INLINE = /^(a|abbr|b|code|em|i|mark|small|span|strong|sub|sup|u)$/;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”' };
const decode = s => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) =>
  hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(+dec) : ENTITIES[name] ?? all);
const squash = s => s.replace(/\s+/g, ' ').replace(/> /g, '>').replace(/ </g, '<').trim();

function parse(html) {
  const tags = [];
  const code = [];
  const source = html.replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\2>)/gi, (_, open, _name, body, close) => { code.push(body); return open + close; });
  const text = source.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, '')
    .replace(/<(\/?)([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi, (_, closing, name, rest) => {
      name = name.toLowerCase();
      if (!closing) {
        const attrs = {};
        for (const [, key, a, b, c] of rest.matchAll(/([^\s=>"'/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))
          attrs[key.toLowerCase()] = decode(a ?? b ?? c ?? '');
        tags.push({ name, attrs });
      }
      return INLINE.test(name) ? '' : ' ';
    });
  const title = decode(source.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim();
  return { source, tags, title, code: code.join('\n'), text: decode(text).replace(/\s+/g, ' ') };
}

const cache = new Map();
function load(file) {
  if (!cache.has(file)) cache.set(file, parse(readFileSync(path.join(ROOT, file), 'utf8')));
  return cache.get(file);
}

// Returns why a link is broken, or undefined. External links are not fetched.
function linkProblem(from, url) {
  if (url.startsWith(SITE)) url = '/' + url.slice(SITE.length);
  else if (/^([a-z][a-z\d+.-]*:|\/\/)/i.test(url)) return;
  else if (url.startsWith('/')) return `link is not relative: ${url}`;

  const [, rawPath, , fragment] = url.match(/^([^?#]*)(\?[^#]*)?(?:#(.*))?$/s);
  const base = url.startsWith('/') ? ROOT : path.join(ROOT, path.dirname(from));
  let target = rawPath ? path.join(base, decodeURIComponent(rawPath)) : path.join(ROOT, from);
  if (existsSync(target) && statSync(target).isDirectory()) target = path.join(target, 'index.html');
  const file = path.relative(ROOT, target);
  if (!existsSync(target)) return `missing file: ${url}`;
  // macOS ignores letter case in paths; GitHub Pages does not.
  if (realpathSync.native(target) !== target) return `path differs in letter case: ${url}`;
  if (PRIVATE.test(file)) return `links into a private folder: ${url}`;
  if (fragment && file.endsWith('.html') && !load(file).tags.some(t => t.attrs.id === decodeURIComponent(fragment)))
    return `no matching id for: ${url}`;
}

function check(file, titles) {
  if (!existsSync(path.join(ROOT, file))) return ['file does not exist'];
  const problems = new Set();
  const fail = reason => problems.add(reason);
  const { source, tags, title, code, text } = load(file);
  const all = name => tags.filter(t => t.name === name);
  const meta = key => all('meta').find(t => (t.attrs.name ?? t.attrs.property) === key)?.attrs.content?.trim();
  const links = all('link').map(t => t.attrs);
  const up = '../'.repeat(file.split('/').length - 1);

  if (!title) fail('missing <title>');
  else if (!title.endsWith('Anmol Gupta')) fail('title does not end with "Anmol Gupta"');
  if (title && titles.has(title)) fail(`same title as ${titles.get(title)}`);
  else titles.set(title, file);

  const description = meta('description');
  if (!description) fail('missing meta description');
  else if (description.length < 50 || description.length > 170) fail(`meta description is ${description.length} characters, needs 50 to 170`);
  for (const key of ['og:title', 'og:description', 'og:type', 'og:image']) if (!meta(key)) fail(`missing ${key}`);
  const image = meta('og:image');
  if (image && !image.startsWith(`${SITE}assets/images/`)) fail(`og:image must start with ${SITE}assets/images/`);
  else if (image && linkProblem(file, image)) fail(`og:image ${linkProblem(file, image)}`);
  if (!links.some(l => /\bicon\b/.test(l.rel))) fail('missing favicon');
  if (!links.some(l => /fonts\.googleapis\.com/.test(l.href) && /Anek\+Latin/.test(l.href) && /Mukta/.test(l.href))) fail('missing Anek Latin and Mukta fonts');
  if (!links.some(l => l.rel === 'stylesheet' && l.href === `${up}assets/css/site.css`)) fail('missing site.css');

  if (all('h1').length !== 1) fail(`has ${all('h1').length} h1 elements, needs 1`);
  for (const { attrs } of all('img')) if (!('alt' in attrs)) fail(`img without alt: ${attrs.src}`);
  const ids = tags.map(t => t.attrs.id).filter(Boolean);
  for (const id of ids) if (ids.indexOf(id) !== ids.lastIndexOf(id)) fail(`duplicate id: ${id}`);

  const markup = squash(source.replace(/ aria-current="page"/g, ''));
  if (!markup.includes(squash(HEADER.replaceAll('../', up)))) fail('header differs from the shared markup');
  if (!markup.includes(squash(FOOTER.replaceAll('../', up)))) fail('footer or site.js differs from the shared markup');

  for (const { name, attrs } of tags) {
    for (const key of URL_ATTRS) {
      const url = attrs[key]?.trim();
      if (!url) continue;
      const problem = linkProblem(file, url);
      if (problem) fail(problem);
      if (BANNED_LINK.test(url)) fail(`banned link: ${url}`);
      if (name !== 'a' && OLD_THEME.test(url)) fail(`old theme reference: ${url}`);
    }
    if (OLD_THEME.test(`${attrs.class ?? ''} ${attrs.id ?? ''}`)) fail(`old theme class or id on <${name}>`);
  }
  if (OLD_THEME.test(code)) fail('old theme reference in inline code');

  // Text people or search engines can read, including the parts held in attributes.
  const readable = [title, text, ...tags.flatMap(({ attrs: a }) =>
    [a.content, a.alt, a.title, a['aria-label'], a.placeholder, a.href?.startsWith('tel:') && a.href])].filter(Boolean).join('\n');
  // The number itself is not printed: this output may be pasted into notes or logs.
  if (PHONE.some(p => p.test(readable))) fail('contains a phone number');
  for (const pattern of BANNED_TEXT) {
    const found = readable.match(pattern);
    if (found) fail(`banned text: ${found[0]}`);
  }
  return [...problems];
}

const args = process.argv.slice(2);
const files = args.length
  ? args.map(f => path.normalize(path.isAbsolute(f) ? path.relative(ROOT, f) : f))
  : execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '*.html', ':!google*.html', ':!tools'], { cwd: ROOT, encoding: 'utf8' })
    .split('\0').filter(f => f && !PRIVATE.test(f) && existsSync(path.join(ROOT, f)));

const titles = new Map();
let failures = 0;
for (const file of files) {
  for (const reason of check(file, titles)) {
    console.log(`FAIL ${file}: ${reason}`);
    failures++;
  }
}
if (failures || !files.length) {
  if (!files.length) console.log('FAIL no pages found');
  process.exit(1);
}
console.log(`OK ${files.length} pages`);
