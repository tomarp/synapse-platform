// Site chrome shared by the Project and Platform pages (same design as the sister site neurosync.ptomar.com):
// stacked sections, the section tracker in the left margin, reveal on scroll, copy buttons and small icons.
import { h } from './util.js';

const NS = 'http://www.w3.org/2000/svg';

/** SVG element helper (attributes only). */
export function svg(tag, attrs = {}, ...children) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  for (const c of children.flat()) if (c) node.append(c);
  return node;
}

const icon = (d, cls = 'ic', w = 1.6) => svg('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', class: cls },
  svg('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
export const arrow = () => icon('M3 8h10M9 4l4 4-4 4');
export const external = () => icon('M6 3.5H3.5v9h9V10M9 3h4v4M13 3L7.5 8.5', 'ic ic--ext', 1.5);
export const chevronDown = () => icon('M4 6.5l4 4 4-4', 'ic ic--down');

/** Link that opens in a new tab. */
export const ext = (href, children, attrs = {}) => h('a', { href, target: '_blank', rel: 'noopener', ...attrs }, ...[children].flat());

// Where each stacked section starts in the page when nothing is stuck (see stackSections).
const natural = new WeakMap();

/** Document position of an element's top, ignoring the sticky offsets of stacked sections. */
export function naturalTop(node) {
  return natural.has(node) ? natural.get(node) : node.getBoundingClientRect().top + scrollY;
}

/** Scroll to an element id on the current page (hash routing is used for pages). */
export function scrollToId(id, instant = false) {
  const node = document.getElementById(id);
  if (!node) return;
  const smooth = !instant && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const top = naturalTop(node) - (natural.has(node) ? 0 : 96);
  window.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
}

// Stacked sections. The first card fills the screen; every later card stops at the same place below the floating
// header and slides over the one before. Covered cards turn into plain slabs that sit a little higher and narrower
// behind the current one, so at most two earlier cards show as a pile above it.
const DECK_TOP = 96;          // where every card after the first stops
const PEEK = 11;              // how far each covered card shows above the one in front
const SHRINK = 0.045;         // how much narrower each covered card is
const SHOWN = 2;              // covered cards still visible behind the current one

/**
 * Stacked sections: each direct child of `container` with class "sheet" becomes a card that sticks at its place and
 * fills the rest of the screen. Content longer than the card scrolls inside it (a spacer after the card gives the page
 * the scroll distance); then the next card slides over it and the covered cards recede into the pile (CSS reads --dim).
 * Sheets with data-stack="flow" are not cards and scroll normally (a form must never be covered while it is filled in).
 */
export function stackSections(container) {
  const cards = [];
  for (const sheet of [...container.children]) {
    if (!sheet.classList.contains('sheet')) continue;
    if (sheet.dataset.stack === 'flow') { sheet.classList.add('sheet--flow'); continue; }
    const inner = h('div', { class: 'sheet__inner' });
    inner.append(...sheet.childNodes);
    sheet.append(inner);
    const spacer = h('div', { class: 'sheet-spacer', 'aria-hidden': 'true' });
    sheet.after(spacer);
    cards.push({ sheet, inner, spacer, top: cards.length === 0 ? 0 : DECK_TOP, start: 0, extra: 0 });
    sheet.classList.add('sheet--card');
  }
  let frame = 0;
  function layout() {
    for (const c of cards) {
      const cs = getComputedStyle(c.sheet);
      const content = c.inner.offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      // the last card is only as tall as its content, so the footer follows it without an empty screen
      const face = c === cards.at(-1) ? Math.min(innerHeight - c.top, Math.ceil(content)) : innerHeight - c.top;
      c.sheet.style.top = `${c.top}px`;
      c.sheet.style.height = `${face}px`;
      c.extra = Math.max(0, Math.ceil(content - face));
      c.spacer.style.height = `${c.extra}px`;
    }
    // document position at which each card has arrived at its place (its content starts there)
    let y = container.getBoundingClientRect().top + scrollY;
    const cardOf = new Map(cards.map((c) => [c.sheet, c]));
    for (const child of container.children) {
      const c = cardOf.get(child);
      if (c) { c.start = y - c.top; natural.set(child, c.start); } else if (child.classList.contains('sheet')) natural.set(child, y);
      y += child.offsetHeight;
    }
    paint();
  }
  function paint() {
    frame = 0;
    if (!container.isConnected) { removeEventListener('scroll', schedule); removeEventListener('resize', layout); observer.disconnect(); return; }
    // arrival of each card: 0 while it is in the lower part of the screen, 1 once it sits at its place
    const arrive = cards.map((c) => {
      const y = c.start + c.top - scrollY;
      const from = innerHeight * 0.75;
      return Math.min(1, Math.max(0, (from - y) / Math.max(1, from - c.top)));
    });
    cards.forEach((c, i) => {
      const inside = Math.min(c.extra, Math.max(0, scrollY - c.start));
      c.inner.style.transform = inside ? `translateY(${-inside}px)` : '';
      let depth = 0;
      for (let j = i + 1; j < cards.length; j++) depth += arrive[j];
      const d = Math.min(depth, SHOWN);
      const fade = Math.min(1, Math.max(0, depth - SHOWN));        // cards deeper than SHOWN disappear
      c.sheet.style.transform = depth ? `translateY(${(-d * PEEK).toFixed(1)}px) scale(${(1 - d * SHRINK).toFixed(4)})` : '';
      c.sheet.style.opacity = fade ? (1 - fade).toFixed(3) : '';
      const dim = Math.min(depth, 1).toFixed(3);
      if (c.sheet.style.getPropertyValue('--dim') !== dim) c.sheet.style.setProperty('--dim', dim);
    });
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
  const observer = new ResizeObserver(() => layout());
  cards.forEach((c) => observer.observe(c.inner));
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', layout);
  layout();
}

/**
 * Section tracker. Wide screens: a rail in the left margin with a dot per section and a glowing marker that glides
 * along it as the page is read; the current section's name travels with the marker, and hovering shows every name.
 * Narrow screens: a floating pill with the current section and a progress ring; tapping it lists all sections.
 * `sections` are [id, label] pairs in page order. Listeners remove themselves when the tracker leaves the page.
 */
export function sectionTracker(sections) {
  const items = sections.map(([id, label]) => ({
    id, label,
    button: h('button', { type: 'button', class: 'tracker__item', onclick: () => scrollToId(id) },
      h('span', { class: 'tracker__dot' }), h('span', { class: 'tracker__label' }, label)),
  }));
  const fill = h('span', { class: 'tracker__fill' });
  const marker = h('span', { class: 'tracker__marker', 'aria-hidden': 'true' });
  const bubble = h('span', { class: 'tracker__bubble', 'aria-hidden': 'true' });
  const rail = h('nav', { class: 'tracker', 'aria-label': 'Sections on this page' },
    h('span', { class: 'tracker__track', 'aria-hidden': 'true' }, fill), marker, bubble,
    h('ol', {}, ...items.map((it) => h('li', {}, it.button))));

  const ring = svg('circle', { cx: 18, cy: 18, r: 15, pathLength: 100, class: 'pill__ring-on' });
  const pillLabel = h('span', { class: 'pill__label' });
  const menu = h('ol', { class: 'pill__menu', id: 'tracker-menu', hidden: true }, ...items.map((it, i) => h('li', {},
    h('button', { type: 'button', 'data-i': i, onclick: () => { close(); scrollToId(it.id); } }, h('span', { class: 'pill__dot' }), it.label))));
  const toggle = h('button', { type: 'button', class: 'pill__btn', 'aria-expanded': 'false', 'aria-controls': 'tracker-menu',
    onclick: () => (menu.hidden ? open() : close()) });
  toggle.append(svg('svg', { viewBox: '0 0 36 36', class: 'pill__ring', 'aria-hidden': 'true' }, svg('circle', { cx: 18, cy: 18, r: 15, class: 'pill__ring-bg' }), ring),
    pillLabel, icon('M4 10l4-4 4 4', 'pill__chev'));
  const pill = h('div', { class: 'pill' }, menu, toggle);
  function open() { menu.hidden = false; toggle.setAttribute('aria-expanded', 'true'); pill.classList.add('is-open'); }
  function close() { menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); pill.classList.remove('is-open'); }

  const root = h('div', { class: 'tracking' }, rail, pill);
  let frame = 0; let last = -1;
  function update() {
    frame = 0;
    if (!root.isConnected) { removeEventListener('scroll', schedule); removeEventListener('resize', schedule); document.removeEventListener('keydown', onKey); return; }
    const line = scrollY + innerHeight * 0.35;
    const tops = items.map((it) => { const n = document.getElementById(it.id); return n ? naturalTop(n) : Infinity; });
    let active = 0;
    tops.forEach((t, i) => { if (t <= line) active = i; });
    const end = active + 1 < tops.length ? tops[active + 1] : document.documentElement.scrollHeight - innerHeight * 0.65;
    const p = Math.min(1, Math.max(0, (line - tops[active]) / Math.max(1, end - tops[active])));
    const dots = items.map((it) => it.button.offsetTop + it.button.offsetHeight / 2);
    const y = active + 1 < dots.length ? dots[active] + p * (dots[active + 1] - dots[active]) : dots[active];
    marker.style.transform = `translateY(${y.toFixed(1)}px)`;
    bubble.style.transform = `translateY(${y.toFixed(1)}px)`;
    fill.style.transform = `scaleY(${((y - dots[0]) / Math.max(1, dots.at(-1) - dots[0])).toFixed(4)})`;
    if (active !== last) {
      last = active;
      items.forEach((it, i) => {
        it.button.classList.toggle('is-on', i === active);
        it.button.classList.toggle('is-done', i < active);
        if (i === active) it.button.setAttribute('aria-current', 'location'); else it.button.removeAttribute('aria-current');
      });
      menu.querySelectorAll('button').forEach((b) => b.classList.toggle('is-on', Number(b.dataset.i) === active));
      pillLabel.textContent = items[active].label;
      bubble.textContent = items[active].label;
      bubble.classList.remove('is-new'); void bubble.offsetWidth; bubble.classList.add('is-new');
    }
    const max = document.documentElement.scrollHeight - innerHeight;
    ring.style.strokeDashoffset = String(100 - 100 * (max > 0 ? Math.min(1, scrollY / max) : 1));
    root.classList.toggle('is-past-hero', scrollY > innerHeight * 0.5);
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  function onKey(e) { if (e.key === 'Escape') close(); }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  document.addEventListener('keydown', onKey);
  requestAnimationFrame(update);
  return root;
}

/** Reveal elements with class "reveal" as they scroll into view (all at once under automation or reduced motion). */
export function revealOnScroll(root) {
  const items = root.querySelectorAll('.reveal');
  if (navigator.webdriver || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    items.forEach((n) => n.classList.add('shown')); return;
  }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('shown'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach((n) => io.observe(n));
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back below */ }
  const area = h('textarea', { readonly: true, style: { position: 'fixed', opacity: '0' } }); area.value = text;
  document.body.append(area); area.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
  area.remove(); return ok;
}

/** Button with a copy icon and a label that copies `text` to the clipboard and confirms. */
export function copyButton(text, what, label) {
  const msg = h('span', { class: 'copy__label', role: 'status' }, label);
  const icons = h('span', { class: 'copy__icons' });
  icons.append(
    svg('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', class: 'ic copy__icon' },
      svg('rect', { x: 5.5, y: 5.5, width: 8, height: 8, rx: 1.6, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4 }),
      svg('path', { d: 'M10.5 3.5V3a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4 })),
    icon('M3 8.5l3.2 3L13 4.5', 'ic copy__check', 1.8));
  const button = h('button', { type: 'button', class: 'copy copy--label', title: `Copy ${what} to the clipboard`, 'aria-label': `Copy ${what}` }, icons, msg);
  let timer = 0;
  button.addEventListener('click', async () => {
    const ok = await copyText(text);
    button.classList.toggle('is-done', ok);
    msg.textContent = ok ? 'Copied' : 'Select and copy';
    clearTimeout(timer); timer = setTimeout(() => { button.classList.remove('is-done'); msg.textContent = label; }, 1800);
  });
  return button;
}

/** Section heading: mono kicker, large thin title, optional lead. */
export const sectionHead = (kicker, title, lead) => h('div', { class: 's-head reveal' },
  h('p', { class: 'kicker' }, kicker), h('h2', { class: 'h2' }, title), lead ? h('p', { class: 's-lead' }, lead) : null);
