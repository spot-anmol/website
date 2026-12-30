// Homepage: hero depth and the contact form. The page is complete without either.

// Hero layers shift a little with the mouse and the scroll position. Far layers follow the mouse less, and lag
// behind on scroll. Frames are only requested while something is moving and the hero is on screen.
(() => {
  const hero = document.querySelector('.hero');
  const scene = hero.querySelector('.scene');
  const layers = [...document.querySelectorAll('[data-depth]')].map(el => ({ el, depth: +el.dataset.depth }));
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const target = { x: 0, y: 0 }; // -1 to 1 from the middle of the window
  const now = { x: 0, y: 0 };
  let onScreen = true;
  let frame = 0;

  function draw() {
    frame = 0;
    if (still.matches || !onScreen) return;
    now.x += (target.x - now.x) * 0.08;
    now.y += (target.y - now.y) * 0.08;
    const settled = Math.abs(target.x - now.x) + Math.abs(target.y - now.y) < 0.002;
    if (settled) Object.assign(now, target);
    // The limit keeps the front ridges from ever rising over the 2013 step.
    const scrolled = Math.min(scrollY * 0.16, scene.clientHeight / 8 - 24);
    for (const { el, depth } of layers) {
      const x = -now.x * 34 * depth;
      const y = -now.y * 12 * depth + (1.6 - depth) * scrolled;
      el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
    }
    if (!settled) request();
  }
  const request = () => { if (!frame && !still.matches && onScreen) frame = requestAnimationFrame(draw); };

  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    target.x = event.clientX / innerWidth * 2 - 1;
    target.y = event.clientY / innerHeight * 2 - 1;
    request();
  });
  addEventListener('scroll', request, { passive: true });
  still.addEventListener('change', () => {
    if (still.matches) for (const { el } of layers) el.style.transform = '';
    else request();
  });
  new IntersectionObserver(entries => { onScreen = entries.at(-1).isIntersecting; request(); }).observe(hero);
})();

(() => {
  const form = document.querySelector('#contact form');
  const button = form.querySelector('button');
  const status = form.querySelector('[role="status"]');
  const lock = on => { for (const field of form.querySelectorAll('input, textarea')) field.readOnly = on; };
  let sending = false;

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    sending = true;
    const body = new FormData(form);
    const hadFocus = document.activeElement === button;
    button.disabled = true;
    lock(true);
    status.textContent = 'Sending…';
    try {
      const reply = await fetch(form.action, {
        method: 'POST', body, headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20_000),
      });
      if (!reply.ok) throw new Error(reply.status);
      form.reset();
      status.textContent = "Message sent. I'll reply by email.";
    } catch {
      status.textContent = "Your message didn't send. Try again, or email gupta.anmol103@gmail.com.";
    }
    button.disabled = false;
    lock(false);
    // Disabling the button drops keyboard focus; give it back unless the person has moved on.
    if (hadFocus && document.activeElement === document.body) button.focus({ preventScroll: true });
    sending = false;
  });
})();
