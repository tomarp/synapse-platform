// Property check of the SYNAPSE trial generators over many seeds (reported in the software paper).
// Imports the platform's own modules, so it checks exactly the code that runs in the browser.
// Usage:  deno run --allow-read --allow-write --allow-env paper/generator_properties.js
// Output: paper/output/generator_properties.json (or the folder in SYNAPSE_PAPER_OUT).
import { flankerTrials, nbackTrials, stroopEmojiTrials, stroopWordTrials } from '../app/generators.js';
import { makeRng } from '../app/util.js';

const SEEDS = 10000;
const out = { seeds: SEEDS, nback: {}, stroop_word: {}, stroop_emoji: {}, flanker: {}, reproducibility: {} };

// n-back, SYNAPSE parameters: 60 trials per level, target ratio 0.3, letters
for (const n of [1, 2, 3]) {
  const targets = [];
  let nontargetRepeats = 0, targetMismatches = 0, earlyTargets = 0;
  for (let seed = 0; seed < SEEDS; seed++) {
    const t = nbackTrials(n, 60, 0.3, 'letter', makeRng(seed));
    targets.push(t.filter((x) => x.is_target).length);
    t.forEach((x, i) => {
      if (i < n && x.is_target) earlyTargets++;
      if (i >= n && !x.is_target && x.stimulus === t[i - n].stimulus) nontargetRepeats++;
      if (x.is_target && x.stimulus !== t[i - n].stimulus) targetMismatches++;
    });
  }
  out.nback[n] = { targets, nontarget_repeats: nontargetRepeats, target_mismatches: targetMismatches, early_targets: earlyTargets };
}

// word Stroop, SYNAPSE parameters: 60 trials, congruent ratio 0
{
  let congruent = 0;
  for (let seed = 0; seed < SEEDS; seed++) congruent += stroopWordTrials(60, 0, makeRng(seed)).filter((x) => x.word === x.ink).length;
  out.stroop_word = { trials: 60 * SEEDS, congruent };
}

// emoji Stroop: always incongruent word/ink
{
  let congruent = 0, matchesInk = 0, total = 0;
  for (let seed = 0; seed < SEEDS; seed++) {
    for (const x of stroopEmojiTrials(60, makeRng(seed))) {
      total++;
      if (x.word === x.ink) congruent++;
      if (x.emoji_congruent_with_ink) matchesInk++;
    }
  }
  out.stroop_emoji = { trials: total, congruent, emoji_matches_ink_fraction: matchesInk / total };
}

// flanker, SYNAPSE parameters: 60 trials, both variants
for (const variant of ['arrow', 'digit']) {
  let unbalanced = 0, wrongResponse = 0;
  for (let seed = 0; seed < SEEDS; seed++) {
    const t = flankerTrials(60, variant, makeRng(seed));
    const counts = {};
    t.forEach((x) => { counts[x.condition] = (counts[x.condition] || 0) + 1; });
    if (Object.values(counts).some((c) => c !== 20) || Object.keys(counts).length !== 3) unbalanced++;
    for (const x of t) {
      const expected = variant === 'arrow' ? (x.target === '→' || x.target === '>' ? 'Right' : 'Left')
        : (Number(x.target) % 2 === 0 ? 'Even' : 'Odd');
      if (x.correct_response && x.correct_response !== expected) wrongResponse++;
    }
  }
  out.flanker[variant] = { unbalanced_lists: unbalanced, wrong_correct_response: wrongResponse };
}

// reproducibility: identical lists for the same seed, different lists for different seeds
{
  let identical = 0, distinct = 0;
  for (let seed = 0; seed < 1000; seed++) {
    const a = JSON.stringify(nbackTrials(2, 60, 0.3, 'letter', makeRng(seed)));
    const b = JSON.stringify(nbackTrials(2, 60, 0.3, 'letter', makeRng(seed)));
    const c = JSON.stringify(nbackTrials(2, 60, 0.3, 'letter', makeRng(seed + 1)));
    if (a === b) identical++;
    if (a !== c) distinct++;
  }
  out.reproducibility = { pairs: 1000, identical_same_seed: identical, distinct_adjacent_seed: distinct };
}

const outDir = Deno.env.get('SYNAPSE_PAPER_OUT') ?? new URL('./output/', import.meta.url).pathname;
await Deno.mkdir(outDir, { recursive: true });
await Deno.writeTextFile(`${outDir.replace(/\/$/, '')}/generator_properties.json`,
  JSON.stringify(out));
console.log(JSON.stringify({ ...out, nback: Object.fromEntries(Object.entries(out.nback).map(([k, v]) => [k, { ...v, targets: `${Math.min(...v.targets)}-${Math.max(...v.targets)}` }])) }));
