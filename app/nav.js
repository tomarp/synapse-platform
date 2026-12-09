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

/** Floating header: the SYNAPSE name and the Project | Platform switch, nothing else. */
export function nav() {
  const part = sitePart();
  const tab = (id, href, label) => h('a', { class: `page-toggle__item${part === id ? ' is-active' : ''}`, href, 'aria-current': part === id ? 'page' : null }, label);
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
        h('div', { class: 'f-brand' },
          h('div', { class: 'f-logo' }, h('img', { src: 'media/logos/synapse_icon.svg', alt: '', width: 48, height: 48 }),
            h('span', {}, h('span', { class: 'nav__word' }, 'SYN', h('b', {}, 'APSE')), h('small', { class: 'mono' }, PROJECT_FULL))),
          h('p', {}, 'Environmental Applied Physics Lab at CIRIAF, Department of Engineering, University of Perugia, Italy · ',
            'Department of Environmental and Resource Engineering, Technical University of Denmark')),
        col('Project', projectLink('top', 'Overview'), ext(doi('Protocol'), 'Protocol'), ext(doi('Dataset'), 'Dataset'),
          projectLink('publications', 'Publications'), ext('https://github.com/tomarp/synapse-study', 'Code and materials'), projectLink('team', 'Team')),
        col('Platform', h('a', { href: '#/platform' }, 'Start a session'), h('a', { href: '#/demo' }, 'Try the demo'), h('a', { href: '#/designer' }, 'Experiment designer'),
          ext(REPO, 'Source code'), ext(doi('Software'), 'Zenodo archive'), ext(`${REPO}/blob/main/docs/documentation.md`, 'Documentation'),
          h('a', { href: '#/about' }, 'Privacy and credits')),
        h('div', { class: 'f-col' }, h('h4', { class: 'mono' }, 'Contact'), contactRows(AUTHOR))),
      bottom));
}
