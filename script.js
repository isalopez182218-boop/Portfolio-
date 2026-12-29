/* Every page works without this. Each block adds one thing. */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* A page transition that gets skipped, in a background tab for example, is not an error. */
for (const name of ['pagereveal', 'pageswap']) addEventListener(name, (event) => event.viewTransition?.ready.catch(() => {}));

/* ---------- menu on small screens ---------- */

const nav = $('.nav');
const toggle = $('.nav-toggle');
const setMenu = (open) => {
  nav.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Close' : 'Menu';
};
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
});

/* ---------- the stage: pointing at a link shows its object ---------- */

const stage = $('[data-stage]');
if (stage) {
  const links = $$('[data-show]', stage);
  const objects = $$('.object', stage);
  const show = (index) => {
    objects.forEach((object, i) => {
      object.classList.toggle('is-on', i === index);
      if (i === index) object.removeAttribute('aria-hidden'); else object.setAttribute('aria-hidden', 'true');
    });
    links.forEach((link, i) => link.classList.toggle('is-shown', i === index));
  };
  /* Decode the waiting pictures early so the swap is instant. */
  addEventListener('load', () => objects.forEach((object) => $('img', object)?.decode().catch(() => {})));
  links.forEach((link, index) => {
    link.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') show(index); });
    link.addEventListener('focus', () => show(index));
  });
}

/* ---------- chapters: one at a time, each with its own address ---------- */

const chapters = $$('.chapter');
const chapterLinks = $$('.chapters a');
let at = 0;

const openChapter = (index, moveFocus) => {
  const change = () => {
    at = index;
    chapters.forEach((chapter, i) => chapter.classList.toggle('is-on', i === index));
    chapterLinks.forEach((link, i) => { if (i === index) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current'); });
    const small = matchMedia('(max-width: 60rem)').matches;
    if (moveFocus) {
      scrollTo({ top: small ? $('.sheet').offsetTop : 0, behavior: 'instant' });
      $('h2', chapters[index]).focus({ preventScroll: true });
    }
    chapters[index].dispatchEvent(new Event('chapteropen'));
  };
  if (moveFocus && document.startViewTransition && !calm.matches) document.startViewTransition(change).ready.catch(() => {});
  else change();
};
const fromAddress = (moveFocus) => {
  const index = chapters.findIndex((chapter) => chapter.id === location.hash.slice(1));
  if (index >= 0 && (index !== at || !moveFocus)) openChapter(index, moveFocus);
  else if (moveFocus && !location.hash && at) openChapter(0, true);
};
if (chapters.length) {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    const index = link ? chapters.findIndex((chapter) => `#${chapter.id}` === link.getAttribute('href')) : -1;
    if (index < 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (index === at) return;
    history.pushState(null, '', link.getAttribute('href'));
    openChapter(index, true);
  });
  addEventListener('popstate', () => fromAddress(true));
  document.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.target.closest?.('input, dialog, canvas, .scroll-x') || $('.viewer[open]')) return;
    const next = at + (event.key === 'ArrowRight' ? 1 : -1);
    if (chapters[next]) { history.pushState(null, '', `#${chapters[next].id}`); openChapter(next, true); }
  });
}

/* ---------- tolerance stack: bar and table point at each other ---------- */

const segments = $$('.stack-bar button');
const rows = $$('.stack-chart tbody tr');
const mark = (index, on) => {
  segments[index]?.classList.toggle('on', on);
  rows[index]?.classList.toggle('on', on);
};
[segments, rows].forEach((set) => set.forEach((element, index) => {
  element.addEventListener('pointerenter', () => mark(index, true));
  element.addEventListener('pointerleave', () => mark(index, false));
  element.addEventListener('focus', () => mark(index, true));
  element.addEventListener('blur', () => mark(index, false));
}));

/* ---------- clip: plays in view, always with a pause button ---------- */

for (const clip of $$('.clip')) {
  const video = $('video', clip);
  const button = $('button', clip);
  const label = $('span', button);
  const icon = $('path', button);
  let stopped = calm.matches;
  const paint = () => {
    label.textContent = video.paused ? 'Play' : 'Pause';
    icon.setAttribute('d', video.paused ? 'M2 0 12 6 2 12z' : 'M1 0h3.5v12H1zM7.5 0H11v12H7.5z');
  };
  video.addEventListener('play', paint);
  video.addEventListener('pause', paint);
  button.addEventListener('click', () => {
    stopped = !video.paused;
    if (stopped) video.pause(); else video.play();
  });
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !stopped) video.play().catch(() => {});
    else video.pause();
  }, { threshold: 0.4 }).observe(clip);
  button.hidden = false;
  paint();
}

/* ---------- 3D model: fetched only when its chapter opens ---------- */

const model = $('.model');
model?.closest('.chapter').addEventListener('chapteropen', () => {
  import('./model.js').then((module) => module.start(model)).catch(() => {
    $('.model-state', model).textContent = 'The 3D model could not load on this device.';
  });
}, { once: true });

/* ---------- copy the email address ---------- */

const copy = $('.copy');
if (copy && navigator.clipboard) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = 'Copied'; }
    catch { copy.textContent = 'Press and hold to copy'; }
    setTimeout(() => { copy.textContent = 'Copy'; }, 2400);
  });
}

/* ---------- photo viewer ---------- */

const viewer = $('.viewer');
if (viewer?.showModal) {
  const image = $('img', viewer);
  const caption = $('p', viewer);
  const count = $('.viewer-count', viewer);
  const [previous, next, close] = $$('button', viewer);
  let set = [];
  let now = 0;
  const show = (index) => {
    now = (index + set.length) % set.length;
    const link = set[now];
    image.src = link.href;
    image.alt = $('img', link).alt;
    caption.textContent = link.dataset.caption || link.closest('figure')?.querySelector('figcaption')?.textContent || image.alt;
    count.textContent = set.length > 1 ? `${now + 1} of ${set.length}` : '';
    previous.hidden = next.hidden = set.length < 2;
  };
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a.shot');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const group = link.closest('[data-set]');
    set = group ? $$('a.shot', group) : [link];
    show(set.indexOf(link));
    viewer.showModal();
  });
  previous.addEventListener('click', () => show(now - 1));
  next.addEventListener('click', () => show(now + 1));
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('keydown', (event) => {
    if (set.length < 2) return;
    if (event.key === 'ArrowLeft') show(now - 1);
    if (event.key === 'ArrowRight') show(now + 1);
  });
  viewer.addEventListener('click', (event) => { if (event.target === image) viewer.close(); });
  viewer.addEventListener('close', () => { image.removeAttribute('src'); set[now]?.focus(); });
}

/* Open the chapter named in the address, once everything above is listening. */
if (chapters.length) fromAddress(false);
