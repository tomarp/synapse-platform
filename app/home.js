// Project page (#/): the SYNAPSE study (overview, research outputs with citations, publications, the question, a session
// explorer, the data streams, the tasks, the platform, data reuse and the team), as stacked sections with a section tracker (same design as neurosync.ptomar.com).
import { doiUrl, OUTPUTS, PROJECT_FULL } from './info.js';
import { footer, nav } from './nav.js';
import { arrow, copyButton, ext, external, revealOnScroll, scrollToId, sectionHead, sectionTracker, stackSections } from './site.js';
import { socialLinks } from './social.js';
import { COLOURS, STROOP_EMOTIONAL, VISUAL_COUNT, VISUAL_SHAPE } from './stimuli.js';
import { clear, h } from './util.js';

export const TASKS = [
  { key: 'nback_letter', name: 'N-back (letters)', measures: 'Working memory', text: 'Is this letter the same as the one n steps back? Levels 1, 2 and 3.', preview: 'nback' },
  { key: 'nback_digit', name: 'N-back (digits)', measures: 'Working memory', text: 'The same task with digits, used in the second round.', preview: 'nback_digit' },
  { key: 'stroop_word', name: 'Colour-word Stroop', measures: 'Inhibition', text: 'Name the ink colour of a colour word that names another colour.', preview: 'stroop' },
  { key: 'stroop_emoji', name: 'Emoji Stroop', measures: 'Inhibition with distraction', text: 'Name the ink colour; an emoji matches either the ink or the word.', preview: 'emoji' },
  { key: 'stroop_emotional', name: 'Emotional-word Stroop', measures: 'Emotional interference', text: 'Name the colour of positive, negative and neutral words.', preview: 'emotional' },
  { key: 'flanker_arrow', name: 'Arrow flanker', measures: 'Selective attention', text: 'Which way does the middle arrow point? Ignore its neighbours.', preview: 'flanker' },
  { key: 'flanker_digit', name: 'Digit flanker', measures: 'Selective attention', text: 'Is the middle number even or odd? Ignore its neighbours.', preview: 'flanker_digit' },
  { key: 'visual_count', name: 'Visual counting', measures: 'Visual search', text: 'Count the objects in a complex image and type the number.', preview: 'count' },
  { key: 'visual_shape', name: 'Shape comparison', measures: 'Mental rotation', text: 'Are the two structures the same or different?', preview: 'shape' },
];

const SESSION = [
  { id: 'T0', label: 'T0', min: 5, kind: 'q', title: 'Pre-session questionnaire', text: 'Health screening, mental/physical/emotional energy, caffeine, meals, sleep, clothing, and a first rating of the indoor environment (35 items).' },
  { id: 'BL', label: 'Baseline', min: 5, kind: 'rest', title: 'Eyes-open baseline', text: '5 minutes of rest looking at a fixation cross: the reference period for EEG, heart rate and skin temperature.' },
  { id: 'T1', label: 'T1', min: 3, kind: 'q', title: 'Indoor environment now', text: 'Thermal, air-quality, visual and acoustic sensation, satisfaction and preference (12 items).' },
  { id: 'R1', label: 'Round 1', min: 15, kind: 'task', title: 'Task round 1 + first soundscape', text: 'Letter n-back, colour-word Stroop, visual counting and arrow flanker, each with a 5-minute limit, with cafeteria babble or road traffic over headphones.' },
  { id: 'T2', label: 'T2', min: 3, kind: 'q', title: 'Tasks, feelings, environment', text: 'Task difficulty, focus, engagement, cognitive load, valence, arousal and the indoor-environment items (20 items).' },
  { id: 'R2', label: 'Round 2', min: 15, kind: 'task', title: 'Task round 2 + second soundscape', text: 'Digit n-back, emoji Stroop, shape comparison and digit flanker with the other soundscape.' },
  { id: 'T3', label: 'T3', min: 3, kind: 'q', title: 'Tasks, feelings, environment', text: 'The T2 questionnaire again, after the second round.' },
];

// ---- live previews ------------------------------------------------------------------------------------------
const timers = new Set();
function loop(ms, fn) { fn(); const t = setInterval(fn, ms); timers.add(t); }
export function stopPreviews() { timers.forEach(clearInterval); timers.clear(); }

function preview(kind) {
  const box = h('div', { class: 'preview' });
  const names = Object.keys(COLOURS);
  let i = 0;
  const pickc = (k) => names[(i + k) % names.length];
  if (kind === 'nback' || kind === 'nback_digit') {
    const seq = kind === 'nback' ? 'KMKRTRWQW' : '373858292';
    loop(900, () => { clear(box).append(h('span', { class: 'pv-big pop' }, seq[i++ % seq.length])); });
  } else if (kind === 'stroop') {
    loop(1100, () => { i++; clear(box).append(h('span', { class: 'pv-big pop', style: { color: COLOURS[pickc(1)] } }, pickc(0).toUpperCase())); });
  } else if (kind === 'emoji') {
    const em = ['🍓', '🌳', '💧', '🍋'];
    loop(1100, () => { i++; clear(box).append(h('span', { class: 'pv-mid pop' }, h('span', { style: { color: COLOURS[pickc(2)] } }, pickc(0)), ` ${em[i % 4]}`)); });
  } else if (kind === 'emotional') {
    loop(1400, () => { const it = STROOP_EMOTIONAL[i++ % STROOP_EMOTIONAL.length]; clear(box).append(h('img', { src: it.image, alt: '', class: 'pv-img pop' })); });
  } else if (kind === 'flanker' || kind === 'flanker_digit') {
    const arr = kind === 'flanker' ? ['< < > < <', '> > > > >', '+ + < + +', '> > < > >'] : ['3 3 8 3 3', '4 4 6 4 4', '# # 7 # #', '2 2 5 2 2'];
    loop(1000, () => { clear(box).append(h('span', { class: 'pv-mid mono pop' }, arr[i++ % arr.length])); });
  } else if (kind === 'count') {
    box.append(h('img', { src: VISUAL_COUNT[3].image, alt: '', class: 'pv-photo' }));
  } else if (kind === 'shape') {
    box.append(h('img', { src: VISUAL_SHAPE[5].image, alt: '', class: 'pv-photo' }));
  }
  return box;
}


// ---- hero emblem (brain centred on the disc: its box centre is (100, 98.03)): the SYNAPSE mark, drawn live (ring of ticks, the four arcs of the logo, the brain, firing nodes) ----
const ARCS = [['M10.88,87.47 A90,90 0 0 1 87.47,10.88', '#F7B23E'], ['M112.53,10.88 A90,90 0 0 1 189.12,87.47', '#9B6BFF'],
  ['M189.12,112.53 A90,90 0 0 1 112.53,189.12', '#F2665E'], ['M87.47,189.12 A90,90 0 0 1 10.88,112.53', '#2EC4B6']];
const BRAIN = ['M96,52 C80,44 60,50 54,66 C42,70 38,86 44,98 C36,110 42,128 56,132 C60,146 78,152 96,144 Z',
  'M104,52 C120,44 140,50 146,66 C158,70 162,86 156,98 C164,110 158,128 144,132 C140,146 122,152 104,144 Z',
  'M96,72 C84,70 76,76 74,86', 'M104,72 C116,70 124,76 126,86', 'M58,94 C68,92 76,98 78,108', 'M142,94 C132,92 124,98 122,108',
  'M96,118 C86,116 78,122 76,132', 'M104,118 C114,116 122,122 124,132', 'M66,62 C70,70 68,78 62,82', 'M134,62 C130,70 132,78 138,82'];
const NODES = [[74, 86, '#F7B23E'], [126, 86, '#9B6BFF'], [78, 108, '#2EC4B6'], [122, 108, '#F2665E'], [76, 132, '#9B6BFF'], [124, 132, '#F7B23E'],
  [62, 82, '#F2665E'], [138, 82, '#2EC4B6']];

function emblem() {
  const ticks = Array.from({ length: 48 }, (_, i) => {
    const a = (i * 7.5 * Math.PI) / 180;
    const [r0, r1] = i % 12 === 0 ? [122, 134] : [125, 131];
    const pt = (r) => `${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`;
    return `<path d="M${pt(r0)} L${pt(r1)}" stroke-opacity="${i % 12 === 0 ? 0.7 : 0.3}"/>`;
  }).join('');
  const box = h('div', { class: 'hero-mark', 'aria-hidden': 'true' });
  box.innerHTML = `<svg viewBox="-40 -40 280 280" class="sx-mark">
  <defs>
    <linearGradient id="sx-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9db0ff"/><stop offset="1" stop-color="#c9a7ff"/></linearGradient>
    <linearGradient id="sx-axon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7B23E"/><stop offset=".5" stop-color="#c9a7ff"/><stop offset="1" stop-color="#2EC4B6"/></linearGradient>
    <radialGradient id="sx-tile" cx="0.5" cy="0.33" r="0.85"><stop offset="0" stop-color="#25386A"/><stop offset="1" stop-color="#0D152C"/></radialGradient>
    <filter id="sx-glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <g class="sx-ticks" stroke="#9db0ff" stroke-width="2.4" stroke-linecap="round">${ticks}</g>
  <circle cx="100" cy="100" r="112" fill="none" stroke="url(#sx-ring)" stroke-width="10" opacity=".35" filter="url(#sx-glow)"/>
  <circle cx="100" cy="100" r="112" fill="none" stroke="url(#sx-ring)" stroke-width="4"/>
  <g class="sx-arcs" fill="none" stroke-width="7.5" stroke-linecap="round">
    ${ARCS.map(([d, c]) => `<path d="${d}" stroke="${c}"/>`).join('')}</g>
  <circle cx="100" cy="100" r="84" class="sx-disc" fill="url(#sx-tile)"/>
  <g transform="translate(100,100) scale(1.1) translate(-100,-98.03)">
    <g fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" class="sx-brain">${BRAIN.map((d) => `<path d="${d}"/>`).join('')}</g>
    <path d="M100 54 L100 142" stroke="url(#sx-axon)" stroke-width="2.4" stroke-linecap="round" class="sx-axon"/>
    ${NODES.map(([x, y, c], i) => `<circle cx="${x}" cy="${y}" r="4.6" fill="${c}" class="sx-node" style="animation-delay:${(i * 0.45).toFixed(2)}s"/>`).join('')}
  </g>
</svg>`;
  return box;
}

// ---- page ---------------------------------------------------------------------------------------------------
/** Sections of the project page, in order; the section tracker follows this list. */
export const PROJECT_SECTIONS = [['top', 'Overview'], ['outputs', 'Outputs'], ['publications', 'Publications'], ['study', 'Question'],
  ['session', 'Session'], ['data', 'Data streams'], ['tasks', 'Tasks'], ['platform', 'Platform'], ['method', 'Method'], ['team', 'Team']];

const LIGHT = { warm: { name: 'Warm', spec: 'Warm white LED · 2014 K' }, cool: { name: 'Cool', spec: 'Cool white LED · 6250 K' } };
const STREAMS_ON = ['EEG', 'Wrist physiology', 'Facial thermography', 'Room conditions'];
const LOGGED = { q: ['Questionnaire', ...STREAMS_ON], rest: STREAMS_ON, task: ['Responses and response times', 'Soundscape', ...STREAMS_ON] };
const SEG_KIND = { q: 'survey', rest: 'rest', task: 'task' };

/** Interactive session timeline with a lighting switch (the light only tints this page). */
function sessionExplorer() {
  let light = 'warm';
  let current = 'R1';
  const detail = h('div', { class: 'phase-detail', 'aria-live': 'polite' });
  const bar = h('div', { class: 'blocks', role: 'tablist', 'aria-label': 'Session blocks' });
  const lightInfo = h('p', { class: 'light-info mono' });
  const lightBtns = Object.keys(LIGHT).map((id) => h('button', {
    type: 'button', class: `light-btn light-btn--${id}`, 'aria-pressed': 'false', onclick: () => { light = id; paint(); },
  }, LIGHT[id].name));
  function paint() {
    document.body.dataset.light = light;
    lightBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.classList.contains(`light-btn--${light}`))));
    lightInfo.textContent = `${LIGHT[light].spec} · one session per participant`;
    bar.querySelectorAll('.block').forEach((sg) => {
      const on = sg.dataset.id === current;
      sg.classList.toggle('is-on', on); sg.setAttribute('aria-selected', String(on)); sg.tabIndex = on ? 0 : -1;
    });
    const b = SESSION.find((x) => x.id === current);
    const i = SESSION.indexOf(b);
    clear(detail).append(
      h('p', { class: 'kicker' }, `Block ${i + 1} of ${SESSION.length} · ${b.min} min`),
      h('h3', { class: 'h3' }, b.title),
      h('p', {}, b.text),
      h('p', { class: 'stim mono' }, `◐ ${LIGHT[light].name.toLowerCase()} lighting throughout`),
      h('div', { class: 'chips' }, h('span', { class: 'chips__label mono' }, 'Recorded'), ...LOGGED[b.kind].map((r) => h('span', { class: 'chip' }, r))));
  }
  SESSION.forEach((b, i) => {
    const seg = h('button', {
      type: 'button', role: 'tab', class: `block block--${SEG_KIND[b.kind]}`, 'data-id': b.id, style: { flexGrow: b.min }, 'aria-label': `${b.title}, ${b.min} minutes`,
      onclick: () => { current = b.id; paint(); },
      onkeydown: (e) => {
        const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return;
        current = SESSION[(i + k + SESSION.length) % SESSION.length].id; paint(); bar.querySelector('.is-on')?.focus();
      },
    }, h('span', { class: 'block__name' }, b.label), h('span', { class: 'block__time mono' }, `${b.min} min`));
    bar.append(seg);
  });
  paint();
  return h('div', { class: 'explorer reveal' },
    h('div', { class: 'explorer__top' },
      h('div', { class: 'light-switch', role: 'group', 'aria-label': 'Lighting condition' }, h('span', { class: 'mono' }, 'Lighting'), ...lightBtns),
      lightInfo),
    bar,
    h('p', { class: 'blocks__note mono' }, 'Block length = planned duration · hatched = questionnaire · click a block'),
    detail);
}

const KIND_LABEL = { Paper: 'Article' };

/** One open research output: what it is, where it lives, and a ready-made citation. */
function outputCard(o) {
  const kind = o.kind.toLowerCase();
  return h('article', { class: `card output kind-${kind} reveal` },
    h('p', { class: 'kicker' }, KIND_LABEL[o.kind] || o.kind),
    h('h3', { class: 'h3' }, o.title),
    h('p', {}, o.note),
    h('p', { class: 'card__id mono' }, `${o.where} · ${o.doi}`),
    h('div', { class: 'output__actions' },
      ext(doiUrl(o.doi), [h('span', {}, o.action), external()], { class: 'btn btn--line btn--sm' }),
      copyButton(o.cite.apa, `citation of the ${kind} (APA)`, 'Cite'),
      copyButton(o.cite.bibtex, `BibTeX entry of the ${kind}`, 'BibTeX')),
    h('p', { class: 'output__cite' }, o.cite.apa));
}

/** The four citable outputs (software, article, dataset, protocol) as cards. */
const OUTPUT_ORDER = ['Dataset', 'Protocol', 'Software', 'Paper'];
export const outputCards = () => h('div', { class: 'grid grid--2' },
  ...OUTPUT_ORDER.map((k) => OUTPUTS.find((o) => o.kind === k)).filter(Boolean).map(outputCard));

const DOI = (kind) => doiUrl(OUTPUTS.find((o) => o.kind === kind).doi);
const STUDY_REPO = 'https://github.com/tomarp/synapse-project';
const PLATFORM_REPO = 'https://github.com/tomarp/synapse-platform';

/** Recorded data streams (from the dataset description, v1.0.0). */
const STREAMS = [
  ['tasks', 'Experiment platform (v1)', 'Cognitive tasks', 'Eight tasks per session in two rounds: response, response time and correctness of 8,172 trials.'],
  ['eeg', 'Muse S headband', 'EEG', 'Four channels (TP9, AF7, AF8, TP10) at 256 Hz; 15.6 h over 20 sessions.'],
  ['wrist', 'ActiGraph LEAP', 'Wrist physiology', 'Photoplethysmography at 25 Hz, acceleration at 32 Hz and skin temperature every 12 s; 18 sessions.'],
  ['face', 'FLIR AX8 thermal camera', 'Facial thermography', 'Relative head-region temperature about every 10 s, derived from the thermal video; 20 sessions.'],
  ['room', 'ATMOCUBE room monitor', 'Room conditions', 'Air temperature, humidity, CO₂, particles, VOC, NOx, sound level and illuminance, every minute.'],
  ['survey', 'Questionnaires T0–T3', 'Subjective responses', 'State before the session, then the indoor environment, task experience and affect after the baseline and each round.'],
];
const QUESTION = [
  ['Light and sound together', 'Warm (2014 K) or cool (6250 K) LED lighting, with cafeteria babble or road traffic over headphones, in a simulated office.'],
  ['Mind, body and judgement', 'Cognitive performance, EEG, wrist physiology, facial temperature and questionnaires, with the room monitored throughout.'],
  ['One timeline, open data', 'All streams referenced to the same seven session blocks and published as a documented BIDS dataset.'],
];
const QUALITY = [
  ['Standard format', 'BIDS 1.10 with every column defined in a JSON sidecar; a data dictionary lists all 1,226 columns of all tables.'],
  ['Traceable curation', 'The dataset is built from the raw recordings with 29 documented curation decisions and a raw-file inventory with SHA-256 checksums.'],
  ['Quality reported', 'EEG coverage, gaps and saturation, wrist coverage, clock checks and questionnaire linkage are given per session.'],
  ['Limits stated', 'Ten participants; lighting is confounded with session order and with the colour theme of the task screens, and task variant with round.'],
  ['Re-runnable session', 'The tasks, timings and questionnaires of the study ship with the open platform as a ready-to-run protocol.'],
];
const TEAM = [
  ['Puneet Tomar', 'Data collection and curation, experiment platform', '0000-0002-5168-5471'],
  ['Tanmay Dave', 'Participant recruitment and field laboratory', '0009-0004-1255-9140'],
  ['Pawel Wargocki', 'Supervision (Technical University of Denmark)', '0000-0003-3865-3560'],
  ['Anna Laura Pisello', 'Supervision (University of Perugia)', '0000-0002-4527-6444'],
];

export function renderHome(root) {
  stopPreviews();
  const total = SESSION.reduce((n, x) => n + x.min, 0);
  const quick = (node) => h('li', {}, node);
  const paper = OUTPUTS.find((o) => o.kind === 'Paper');
  const page = h('main', { class: 'site site--project home' },
    h('div', { class: 'sheet sheet--first', id: 'top' },
      h('section', { class: 'hero hero--full' },
        h('div', { class: 'hero__glow', 'aria-hidden': 'true' }),
        h('div', { class: 'hero__in wrap' },
          emblem(),
          h('p', { class: 'kicker hero-kicker' }, ...acronym(PROJECT_FULL)),
          h('p', { class: 'hero-badges' }, ...['Within-subject laboratory study', 'Technical University of Denmark · June 2025', 'Open BIDS dataset']
            .map((x) => h('span', { class: 'hero-badge mono' }, x))),
          h('h1', { class: 'h1 hero__title' }, 'Neurophysiological, cognitive and perceptual responses to ',
            h('span', { class: 'grad' }, 'combined lighting and soundscape exposure')),
          h('p', { class: 'hero__sub' }, 'A within-subject experiment (10 adults, 20 sessions) crossing correlated colour temperature (2014 K and 6250 K) ',
            'with urban soundscapes (cafeteria babble and road traffic) in a simulated office. Cognitive performance, EEG, photoplethysmography, skin and ',
            'facial temperature, indoor-environment parameters and subjective ratings were recorded on a common session timeline.'),
          h('div', { class: 'cta-row' },
            h('button', { type: 'button', class: 'btn btn--solid', onclick: () => scrollToId('study') }, 'Explore the study', arrow()),
            h('a', { class: 'btn btn--line', href: '#/platform' }, 'Open the platform', arrow())),
          h('nav', { class: 'quick', 'aria-label': 'Quick access' },
            h('span', { class: 'quick__label mono' }, 'Quick access'),
            h('ul', {},
              quick(ext(DOI('Dataset'), [h('span', {}, 'Dataset'), external()])),
              quick(ext(DOI('Protocol'), [h('span', {}, 'Protocol'), external()])),
              quick(h('button', { type: 'button', onclick: () => scrollToId('publications') }, 'Publications')),
              quick(ext(STUDY_REPO, [h('span', {}, 'Code'), external()])),
              quick(h('button', { type: 'button', onclick: () => scrollToId('outputs') }, 'Cite')))))),
      h('section', { class: 'numbers' }, h('div', { class: 'wrap numbers__in' },
        ...[['10', 'adults, two sessions each'], ['2', 'lighting conditions: 2014 K and 6250 K'], ['2', 'urban soundscapes: cafeteria babble, road traffic'],
          ['6', 'data streams per session'], ['≈40 min', 'per session (34–55 min)']]
          .map(([v, l]) => h('div', { class: 'num reveal' }, h('span', { class: 'num__v' }, v), h('span', { class: 'num__l' }, l)))))),

    h('section', { class: 'section sheet', id: 'outputs' }, h('div', { class: 'wrap' },
      sectionHead('Open research outputs', 'Data, protocol, software and article',
        'Everything needed to understand, reuse or repeat the study is published with a persistent identifier. Each card carries its citation.'),
      outputCards())),

    h('section', { class: 'section section--band sheet', id: 'publications' }, h('div', { class: 'wrap' },
      sectionHead('Publications', 'Articles from SYNAPSE', 'Articles are listed here once they are published or posted as preprints.'),
      h('ul', { class: 'studies reveal' },
        h('li', {}, h('span', { class: 'pub-status mono' }, 'Preprint'),
          h('div', {}, ext(DOI('Paper'), paper.title, { class: 'studies__title' }), h('span', { class: 'muted' }, 'arXiv:2612.03842 · the experiment platform')))),
      h('p', { class: 'fine reveal' }, 'Study code and materials: ', ext(STUDY_REPO, 'tomarp/synapse-project'), '.'))),

    h('section', { class: 'section sheet', id: 'study' }, h('div', { class: 'wrap' },
      sectionHead('The question', 'Occupants meet light and sound together. Most experiments change one at a time.',
        'SYNAPSE varied lighting and urban soundscapes together in one controlled room and recorded how performance, brain, body and judgement responded, with the room monitored throughout.'),
      h('ol', { class: 'flow' }, ...QUESTION.map(([t, d], i) => h('li', { class: 'flow__step reveal' }, h('span', { class: 'flow__n mono' }, `0${i + 1}`), h('h3', { class: 'h3' }, t), h('p', {}, d)))),
      h('p', { class: 'fine reveal' }, 'Setting: field laboratory of the Department of Environmental and Resource Engineering, Technical University of Denmark, 24–26 June 2025. ',
        'Each participant completed one warm and one cool session on the same day (cool first for six, warm first for four); the soundscape order was reversed between the two sessions.'))),

    h('section', { class: 'section section--band sheet', id: 'session' }, h('div', { class: 'wrap' },
      sectionHead('Inside a session', `One session, seven blocks, up to ${total} minutes`,
        'Choose a lighting condition and click any block to see what the participant did and what was recorded.'),
      sessionExplorer())),

    h('section', { class: 'section sheet', id: 'data' }, h('div', { class: 'wrap' },
      sectionHead('Data', 'Six streams, one timeline',
        'Every stream can be cut into the same session blocks with the session timeline (device clocks agree within about a minute), so performance, brain, body and answers can be compared block by block.'),
      h('div', { class: 'grid grid--3 streams' }, ...STREAMS.map(([id, device, name, text]) => h('article', { class: `card stream stream--${id} reveal` },
        h('p', { class: 'kicker' }, device), h('h3', { class: 'h3' }, name), h('p', {}, text)))),
      h('p', { class: 'fine reveal' }, 'Raw thermal video, the free-text operator log and health-screening answers are not public; they are available from the authors under a data-use agreement within the terms of the participants\' consent.'))),

    h('section', { class: 'section section--band sheet', id: 'tasks' }, h('div', { class: 'wrap' },
      sectionHead('Tasks', 'The nine task paradigms',
        'The tasks of the SYNAPSE session (and the emotional-word Stroop of its first sessions). Try any of them in about a minute; you get your accuracy and response times, and nothing is saved.'),
      h('div', { class: 'task-grid' }, ...TASKS.map((t) => h('article', { class: 'task-card reveal' },
        preview(t.preview),
        h('div', { class: 'task-body' }, h('span', { class: 'tag mono' }, t.measures), h('h3', { class: 'h3' }, t.name), h('p', {}, t.text),
          h('a', { class: 'btn btn--line btn--sm', href: `#/try/${t.key}` }, 'Try it · 1 min', arrow()))))))),

    h('section', { class: 'section sheet', id: 'platform' }, h('div', { class: 'wrap split' },
      h('div', { class: 'reveal' },
        h('p', { class: 'kicker' }, 'The software'),
        h('h2', { class: 'h2' }, 'Meet the SYNAPSE experiment platform'),
        h('p', { class: 's-lead' }, 'The browser application that ran the study, rebuilt as open software: the tasks, questionnaires and soundscapes of SYNAPSE ',
          'as a ready-to-run protocol, an experiment designer for your own sessions, and a time-stamped record of every response. No installation, no server.'),
        h('div', { class: 'cta-row' },
          h('a', { class: 'btn btn--solid', href: '#/platform' }, 'Open the platform', arrow()),
          ext(PLATFORM_REPO, [h('span', {}, 'Source code'), external()], { class: 'btn btn--line' }))),
      h('div', { class: 'reveal' }, productMock()))),

    h('section', { class: 'section section--band sheet', id: 'method' }, h('div', { class: 'wrap' },
      sectionHead('Method', 'How the data can be reused'),
      h('ol', { class: 'principles' }, ...QUALITY.map(([t, x], i) => h('li', { class: 'reveal' },
        h('span', { class: 'flow__n mono' }, String(i + 1).padStart(2, '0')), h('h3', { class: 'h3' }, t), h('p', {}, x)))))),

    h('section', { class: 'section section--slim sheet', id: 'team' }, h('div', { class: 'wrap team' },
      h('p', { class: 'kicker' }, 'Team'),
      h('ul', { class: 'team__people' }, ...TEAM.map(([name, role, orcid]) => h('li', {},
        h('span', { class: 'team__name' }, name), h('span', { class: 'team__role' }, role),
        ext(`https://orcid.org/${orcid}`, 'ORCID', { class: 'team__link mono' })))),
      h('p', { class: 'team__aff' }, 'Department of Environmental and Resource Engineering, Technical University of Denmark · Environmental Applied Physics Lab at CIRIAF, ',
        'University of Perugia · within the ', ext('https://cordis.europa.eu/project/id/101073357', 'MuSIC'), ' Marie Skłodowska-Curie doctoral network · ',
        'signed informed consent of all participants, including to sharing pseudonymised data; under the university\'s procedures no Ethics Review Board approval was required.'))));
  clear(root).append(nav(), page, sectionTracker(PROJECT_SECTIONS), footer());
  stackSections(page);
  revealOnScroll(root);
}

/** Illustrative screen of a running task, drawn in HTML with a live colour-word preview. */
function productMock() {
  return h('div', { class: 'mock', 'aria-hidden': 'true' },
    h('div', { class: 'mock__bar' }, h('i'), h('i'), h('i'), h('span', { class: 'mono' }, 'synapse.ptomar.com · Step 6 of 15 · Colour task')),
    h('div', { class: 'mock-progress' }, ...Array.from({ length: 15 }, (_, k) => h('i', { class: k < 5 ? 'done' : k === 5 ? 'now' : '' }))),
    h('div', { class: 'mock-body' }, preview('stroop'),
      h('div', { class: 'mock-buttons' }, ...['RED', 'GREEN', 'BLUE', 'YELLOW'].map((c) => h('span', {}, c)))),
    h('div', { class: 'mock__log mono' },
      h('span', {}, '00:21:04.118  trial      stroop_word  23/60'),
      h('span', {}, '00:21:04.702  response   b            584 ms'),
      h('span', { class: 'dim' }, '00:21:05.402  trial      stroop_word  24/60')));
}

// ---- author ------------------------------------------------------------------------------------------------
export function authorCard(author) {
  return h('div', { class: 'card author-card' },
    h('p', { class: 'kicker' }, 'Author'),
    h('div', { class: 'author' },
      h('div', { class: 'avatar' }, author.name.split(' ').map((w) => w[0]).join('')),
      h('div', {},
        h('h3', { class: 'h3' }, author.name),
        h('ul', { class: 'plain small' }, ...author.affiliations.map((a) => h('li', {}, a))),
        socialLinks(author))));
}

/** "SYnergistic Neurophysiological …" with the letters of the acronym highlighted. */
function acronym(full) {
  const caps = ['SY', 'N', 'A', 'P', 'S', 'E'];
  const words = full.split(' ');
  let k = 0;
  return words.flatMap((w, i) => {
    const sp = i ? ' ' : '';
    if (['of', 'in', 'and'].includes(w) || k >= caps.length) return [sp + w];
    const n = caps[k++].length;
    return [sp, h('b', {}, w.slice(0, n).toUpperCase()), w.slice(n)];
  });
}
