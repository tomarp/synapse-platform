# Changelog

## Unreleased

- **Article**: the article describing the platform is on arXiv (arXiv:2612.03842,
  https://doi.org/10.48550/arXiv.2612.03842). It is cited on the site, in the README and as the preferred citation in
  `CITATION.cff`.
- **Website design**: the website follows the design of the sister project NEUROSYNC (neurosync.ptomar.com): dark only,
  the Geist typeface (SIL Open Font License, `fonts/`), and a floating header with a Project | Platform switch.
  - *Project* (`#/`): stacked sections (each slides over the previous one) with a section tracker in the left margin
    (a floating pill on narrow screens): overview with an animated SYNAPSE mark and key numbers, research outputs with
    ready-made citations (APA and BibTeX), the tasks, the SYNAPSE study, a session explorer, the platform and the workflow.
  - *Platform* (`#/platform`, also `#/start`, `#/demo`, `#/data`): new session (setup form beside the protocol, the
    sessions stored in this browser and the shortcuts), recorded sessions, and the protocol steps with operating notes,
    as stacked sheets; the designer, guide and about pages share its header and navigation.
  - Footer with partner logos and funding, and contact links as icon rows.
  The participant screens of a session, try-out or preview are unchanged: the new styles apply only while a website page
  is shown (`body[data-ui="site"]`, `styles/site.css`, `app/site.js`).

## 2.3.0 — 2026-12-01

- **Timing of image stimuli**: the emotional-word Stroop now loads each word image during the fixation and shows it
  only once it is decoded, so that onset is the frame in which the image is painted (before, onset could precede the
  image on the first presentation). The visual tasks likewise show their image only once it is decoded. The images of a step
  are pre-loaded when it starts, and an image that fails to load is logged (`image_error`).
- **Soundscape recorded when the app does not play it**: with playback switched off (sound from another device, as in
  the SYNAPSE study), the soundscape that the protocol assigns to each step is still logged (`soundscape` event, marked
  "not played") and stored with every trial; the new trial column `audio_played` says whether the app played it.
  Before, nothing was recorded when playback was off.
- **Tests in three browser engines**: the end-to-end scenarios run in Chromium, Firefox and WebKit
  (`python tests/e2e_test.py [engine]`); a GitHub Actions workflow runs the unit tests and the end-to-end tests in all
  three engines on every push.
- **Scripts of the software paper** in `paper/`: the generator check over 10,000 seeds, the storage measurement of a
  complete SYNAPSE session, and the screenshots.
- **Wording**: contact e-mail puneet.tomar@unipg.it; footer "established tasks"; the Guide says that a question's
  variable name is stored as `item_id`; the About page states that image stimuli are shown once decoded and that times
  come from the computer's clock, with no trigger output; the README notes that the public site needs a connection
  while media load.
- **Documentation**: the spellings of the 2025 emotional-word images (GOODLUCK, HUGGS) and the two duplicate pairs of
  shape images are documented; they are kept unchanged as the stimuli of the SYNAPSE study.
- No change to trial generation or the protocol format; one new trial column (`audio_played`).

## 2.2.1 — 2026-10-29

- **Accuracy of the descriptions**: the About page, home page and dataset citation card now state that the SYNAPSE data
  were collected with version 1 of the platform and that the built-in protocol re-implements its tasks, stimuli, timings
  and questionnaires; the timing note states how onset is time-stamped and that timing has not been measured with external
  hardware.
- **Documentation and citation**: user documentation, screenshots, citation cards (APA, BibTeX, RIS) and the software DOI
  (added after 2.2.0); `Licence.txt` added next to `LICENSE` for software journals that require it.
- **Logo**: the SYNAPSE study mark (a brain within the four indoor-environment domains: light, sound, heat, air) next
  to the wordmark in the navigation bar and footer, and as the browser-tab icon (`media/logos/synapse_icon.svg`).
- No change to tasks, generators, runner, storage or export.

## 2.2.0 — 2026-10-29

- **Navigation during sessions**: step counter and title, segmented progress bar, and controls by mode —
  demo / test run / preview: ◂ Back, Skip ▸, ☰ Steps (jump to any step; also by clicking the progress bar), Exit;
  real sessions: a discreet ⋯ researcher menu (skip, back, jump, leave), each with a confirmation.
  Shortcuts: Alt+→ next step, Alt+← previous step, Alt+M menu, Esc twice to leave a demo.
- **Site navigation**: one navigation bar on every page (Home, Demo, Designer, Data, Guide) with the current page
  highlighted, light/dark switch and a *Start session* button; menu button on small screens.
- **Home page**: new introduction with a live preview of a running session, clearer wording, partner strip.
- **Partner and funder logos**: trimmed, each centred in an identical frame with optically balanced height, and shown in a
  light or dark version that follows the theme (official white UniPG version; white DTU; white text for the MSCA and EU emblems).
- **Credits section** on the home and About pages: author card (affiliations, ORCID, e-mail), citation in text and BibTeX
  with copy button, and references to the SYNAPSE dataset (Zenodo DOI) and protocol (protocols.io, doi:10.17504/protocols.io.m7vznm25rvx1/v1); also in the footer,
  README and CITATION.cff.
- **Footer**: platform, resources, research and contact columns, EU funding statement, licence and citation.
- **Project name**: SYNAPSE = *SYnergistic Neurophysiological Assessment of Perception in Sensory Environments* (defined in 2026; the 2025 welcome page showed
  "Steady-state Neurological Reaction and Perception"). Shown on the home, About and welcome pages and in the footer.
- **Logo**: the word SYNAPSE as a gradient wordmark, with the tagline “experiment platform” underneath spanning its width
  (browser-tab icon: `media/logos/synapse_icon.svg`).
- **Public README** with wordmark, badges and screenshots; technical documentation moved to `docs/documentation.md`.
- **Headline** "Design, run and share cognitive experiments, privately and locally"; author card in the footer (with Telegram); citation frames of equal height that scroll inside.
- **Fixes**: a Skip/Back pressed while a step was still loading (e.g. a questionnaire file) could be lost; the abort
  signal is now created first and every step ends reliably.

## 2.1.0 — 2026-10-29

Focus: setting up new experiments.

- **Designer** (was "Experiment settings"): templates (Blank, Quick cognitive battery, Single task, Before/after, SYNAPSE);
  overview with estimated duration; step library with descriptions; drag-and-drop ordering; ▶ Preview of a single step
  and ▶ Test run of the whole session (nothing is kept); common options first, the rest under "More options";
  floating save bar with unsaved-changes status; automatic draft, so a closed tab loses nothing.
- **New task options**: practice trials (stored with `phase = practice`), ✓/✗ feedback (practice only or all trials),
  own instruction text (any language; `{n}` = n-back level), random-order groups for counterbalancing the step order
  (order stored in `session.json` → `step_order`).
- **Questionnaires**: rating-scale items (1–k with end labels), sections, reordering, duplicate, export/import.
- **Start page**: protocol summary with steps and duration, next participant ID, automatic next session ID, duplicate
  warning, sound check, checklist.
- **Data page**: per-task summary (trials, % correct, median RT), *Download all* as combined analysis-ready CSV tables,
  demo sessions hidden by default.
- **Guide** page (own experiment in six steps), **About** page with author details (affiliations, ORCID, contact),
  author and citation on the home page.

## 2.0.0 — 2026-10-29

Re-implementation as a reusable single-page web application.

- **New**: experiment settings page (steps, order, trial numbers, timings, questionnaires, soundscapes, session fields),
  protocol files for sharing, demo mode, data page with CSV/JSON/ZIP export, resume after interruption, keyboard
  responses, built-in questionnaires instead of embedded Google Forms, Google Form converter, unit and browser tests.
- **Home page** with live task previews, one-minute try-outs with a score summary, an interactive timeline of the
  SYNAPSE session, partners and funding; light/dark switch.
- **Looks as in 1.0**: welcome page with the institution and funder logos, page backgrounds per step (two replaced,
  see README), circular countdown timer.
- **Soundscapes**: spectrum-matched noise substitutes (the original recordings cannot be redistributed); researchers can
  upload their own audio files.
- **Data** are kept in the browser and exported locally; nothing is sent to Google Forms or any other server.
- **Same as 1.0**: stimuli, instructions, trial-generation rules (n-back target placement, all-incongruent colour-word
  Stroop, emoji congruency rule, balanced flanker conditions), fixation and inter-trial durations, time limits with a
  Continue button.
- **Differences from 1.0** (relevant when comparing with the SYNAPSE data):
  - shuffling uses an unbiased Fisher–Yates shuffle with a recorded seed (1.0 sorted with a random comparator);
  - response times are measured from the painted stimulus frame (1.0: from the DOM update);
  - the counting task rejects non-numeric input instead of recording "NA";
  - the soundscapes can be played by the app (in SYNAPSE they came from a separate device);
  - two page backgrounds were replaced (unclear origin) and the welcome text asks participants to wait for the researcher.

## 1.0 — June 2025

HTML pages used for data collection in the SYNAPSE study; responses sent to Google Forms. Last archived commit
`db1b0ba` (2025-06-24).
