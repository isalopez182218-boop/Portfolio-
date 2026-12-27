/* The page works without any of this. Each block adds one thing. */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* ---------- header: menu, rule on scroll, current section ---------- */

const header = $('.site-header');
const nav = $('.nav');
const toggle = $('.nav-toggle');

const setMenu = (open) => {
  nav.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Close' : 'Menu';
};
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
nav.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
});

new IntersectionObserver(([entry]) => header.classList.toggle('is-stuck', !entry.isIntersecting))
  .observe($('#top-mark'));

const links = new Map($$('.nav a[href^="#"]').map((link) => [link.hash.slice(1), link]));
const current = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    links.get(target.id)?.toggleAttribute('data-in', isIntersecting);
  }
  const first = [...links.values()].find((link) => link.hasAttribute('data-in'));
  for (const link of links.values()) {
    if (link === first) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}, { rootMargin: '-30% 0px -65% 0px' });
for (const id of links.keys()) { const section = document.getElementById(id); if (section) current.observe(section); }

/* ---------- project filters ---------- */

const filters = $$('.filters button');
const projects = $$('#projects .project');
for (const button of filters) {
  button.addEventListener('click', () => {
    const tag = button.dataset.filter;
    for (const other of filters) other.setAttribute('aria-pressed', String(other === button));
    for (const project of projects) {
      project.hidden = tag !== 'all' && !project.dataset.tags.split(' ').includes(tag);
    }
  });
}

/* Open a project when the address points at it. */
const openFromHash = () => {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches('details')) { target.open = true; target.scrollIntoView(); }
};
addEventListener('hashchange', openFromHash);
openFromHash();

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

/* ---------- clips: play in view, always with a pause button ---------- */

const calm = matchMedia('(prefers-reduced-motion: reduce)');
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

/* ---------- photo viewer ---------- */

const viewer = $('.viewer');
if (viewer?.showModal) {
  const image = $('img', viewer);
  const caption = $('p', viewer);
  const count = $('.viewer-count', viewer);
  const [previous, next, close] = $$('button', viewer);
  let set = [];
  let at = 0;

  const show = (index) => {
    at = (index + set.length) % set.length;
    const link = set[at];
    image.src = link.href;
    image.alt = $('img', link).alt;
    caption.textContent = link.dataset.caption || link.closest('figure')?.querySelector('figcaption')?.textContent || image.alt;
    count.textContent = set.length > 1 ? `${at + 1} of ${set.length}` : '';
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
  previous.addEventListener('click', () => show(at - 1));
  next.addEventListener('click', () => show(at + 1));
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('keydown', (event) => {
    if (set.length < 2) return;
    if (event.key === 'ArrowLeft') show(at - 1);
    if (event.key === 'ArrowRight') show(at + 1);
  });
  viewer.addEventListener('click', (event) => { if (event.target === image) viewer.close(); });
  viewer.addEventListener('close', () => {
    image.removeAttribute('src');
    set[at]?.focus();
  });
}
