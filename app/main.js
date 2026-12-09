// Routing and the website pages: the project page, the platform (new session, recordings, protocol details), try-outs
// and previews, the designer, guide and about.
// Hash routes: #/ · #/project/<section> · #/cite · #/platform · #/start[/id] · #/demo · #/data[/id] · #/try/<task> ·
// #/designer[/id|draft] · #/preview · #/guide · #/about
import { allProtocols, showDesigner } from './designer.js';
import { baseName, sessionFiles, toCsv, zip } from './export.js';
import { authorCard, outputCards, renderHome, stopPreviews } from './home.js';
import { footer, nav, platformNav } from './nav.js';
import { ext, revealOnScroll, scrollToId, sectionHead, stackSections } from './site.js';
import { applyUiTheme, leaveSite } from './theme.js';
import { APP_VERSION, AUTHOR, PROJECT_FULL } from './info.js';
import { applyShuffleGroups, audioFor, estimateSeconds, loadJson, STEP_TYPES, validate } from './protocol.js';
import { runSession } from './runner.js';
import { AUDIO } from './stimuli.js';
import { deleteSession, getPref, getSession, listSessions, saveSession, setPref } from './storage.js';
import { audioUrl } from './audio_store.js';
import { clear, deepCopy, download, h, isoLocal, makeRng, newSeed, uuid } from './util.js';

export { APP_VERSION };
const root = document.getElementById('app');
const REPO = 'https://github.com/tomarp/synapse-platform';

/** A platform page that is not the console: one sheet with the title, the platform navigation and the content. */
const page = (current, title, lead, ...content) => {
  const main = h('main', { class: 'site site--platform' },
    h('section', { class: 'sheet sheet--first section page-sheet' },
      h('div', { class: 'welcome__glow', 'aria-hidden': 'true' }),
      h('div', { class: 'wrap' },
        h('p', { class: 'kicker' }, `SYNAPSE experiment platform · v${APP_VERSION}`),
        h('h1', { class: 'h1 welcome__title' }, title),
        lead ? h('p', { class: 'welcome__sub' }, lead) : null,
        platformNav(current),
        h('div', { class: 'page-body' }, ...content))));
  return [nav(), main, footer({ compact: true })];
};
const show = (...nodes) => { clear(root).append(...nodes.flat()); revealOnScroll(root); };
const fmtMin = (sec) => (sec < 90 ? `${Math.round(sec)} s` : `${Math.round(sec / 60)} min`);

function home(section) {
  renderHome(root);
  if (section) requestAnimationFrame(() => scrollToId(section, true));
}

// ---- try-outs, previews, test runs (never kept) -------------------------------------------------------------
function runThrowaway(protocol, back, label) {
  const session = {
    format: 'synapse-session/1', app_version: APP_VERSION, id: uuid(), demo: true, try_out: true, participant_id: 'TRY', session_id: label,
    fields: Object.fromEntries((protocol.session_fields || []).map((f) => [f.id, f.options[0]])),
    protocol, seed: newSeed(), status: 'running', current_step: 0, started_at: isoLocal(), events: [], trials: [], answers: [], environment: {},
    back_label: back === '#/' ? 'Back to the start page' : 'Back to the designer',
  };
  session.protocol.steps = applyShuffleGroups(protocol.steps, makeRng(session.seed));
  location.hash = '#/run';
  leaveSite();
  runSession(root, session, {
    onExit: (s) => {
      deleteSession(s.id);
      if (s.retry) runThrowaway(deepCopy(protocol), back, label); else location.hash = back;
    },
  });
}

/** One task of the SYNAPSE session, few trials, no time limit. */
async function tryTask(key) {
  const p = await loadJson('protocols/synapse_full_session.json');
  let step = p.steps.find((s) => s.id === key);
  if (key === 'stroop_emotional') step = { ...p.steps.find((s) => s.id === 'stroop_word'), id: 'stroop_emotional', variant: 'emotional_image', title: 'Emotional-word Stroop' };
  if (!step) return home();
  step = { ...step, time_limit_s: 0, audio: '', background: '', trials: 12, trials_per_level: 10, levels: [1, 2], max_trials: 3 };
  runThrowaway({ ...p, id: `try_${key}`, name: `Try: ${step.title}`, steps: [step], settings: { ...p.settings, play_audio: false, theme_field: '' } }, '#/', key);
}

function preview() {
  const req = JSON.parse(sessionStorage.getItem('synapse.preview') || 'null');
  if (!req) return home();
  const p = req.protocol;
  if (req.step !== null) p.steps = [p.steps[req.step]];
  runThrowaway(p, '#/designer/draft', req.step === null ? 'test_run' : 'preview');
}

// ---- platform: new session, recordings, protocol details ------------------------------------------------------
function nextId(ids, fallback) {
  const nums = ids.map((x) => /^(.*?)(\d+)$/.exec(x)).filter(Boolean);
  if (!nums.length) return fallback;
  const [, prefix, n] = nums.sort((a, b) => Number(a[2]) - Number(b[2])).at(-1);
  return prefix + String(Number(n) + 1).padStart(n.length, '0');
}

const STEP_KIND = { message: 'message', questionnaire: 'survey', baseline: 'rest' };
const kindOf = (step) => STEP_KIND[step.type] || 'task';

/**
 * The platform page: three stacked sheets. "New session" (setup form and what the operator needs beside it),
 * "Recorded sessions" (the data in this browser) and "Protocol and operating notes".
 * mode: 'start' or 'demo'; highlight: id of a session to mark in the recordings; scrollTo: section id to open at.
 */
async function platformPage(mode = 'start', { protocolId = null, highlight = null, scrollTo = null } = {}) {
  const demo = mode === 'demo';
  const protocols = (await allProtocols()).filter((p) => !validate(p).length);
  const chosen = protocols.find((p) => p.id === (demo ? 'synapse_full_session' : protocolId)) || protocols.find((p) => p.id === getPref('last_protocol')) || protocols[0];
  const sel = h('select', { id: 'protocol' }, ...protocols.map((p) => h('option', { value: p.id }, p.name)));
  sel.value = chosen.id;
  const pid = h('input', { id: 'participant', autocomplete: 'off', placeholder: 'e.g. P01', required: true });
  const sid = h('input', { id: 'session', autocomplete: 'off', placeholder: 'e.g. A or 1', required: true });
  const hint = h('div', { class: 'row small' });
  const fieldsBox = h('div', { class: 'grid2' });
  const fs = h('input', { type: 'checkbox', checked: true });
  const protoCard = h('div', { class: 'stat-card' });
  const journey = h('div', { class: 'journey', 'aria-label': 'Protocol steps' });
  const soundBox = h('div', {});
  const fieldInputs = {};
  const current = () => protocols.find((x) => x.id === sel.value);
  const draw = () => {
    const p = current();
    const total = p.steps.reduce((n, x) => n + estimateSeconds(x), 0);
    clear(protoCard).append(
      h('span', { class: 'stat-card__lbl mono' }, 'Protocol'),
      h('span', { class: 'stat-card__title' }, p.name),
      h('span', { class: 'strip', 'aria-hidden': 'true' }, ...p.steps.map((x) => h('i', {
        class: `strip__seg strip__seg--${kindOf(x)}`, style: { flexGrow: Math.max(20, estimateSeconds(x)) }, title: x.title || x.id }))),
      h('span', { class: 'stat-card__sub mono' }, `${p.id} · ${p.steps.length} steps · ≈ ${fmtMin(total)}`));
    clear(journey).append(
      h('p', { class: 'journey__head mono' }, h('span', {}, 'Protocol steps'), h('span', {}, `${p.steps.length} steps · ≈ ${fmtMin(total)}`)),
      h('ol', {}, ...p.steps.map((x, i) => h('li', { class: `journey__step journey__step--${kindOf(x)}` },
        h('span', { class: 'journey__n mono' }, String(i + 1).padStart(2, '0')),
        h('span', { class: 'journey__dot', 'aria-hidden': 'true' }),
        h('span', { class: 'journey__name' }, x.title || x.id, h('small', {}, STEP_TYPES[x.type]?.label || x.type)),
        h('span', { class: 'journey__len mono' }, `≈ ${fmtMin(estimateSeconds(x))}`)))),
      h('p', { class: 'journey__foot mono' }, p.description || p.name));
    clear(fieldsBox);
    Object.keys(fieldInputs).forEach((k) => delete fieldInputs[k]);
    for (const f of p.session_fields || []) {
      const x = h('select', { 'data-field': f.id }, ...f.options.map((o) => h('option', { value: o }, o)));
      fieldInputs[f.id] = x;
      fieldsBox.append(h('label', { class: 'field' }, h('span', {}, f.label || f.id), x));
    }
    drawExtras();
  };
  const drawExtras = () => {
    const p = current();
    const earlier = listSessions().filter((x) => !x.demo && x.protocol.id === p.id);
    clear(hint);
    if (!demo && earlier.length) {
      const next = nextId(earlier.map((x) => x.participant_id), '');
      hint.append(h('span', { class: 'muted' }, `${earlier.length} earlier session(s) with this protocol. `),
        next ? h('button', { class: 'btn ghost small', onclick: () => { pid.value = next; pid.dispatchEvent(new Event('input')); } }, `Next participant: ${next}`) : null);
    }
    const used = [...new Set(p.steps.map((x) => audioFor(p, x, Object.fromEntries(Object.entries(fieldInputs).map(([k, v]) => [k, v.value])))).filter(Boolean))];
    clear(soundBox);
    if (used.length && p.settings?.play_audio !== false) {
      const audio = new Audio();
      soundBox.append(h('div', { class: 'row' }, h('span', { class: 'muted small' }, 'Sound check (headphones on):'),
        ...used.map((src) => h('button', { type: 'button', class: 'btn small', onclick: async () => {
          audio.pause(); audio.src = await audioUrl(src) || ''; audio.volume = p.settings?.audio_volume ?? 0.8; audio.currentTime = 0; audio.play().catch(() => {});
          setTimeout(() => audio.pause(), 4000);
        } }, `▶ ${Object.values(AUDIO).find((a) => a.src === src)?.label || src.split(/[/:]/).pop()}`))));
    }
  };
  pid.addEventListener('input', () => {
    const done = listSessions().filter((x) => x.participant_id === pid.value.trim() && x.protocol.id === sel.value).map((x) => x.session_id);
    if (done.length && !sid.value) sid.value = nextId(done, '');
  });
  sel.addEventListener('change', draw);
  fieldsBox.addEventListener('change', drawExtras);
  draw();
  // A session (real or demo) starts only with a participant ID and a session ID: they name the data files and every
  // row. An empty field is marked and its message appears right under it.
  const fieldError = (input, text) => h('span', { class: 'field-error', id: `${input.id}-error`, role: 'alert', hidden: true }, text);
  const errors = new Map([[pid, fieldError(pid, 'Enter a participant ID (e.g. P01).')], [sid, fieldError(sid, 'Enter a session ID (e.g. A or 1).')]]);
  const missing = () => [pid, sid].filter((x) => !x.value.trim());
  [pid, sid].forEach((x) => {
    x.setAttribute('aria-describedby', `${x.id}-error`);
    x.addEventListener('input', () => {
      if (!x.value.trim()) return;
      x.classList.remove('is-invalid'); x.removeAttribute('aria-invalid'); errors.get(x).hidden = true;
    });
  });
  const begin = async (asDemo) => {
    const empty = missing();
    if (empty.length) {
      empty.forEach((x) => { x.classList.add('is-invalid'); x.setAttribute('aria-invalid', 'true'); errors.get(x).hidden = false; });
      empty[0].focus();
      return;
    }
    const dup = !asDemo && listSessions().find((x) => !x.demo && x.participant_id === pid.value.trim() && x.session_id === sid.value.trim() && x.protocol.id === sel.value);
    if (dup && !confirm(`Participant ${pid.value} already has a session "${sid.value}" with this protocol. Start another one anyway?`)) return;
    const p = deepCopy(current());
    delete p.built_in;
    setPref('last_protocol', p.id);
    const seed = newSeed();
    const ordered = applyShuffleGroups(p.steps, makeRng(seed));
    const session = {
      format: 'synapse-session/1', app_version: APP_VERSION, id: uuid(), demo: asDemo,
      participant_id: pid.value.trim(), session_id: sid.value.trim(),
      fields: Object.fromEntries(Object.entries(fieldInputs).map(([k, x]) => [k, x.value])),
      protocol: { ...p, steps: ordered }, step_order: ordered.map((x) => x.id),
      seed, status: 'running', current_step: 0, started_at: isoLocal(), finished_at: null,
      environment: { user_agent: navigator.userAgent, language: navigator.language, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        screen: `${screen.width}x${screen.height}@${devicePixelRatio}`, viewport: `${innerWidth}x${innerHeight}` },
      events: [], trials: [], answers: [],
    };
    saveSession(session);
    if (fs.checked) await document.documentElement.requestFullscreen?.().catch(() => {});
    run(session);
  };
  const go = h('button', { type: 'button', class: 'btn primary big btn--live', onclick: () => begin(demo) },
    h('span', { class: 'live-dot', 'aria-hidden': 'true' }), demo ? 'Start the demo' : 'Start session');
  const second = demo
    ? h('a', { class: 'btn big', href: '#/platform' }, 'Real session instead')
    : h('button', { type: 'button', class: 'btn big', title: 'Runs this protocol now as a demo: every step can be skipped; the data are marked as demo', onclick: () => begin(true) }, 'Quick demo');

  const paused = listSessions().filter((x) => !x.try_out && (x.status === 'paused' || x.status === 'running'));
  const key = (k) => h('kbd', {}, k);
  const form = h('section', { class: 'panel panel--primary setup-panel' },
    h('h2', {}, demo ? 'Demo setup' : 'Session setup'),
    h('label', { class: 'field' }, h('span', {}, 'Experiment (protocol)'), sel),
    h('div', { class: 'grid2' }, h('label', { class: 'field' }, h('span', {}, 'Participant ID'), pid, errors.get(pid)), h('label', { class: 'field' }, h('span', {}, 'Session ID'), sid, errors.get(sid))),
    hint,
    fieldsBox,
    soundBox,
    h('details', { class: 'checklist' }, h('summary', {}, 'Before you start: checklist'),
      h('ul', {}, h('li', {}, 'Use a participant code, never a name.'), h('li', {}, 'Close other programs and silence notifications.'),
        h('li', {}, 'Check the headphones and the volume with the sound check.'), h('li', {}, 'After the session, download the data from Recordings.'))),
    h('label', { class: 'check' }, fs, ' Full screen (recommended)'),
    h('div', { class: 'actions setup-actions' }, go, second));

  const consoleSheet = h('section', { class: 'sheet sheet--first console', id: 'console', 'data-stack': 'flow' },
    h('div', { class: 'welcome__glow', 'aria-hidden': 'true' }),
    h('div', { class: 'wrap console__in' },
      h('div', { class: 'welcome__text' },
        h('p', { class: 'kicker' }, `SYNAPSE experiment platform · v${APP_VERSION}`),
        h('h1', { class: 'h1 welcome__title' }, demo ? 'Demo session' : 'New session'),
        h('p', { class: 'welcome__sub' }, demo
          ? 'The full SYNAPSE session (about 40 minutes) as participants saw it. Enter a participant and a session ID, then start; skip steps from the bar at the top. The data are kept and marked as demo.'
          : 'Choose the experiment, register the participant and the conditions, check the sound, and start. Every response and event is time-stamped.'),
        paused.length ? h('div', { class: 'resume', role: 'status' },
          h('span', {}, paused.length === 1 ? '1 unfinished session in this browser' : `${paused.length} unfinished sessions in this browser`),
          ...paused.map((x) => h('a', { class: 'btn btn--solid btn--sm', href: `#/resume/${x.id}` }, `Resume ${x.participant_id} · ${x.session_id}`))) : null,
        h('div', { class: 'board' },
          protoCard,
          h('div', { class: 'stat-card' },
            h('span', { class: 'stat-card__lbl mono' }, 'Stored in this browser'),
            h('span', { class: 'stat-card__big mono' }, String(listSessions().filter((x) => !x.try_out).length)),
            h('span', { class: 'stat-card__sub' }, 'sessions · download after each one')),
          h('div', { class: 'stat-card stat-card--wide' },
            h('span', { class: 'stat-card__lbl mono' }, 'During a session'),
            h('span', { class: 'keys' },
              h('span', {}, key('Alt'), key('→'), ' next step'), h('span', {}, key('Alt'), key('←'), ' previous step'),
              h('span', {}, key('Alt'), key('M'), ' step menu'), h('span', {}, key('Esc'), key('Esc'), ' leave a demo')))),
        platformNav(demo ? 'demo' : 'start', { onPage: scrollToId })),
      form));

  const recordingsSheet = h('section', { class: 'sheet section', id: 'recordings', 'data-stack': 'fit' }, h('div', { class: 'wrap' },
    sectionHead('Recordings', 'Recorded sessions', 'Stored only in this browser until deleted. Download them after each session and keep a backup.'),
    recordings(highlight, () => platformPage(mode, { protocolId: sel.value, highlight, scrollTo: 'recordings' }))));

  const tip = (title, ...text) => h('li', {}, h('strong', {}, title), h('span', {}, ...text));
  const detailsSheet = h('section', { class: 'sheet section section--band', id: 'details' }, h('div', { class: 'wrap' },
    sectionHead('Details', 'Protocol and operating notes'),
    h('div', { class: 'home-grid' },
      journey,
      h('section', { class: 'panel' },
        h('h2', {}, 'Operating notes'),
        h('ul', { class: 'tips' },
          tip('Demo', 'Runs the full SYNAPSE session; every step can be skipped. Demo data are kept and marked as demo.'),
          tip('Full-screen mode', 'Recommended for participants; Esc leaves it. The session continues in the window.'),
          tip('Researcher controls', 'The bar at the top skips, repeats or jumps to a step and exits; live sessions ask for confirmation first.'),
          tip('Data storage', 'Each session is saved in this browser as it runs and can be resumed after a reload. Download the files when it ends.'),
          tip('Your own experiment', 'Build or change a protocol in the ', h('a', { href: '#/designer' }, 'Designer'), ' and share it as a JSON file.')),
        h('p', { class: 'p-links' },
          h('a', { href: '#/guide' }, 'Guide'),
          ext(`${REPO}/blob/main/docs/documentation.md`, 'Documentation'),
          ext(REPO, 'Source code'),
          h('a', { href: '#/about' }, 'About'),
          h('a', { href: '#/project/outputs' }, 'Cite'))))));

  const main = h('main', { class: 'site site--platform' }, consoleSheet, recordingsSheet, detailsSheet);
  clear(root).append(nav(), main, footer({ compact: true }));
  stackSections(main);
  revealOnScroll(root);
  if (scrollTo) requestAnimationFrame(() => scrollToId(scrollTo, true));
  else { window.scrollTo(0, 0); if (!demo) pid.focus({ preventScroll: true }); }
}

function run(session) {
  location.hash = '#/run';
  leaveSite();
  runSession(root, session, {
    onExit: (s) => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      location.hash = s.status === 'completed' ? `#/data/${s.id}` : '#/platform';
    },
  });
}

// ---- recordings ---------------------------------------------------------------------------------------------
function stepSummary(s) {
  const by = {};
  for (const t of s.trials.filter((x) => x.phase !== 'practice')) (by[t.step_id] ||= []).push(t);
  return Object.entries(by).map(([id, ts]) => {
    const ok = ts.filter((t) => t.correct === 1);
    const rts = ok.map((t) => t.rt_ms).sort((a, b) => a - b);
    return { id, n: ts.length, acc: Math.round((100 * ok.length) / ts.length), rt: rts.length ? rts[Math.floor(rts.length / 2)] : null };
  });
}

function combinedFiles(sessions) {
  const withFields = (s, rows) => rows.map((r) => ({ ...r, protocol_id: s.protocol.id, demo: !!s.demo,
    ...Object.fromEntries(Object.entries(s.fields || {}).map(([k, v]) => [`field_${k}`, v])) }));
  return [
    ['all_sessions_trials.csv', toCsv(sessions.flatMap((s) => withFields(s, s.trials)))],
    ['all_sessions_questionnaires.csv', toCsv(sessions.flatMap((s) => withFields(s, s.answers)), ['participant_id', 'session_id', 'step_id', 'attempt', 'questionnaire_id', 'item_id'])],
    ['all_sessions_events.csv', toCsv(sessions.flatMap((s) => s.events), ['participant_id', 'session_id', 'step_id', 'event', 'detail', 'time', 'elapsed_ms'])],
    ...sessions.map((s) => [`sessions/${baseName(s)}_session.json`, JSON.stringify(s, null, 2)]),
  ];
}

/** Table of the sessions in this browser, with per-task summaries and downloads; `redraw` re-renders after a change. */
function recordings(highlight, redraw) {
  const showDemo = getPref('show_demo', false);
  const all = listSessions().filter((s) => !s.try_out);
  const sessions = all.filter((s) => showDemo || !s.demo || s.id === highlight);
  const zipOne = (s) => download(`${baseName(s)}.zip`, zip(sessionFiles(s)));
  const rows = sessions.flatMap((s) => {
    const sum = stepSummary(s);
    const detail = h('tr', { class: 'detail', hidden: s.id !== highlight }, h('td', { colspan: 8 },
      sum.length ? h('div', { class: 'chip-row' }, ...sum.map((x) => h('span', { class: 'chip' }, `${x.id}: ${x.n} trials · ${x.acc}% correct${x.rt ? ` · ${x.rt} ms` : ''}`)))
        : h('span', { class: 'muted small' }, 'No task trials.')));
    return [h('tr', { class: s.id === highlight ? 'hl' : '' },
      h('td', {}, h('button', { class: 'linkish', onclick: () => { detail.hidden = !detail.hidden; }, title: 'Show results per task' }, '▸ ', s.participant_id)),
      h('td', {}, s.session_id), h('td', {}, s.protocol.name), h('td', {}, (s.started_at || '').replace('T', ' ').slice(0, 16)),
      h('td', {}, h('span', { class: `pill-status pill-status--${s.status}` }, s.status), s.demo ? h('span', { class: 'badge-soft' }, 'demo') : null),
      h('td', { class: 'num' }, s.trials.length), h('td', { class: 'num' }, s.answers.length),
      h('td', { class: 'actions' },
        h('button', { class: 'btn small', onclick: () => zipOne(s) }, 'Download'),
        h('button', { class: 'btn ghost small', onclick: () => {
          if (confirm(`Delete the data of ${s.participant_id} / ${s.session_id}? Download them first if you need them.`)) { deleteSession(s.id); redraw(); }
        } }, 'Delete'))), detail];
  });
  const demoToggle = h('input', { type: 'checkbox', checked: showDemo });
  demoToggle.addEventListener('change', () => { setPref('show_demo', demoToggle.checked); redraw(); });
  return h('div', { class: 'rec-group reveal' },
    all.length ? h('div', { class: 'row space' },
      h('label', { class: 'check' }, demoToggle, ' Show demo sessions'),
      h('button', { class: 'btn primary', disabled: !sessions.length, onclick: () => download(`synapse_data_${isoLocal().slice(0, 10)}.zip`, zip(combinedFiles(sessions))) },
        `⬇ Download all (${sessions.length})`)) : null,
    sessions.length ? h('div', { class: 'table-scroll' }, h('table', { class: 'table sessions' },
      h('thead', {}, h('tr', {}, ...['Participant', 'Session', 'Protocol', 'Started', 'Status', 'Trials', 'Answers', ''].map((t) => h('th', {}, t)))),
      h('tbody', {}, ...rows)))
      : h('p', { class: 'rec-empty' }, all.length ? 'Only demo sessions are stored; tick "Show demo sessions" to see them.' : 'No sessions recorded in this browser yet.'),
    h('details', { class: 'files' }, h('summary', {}, 'What is in the files?'),
      h('ul', {},
        h('li', {}, h('strong', {}, 'Download (one session): '), 'a ZIP with trials.csv (one row per response), questionnaires.csv (one row per answer), events.csv (steps, time limits, soundscapes) and session.json (everything, including the protocol and the random seed).'),
        h('li', {}, h('strong', {}, 'Download all: '), 'the same tables for all listed sessions combined in one file each (ready for R, Python or SPSS), plus every session.json.'),
        h('li', {}, 'Practice trials are marked phase = practice. Conditions are in the columns field_<name>.'))),
    all.length ? h('div', { class: 'row danger-zone' }, h('button', { class: 'btn ghost small', onclick: () => {
      if (confirm('Delete ALL sessions from this browser? This cannot be undone.')) { all.forEach((s) => deleteSession(s.id)); redraw(); }
    } }, 'Delete all sessions')) : null);
}

// ---- guide and about ----------------------------------------------------------------------------------------
function guide() {
  const step = (n, title, ...body) => h('section', { class: 'card guide-step reveal' }, h('span', { class: 'flow__n mono' }, `0${n}`), h('div', {}, h('h2', { class: 'h3' }, title), ...body));
  show(page('guide', 'Guide: your own experiment in six steps', 'No programming is needed. Everything happens in the browser; the data stay on your computer.',
    step('1', 'Start from a template', h('p', {}, 'Open the ', h('a', { href: '#/designer' }, 'Designer'), ' and choose a template: Blank, Quick cognitive battery, Single task, Before/after, or the full SYNAPSE session. You can change everything afterwards.')),
    step('2', 'Choose and order the steps', h('p', {}, 'Add steps from the step library: messages, questionnaires, a rest baseline and the tasks (n-back, Stroop, flanker, visual). Drag ⋮⋮ to reorder. For each task set the number of trials and, if you like, practice trials with ✓/✗ feedback.'),
      h('p', { class: 'muted' }, 'Under "More options": time limit, your own instruction text (e.g. in another language), soundscape, background image, and a random-order group to counterbalance the task order.')),
    step('3', 'Add your questions', h('p', {}, 'A questionnaire step can use the SYNAPSE questionnaires or your own questions: rating scales (1–k with end labels), single or multiple choice, dropdowns, text and numbers. Each question gets a variable name, stored as item_id with every answer in the data.')),
    step('4', 'Define conditions', h('p', {}, 'Conditions (e.g. lighting = warm / cool, order = AB / BA) are chosen when a session starts and saved in every data row. Soundscapes and the colour theme can follow a condition.')),
    step('5', 'Test, save and share', h('p', {}, 'Use ▶ Preview on a step, or ▶ Test run for the whole session (nothing is saved). Then Save. Export file creates a JSON protocol you can send to colleagues; they load it with Import file and run exactly the same experiment.')),
    step('6', 'Run and download', h('p', {}, 'On the ', h('a', { href: '#/platform' }, 'Platform'), ' page, enter the participant and session IDs and the conditions, check the sound, and start in full screen. Afterwards, ', h('a', { href: '#/data' }, 'Recorded sessions'), ' shows a quick summary and downloads one ZIP per session or all sessions as combined CSV tables.')),
    h('section', { class: 'card reveal' }, h('h2', { class: 'h3' }, 'Good practice'),
      h('ul', {},
        h('li', {}, 'Pilot the full session yourself with Test run, then with one colleague.'),
        h('li', {}, 'Run all participants on the same computer, screen and browser; keep the volume fixed.'),
        h('li', {}, 'Download the data after every session; clearing the browser deletes them.'),
        h('li', {}, 'Report the protocol file and the app version with your results; the protocol is also saved inside every session file.')))));
}

function about() {
  show(page('about', 'About', 'The software, its author, the research outputs to cite, privacy, timing and media credits.',
    authorCard(AUTHOR),
    h('h2', { class: 'h2 page-h2' }, 'Research outputs'), outputCards(),
    h('section', { class: 'card about-card' },
      h('h2', { class: 'h3' }, 'The software'),
      h('p', {}, `SYNAPSE (${PROJECT_FULL}) experiment platform. It grew out of the task platform used in the SYNAPSE study `,
        '(Technical University of Denmark, June 2025) and is now an open tool for cognitive experiments in multi-domain indoor-environment research, building informatics and beyond. ',
        'The built-in "SYNAPSE full session" re-implements the tasks, stimuli, timings and questionnaires of the study in its main configuration (60 trials per n-back level and per flanker variant); the study data were collected with the 2025 version of the platform (version 1).'),
      h('h3', {}, 'Privacy'),
      h('p', {}, 'The app runs entirely in the browser and sends no data anywhere. Responses stay in this browser\'s storage until you download or delete them.'),
      h('h3', {}, 'Timing'),
      h('p', {}, 'Stimulus onset is time-stamped with performance.now() after two animation frames, i.e. in the frame after the stimulus was committed to the screen; image stimuli are shown only after they have loaded and been decoded. Response times are measured from that onset. ',
        'Their accuracy depends on the browser, the display and the input device; it has not been measured with external hardware (e.g. a photodiode). Times come from the computer\'s clock; there is no trigger or marker output to other devices.'),
      h('h3', {}, 'Media credits'),
      h('ul', {},
        h('li', {}, 'Task images and backgrounds: AI-generated with OpenAI GPT-4o (ChatGPT) and Microsoft Designer Image Creator, as declared by the C2PA content credentials of the original files.'),
        h('li', {}, 'Typeface: Geist and Geist Mono (The Geist Project Authors), under the SIL Open Font License 1.1 (fonts/OFL.txt).'),
        h('li', {}, 'Soundscapes: noise with the spectrum and level of the recordings used in SYNAPSE (the recordings themselves cannot be redistributed). You can upload your own files in the Designer.'),
        h('li', {}, 'Logos of the University of Perugia, the Technical University of Denmark, the MuSIC doctoral network, the Marie Skłodowska-Curie Actions and the European Union belong to their owners and are shown as acknowledgement; they are not covered by the software licence.')),
      h('h3', {}, 'Licence'),
      h('p', {}, 'Code: MIT licence. Logos belong to their owners.'))));
}

// ---- router -------------------------------------------------------------------------------------------------
async function route() {
  const [, view, arg] = location.hash.replace(/^#\/?/, '#/').split('/');
  stopPreviews();
  if (view === 'run') return;                              // the runner owns the screen (and its theme)
  applyUiTheme();
  delete document.body.dataset.light;
  document.title = ['', 'project', 'cite'].includes(view || '') ? 'SYNAPSE · Synergistic Neurophysiological Assessment of Perception in Sensory Environments'
    : 'SYNAPSE experiment platform';
  window.scrollTo(0, 0);
  if (view === 'try') return tryTask(arg);
  if (view === 'preview') return preview();
  if (view === 'platform') return platformPage('start');
  if (view === 'start') return platformPage('start', { protocolId: arg ? decodeURIComponent(arg) : null });
  if (view === 'demo') return platformPage('demo');
  if (view === 'data') return platformPage('start', { highlight: arg || null, scrollTo: 'recordings' });
  if (view === 'designer' || view === 'settings') return showDesigner(root, arg ? decodeURIComponent(arg) : null);
  if (view === 'guide') return guide();
  if (view === 'about') return about();
  if (view === 'project') return home(arg);
  if (view === 'cite') return home('outputs');
  if (view === 'resume') {
    const s = getSession(arg);
    if (s) { s.status = 'running'; s.events.push({ participant_id: s.participant_id, session_id: s.session_id, step_id: '', event: 'resumed', detail: `step ${s.current_step + 1}`, time: isoLocal(), elapsed_ms: s.elapsed_ms || 0 }); return run(s); }
  }
  return home();
}

window.addEventListener('hashchange', route);
if (location.hash === '#/run') location.hash = '#/';
route();
