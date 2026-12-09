// Floating header (brand and the Project | Platform switch), the platform sub-navigation, and the site footer.
import { APP_VERSION, AUTHOR, doiUrl, OUTPUTS, PROJECT_FULL } from './info.js';
import { contactRows } from './social.js';
import { chevronDown, ext } from './site.js';
import { FUNDING, logoTiles } from './stimuli.js';
import { listSessions } from './storage.js';
import { h } from './util.js';

const REPO = 'https://github.com/tomarp/synapse-platform';
const PROJECT_REPO = 'https://github.com/tomarp/synapse-project';

/** Which half of the site the current address belongs to. */
export const sitePart = () => {
  const v = location.hash.replace(/^#\/?/, '').split('/')[0];
  return v === '' || v === 'project' || v === 'cite' ? 'project' : 'platform';
};

/** Full logo (footer): the mark, the word SYNAPSE and the project name in two lines set to the width of the word. */
export function lockup() {
  return h('a', { class: 'lockup', href: '#/', 'aria-label': `SYNAPSE: ${PROJECT_FULL}` },
    h('img', { class: 'lockup__mark', src: 'media/logos/synapse_icon.svg', alt: '', width: 56, height: 56 }),
    h('span', { class: 'lockup__text' },
      h('span', { class: 'lockup__word' }, 'SYN', h('b', {}, 'APSE')),
      h('span', { class: 'lockup__tag' }, h('span', {}, 'Synergistic Neurophysiological Assessment'), h('span', {}, 'of Perception in Sensory Environments'))));
}

/** Logo: the SYNAPSE mark and the word SYNAPSE. */
export function brand() {
  return h('a', { class: 'brand nav__brand', href: '#/', 'aria-label': 'SYNAPSE, project page' },
    h('img', { class: 'brand-mark', src: 'media/logos/synapse_icon.svg', alt: '', width: 38, height: 38 }),
    h('span', { class: 'nav__word' }, 'SYN', h('b', {}, 'APSE')));
}

// Line icons of the two halves of the site (stroke follows the text colour).
const TAB_ICON = {
  // laboratory flask: the research project
  project: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6M10 3v6.2L4.6 18.4A1.8 1.8 0 0 0 6.2 21h11.6a1.8 1.8 0 0 0 1.6-2.6L14 9.2V3"/><path d="M7.2 15h9.6"/></svg>',
  // screen with a play button: the running platform
  platform: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="4" width="19" height="13" rx="2.2"/><path d="M8 21h8M12 17v4"/><path d="m10.2 8.3 4.3 2.2-4.3 2.2z"/></svg>',
};

/** Floating header: the SYNAPSE name and the Project | Platform switch, nothing else. */
export function nav() {
  const part = sitePart();
  const tab = (id, href, label) => {
    const ic = h('span', { class: 'page-toggle__ic' });
    ic.innerHTML = TAB_ICON[id];
    return h('a', { class: `page-toggle__item${part === id ? ' is-active' : ''}`, href, 'aria-current': part === id ? 'page' : null }, ic, h('span', {}, label));
  };
  return h('header', { class: 'topnav nav' },
    brand(),
    h('nav', { class: 'page-toggle', 'aria-label': 'Site pages' }, tab('project', '#/', 'Project'), tab('platform', '#/platform', 'Platform')));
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
        h('div', { class: 'f-brand' }, lockup()),
        col('Project', projectLink('top', 'Overview'), ext(doi('Dataset'), 'Dataset'), ext(doi('Protocol'), 'Protocol'),
          projectLink('publications', 'Publications'), projectLink('team', 'Team'), ext(PROJECT_REPO, 'Code and materials')),
        col('Platform', h('a', { href: '#/platform' }, 'New session'), h('a', { href: '#/designer' }, 'Experiment designer'), h('a', { href: '#/guide' }, 'Guide'),
          h('a', { href: '#/about' }, 'About and privacy'), ext(REPO, 'Source code'), ext(doi('Software'), 'Zenodo archive')),
        h('div', { class: 'f-col' }, h('h4', { class: 'mono' }, 'Contact'), contactRows(AUTHOR))),
      bottom));
}
