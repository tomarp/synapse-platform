// Floating header (brand and the Project | Platform switch), the platform sub-navigation, and the site footer.
import { APP_VERSION, AUTHOR, doiUrl, OUTPUTS, PROJECT_FULL } from './info.js';
import { contactRows } from './social.js';
import { chevronDown, ext } from './site.js';
import { FUNDING, logoTiles } from './stimuli.js';
import { listSessions } from './storage.js';
import { h } from './util.js';

const REPO = 'https://github.com/tomarp/synapse-platform';

/** Which half of the site the current address belongs to. */
export const sitePart = () => {
  const v = location.hash.replace(/^#\/?/, '').split('/')[0];
  return v === '' || v === 'project' || v === 'cite' ? 'project' : 'platform';
};

/** Logo: the SYNAPSE mark and the word SYNAPSE. */
export function brand() {
  return h('a', { class: 'brand nav__brand', href: '#/', 'aria-label': 'SYNAPSE, project page' },
    h('img', { class: 'brand-mark', src: 'media/logos/synapse_icon.svg', alt: '', width: 38, height: 38 }),
    h('span', { class: 'nav__word' }, 'SYN', h('b', {}, 'APSE')));
}

const TAB_ICON = {
  // flask: the research project
  project: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 1.8h4M6.6 1.8v4.1L2.9 12.4a1.2 1.2 0 0 0 1 1.8h8.2a1.2 1.2 0 0 0 1-1.8L9.4 5.9V1.8M4.6 9.6h6.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  // play button in a window: the running platform
  platform: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.8" y="2.6" width="12.4" height="10.8" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6.6 5.9v4.2L10 8z" fill="currentColor"/></svg>',
};
let lastPart = null;

/** Floating header: the SYNAPSE name and the Project | Platform switch; the highlight slides when the page changes. */
export function nav() {
  const part = sitePart();
  const tab = (id, href, label) => {
    const ic = h('span', { class: 'page-toggle__ic' });
    ic.innerHTML = TAB_ICON[id];
    return h('a', { class: `page-toggle__item${part === id ? ' is-active' : ''}`, href, 'aria-current': part === id ? 'page' : null },
      ic, h('span', {}, label), id === 'platform' ? h('span', { class: 'page-toggle__live', 'aria-hidden': 'true' }) : null);
  };
  const toggle = h('nav', { class: 'page-toggle', 'aria-label': 'Site pages', 'data-active': lastPart || part },
    h('span', { class: 'page-toggle__glider', 'aria-hidden': 'true' }), tab('project', '#/', 'Project'), tab('platform', '#/platform', 'Platform'));
  if (lastPart && lastPart !== part) requestAnimationFrame(() => requestAnimationFrame(() => { toggle.dataset.active = part; }));
  lastPart = part;
  return h('header', { class: 'topnav nav' }, brand(), toggle);
}

/**
 * Second-level navigation of the platform: the pages a researcher moves between. On the platform page itself
 * (`onPage`), Recordings and Details scroll to their sections there.
 */
export function platformNav(current, { onPage = null } = {}) {
  const n = listSessions().filter((s) => !s.try_out).length;
  const cls = (id) => `btn btn--line btn--sm${current === id ? ' is-current' : ''}`;
  const item = (id, href, label, extra) => h('a', { class: cls(id), href, 'aria-current': current === id ? 'page' : null }, label, extra);
  const count = h('span', { class: 'count mono' }, String(n));
  const jump = (id, label, extra) => h('button', { type: 'button', class: 'btn btn--line btn--sm', onclick: () => onPage(id) }, label, extra, chevronDown());
  return h('nav', { class: 'console__nav', 'aria-label': 'Platform' },
    onPage ? jump('recordings', 'Recordings', count) : item('data', '#/data', 'Recordings', count),
    onPage ? jump('details', 'Details') : null,
    onPage ? null : item('start', '#/platform', 'New session'),
    item('designer', '#/designer', 'Designer'), item('guide', '#/guide', 'Guide'), onPage ? null : item('about', '#/about', 'About'));
}

const projectLink = (id, label) => h('a', { href: `#/project/${id}` }, label);

/** Site footer. The compact form (platform pages) keeps the partners and the funding note and drops the link columns. */
export function footer({ compact = false } = {}) {
  const col = (title, ...items) => h('div', { class: 'f-col' }, h('h4', { class: 'mono' }, title), h('ul', {}, ...items.map((i) => h('li', {}, i))));
  const bottom = h('div', { class: 'f-bottom mono' },
    h('span', {}, `© 2026 ${AUTHOR.name} · Platform v${APP_VERSION} · MIT licence`),
    h('span', {}, 'No tracking. Session data stay in your browser.'));
  if (compact) {
    return h('footer', { class: 'site-footer site-footer--compact' }, h('div', { class: 'wrap' },
      h('div', { class: 'f-compact' }, logoTiles(h), h('p', { class: 'f-funding' }, FUNDING)), bottom));
  }
  const doi = (kind) => doiUrl(OUTPUTS.find((o) => o.kind === kind).doi);
  return h('footer', { class: 'site-footer' },
    h('div', { class: 'wrap' },
      h('div', { class: 'f-partners' },
        h('p', { class: 'mono' }, 'Developed at the University of Perugia and the Technical University of Denmark within the MuSIC doctoral network'),
        logoTiles(h),
        h('p', { class: 'f-funding' }, FUNDING)),
      h('div', { class: 'f-grid' },
        h('div', { class: 'f-brand' },
          h('div', { class: 'f-logo' }, h('img', { src: 'media/logos/synapse_icon.svg', alt: '', width: 48, height: 48 }),
            h('span', {}, h('span', { class: 'nav__word' }, 'SYN', h('b', {}, 'APSE')), h('small', { class: 'mono' }, PROJECT_FULL)))),
        col('Project', projectLink('top', 'Overview'), ext(doi('Protocol'), 'Protocol'), ext(doi('Dataset'), 'Dataset'),
          projectLink('publications', 'Publications'), ext('https://github.com/tomarp/synapse-project', 'Code and materials'), projectLink('team', 'Team')),
        col('Platform', h('a', { href: '#/platform' }, 'Start a session'), h('a', { href: '#/demo' }, 'Try the demo'), h('a', { href: '#/designer' }, 'Experiment designer'),
          ext(REPO, 'Source code'), ext(doi('Software'), 'Zenodo archive'), ext(`${REPO}/blob/main/docs/documentation.md`, 'Documentation'),
          h('a', { href: '#/about' }, 'Privacy and credits')),
        h('div', { class: 'f-col' }, h('h4', { class: 'mono' }, 'Contact'), contactRows(AUTHOR))),
      bottom));
}
