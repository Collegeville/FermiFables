// The FermiFables checker. Nothing in a puzzle is trusted until it passes here.
//
// For each draw from a template:
// 1. The answer is worked out at every combination of the low and high ends of the facts it
//    uses. The draw is kept only if that whole range sits inside one power of ten, with a margin,
//    so the right choice is right whatever the true value is within its stated range.
// 2. Each slip (a named mistake) is worked out over the same range. A slip that could land on the
//    right power of ten is not used. The wrong choices are three slips with different powers of
//    ten, so every wrong choice is wrong for a reason the explanation names.
// 3. No two puzzles in a run may be alike.
// A draw that fails is thrown away and drawn again with the next seed; the reasons are counted.

'use strict';
const { TEMPLATES, FACTS } = require('./templates.js');
const { bucket, choice, power, rough, span } = require('./format.js');

const ATTEMPTS = 400;
const MARGIN = 0.04; // in powers of ten: about 10%, so a value near a boundary is never relied on

// Seeded random numbers (mulberry32 over a string hash), as in FablesCore's example.
function rng(seedText) {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)), pick: (arr) => arr[Math.floor(next() * arr.length)] };
}

const factsOf = (t, g) => (t.factsOf ? t.factsOf(g) : t.facts);

// Every low/high combination of the facts used, as a full table of fact values.
function corners(ids) {
  const mid = Object.fromEntries(Object.values(FACTS).map((f) => [f.id, Math.sqrt(f.low * f.high)]));
  let out = [mid];
  for (const id of ids) out = out.flatMap((F) => [{ ...F, [id]: FACTS[id].low }, { ...F, [id]: FACTS[id].high }]);
  return { all: out, mid };
}

function range(f, g, all) {
  const v = all.map((F) => f(g, F));
  return [Math.min(...v), Math.max(...v)];
}

// When the value rounds up to a power of ten that looks too big (44 to 100, not 10), say why:
// on a power-of-ten scale the halfway point between 10 and 100 is about 32, not 55.
function halfway(lo, hi, k, unit) {
  const mid = Math.sqrt(lo * hi) / 10 ** (k - 1);
  if (mid >= 5.5 || mid < Math.sqrt(10)) return null;
  const $ = unit.money ? '$' : '';
  const a = `${$}${power(k - 1)}`;
  const b = `${$}${power(k)}`;
  const half = `${$}${rough(Math.sqrt(10) * 10 ** (k - 1))}`;
  return `On a power-of-ten scale the halfway point between ${a} and ${b} is about ${half}, so this rounds up.`;
}

// The sources of the facts used, shown by FablesCore as "Learn more:" links after the moral.
function learnMore(ids) {
  const links = [...new Map(ids.map((id) => [FACTS[id].source.url, { text: FACTS[id].source.title, url: FACTS[id].source.url }])).values()];
  return links.length ? { learnMore: links } : {};
}

// Checks one draw. Returns { puzzle } or { reason }.
function evaluate(t, g, r, used = [0, 0, 0, 0]) {
  const { all, mid } = corners(factsOf(t, g));
  const [lo, hi] = range(t.answer, g, all);
  if (!(lo > 0) || !Number.isFinite(hi)) return { reason: 'answer not a positive number' };
  const k = bucket(Math.sqrt(lo * hi));
  if (Math.log10(lo) < k - 0.5 + MARGIN || Math.log10(hi) > k + 0.5 - MARGIN) return { reason: 'range spans two powers of ten' };

  // Each slip's power of ten, from the middle of the facts; it must not reach the answer's.
  const byPower = new Map();
  for (const s of t.slips) {
    const c = s.f(g, mid);
    if (c == null) continue;
    const [slo, shi] = range(s.f, g, all);
    if (!(slo > 0)) continue;
    if (bucket(slo) <= k && bucket(shi) >= k) continue; // could be right after all
    const p = bucket(c);
    if (!byPower.has(p)) byPower.set(p, []);
    byPower.get(p).push(s);
  }
  const below = [...byPower.keys()].filter((p) => p < k).sort((a, b) => b - a);
  const above = [...byPower.keys()].filter((p) => p > k).sort((a, b) => a - b);
  if (below.length + above.length < 3) return { reason: 'fewer than three slips with different powers of ten' };

  // The right choice's place among the four (smallest to largest): of the places the slips
  // allow, the one used least so far in this run (ties at random), so across the bank the answer
  // is first, second, third and last about equally often.
  const places = [0, 1, 2, 3].filter((p) => p <= below.length && 3 - p <= above.length);
  const fewest = Math.min(...places.map((p) => used[p]));
  const least = places.filter((p) => used[p] === fewest);
  const place = least[r.int(0, least.length - 1)];
  // The nearest slips on each side, so the wrong choices sit close to the right one.
  const powers = [...below.slice(0, place), ...above.slice(0, 3 - place)];
  const wrong = powers.map((p) => ({ p, s: r.pick(byPower.get(p)) }));
  const options = [{ p: k, right: true }, ...wrong].sort((a, b) => a.p - b.p);
  const choices = options.map((o) => choice(o.p, t.unit));
  const answer = options.findIndex((o) => o.right);

  const unit = t.unit.money ? 'dollars' : t.unit.many;
  const total = t.unit.money ? span(lo, hi, (x) => `$${rough(x)}`) : `${span(lo, hi)} ${unit}`;
  const explanation = [
    t.explain(g),
    `That gives ${total}: ${choices[answer].replace(/^About/, 'about')}.`,
    halfway(lo, hi, k, t.unit),
    ...options.map((o, i) => (o.right ? null : `${choices[i]}: ${o.s.why}.`)),
  ].filter(Boolean).join(' ');
  return {
    puzzle: {
      template: t.key, concept: t.concept, level: t.level, title: t.title,
      prompt: t.prompt(g), choices, answer, explanation, moral: t.moral,
      ...learnMore(factsOf(t, g)),
      steps: t.steps, power: k,
    },
  };
}

function make(seed, slot, seen, rejected, used) {
  const t = TEMPLATES.find((x) => x.key === slot.template);
  if (!t) throw new Error(`No template ${slot.template}`);
  const no = (why) => { rejected[t.key] ??= {}; rejected[t.key][why] = (rejected[t.key][why] ?? 0) + 1; };
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const r = rng(`${seed}:${slot.label}:${attempt}`);
    const g = t.draw(r);
    const { puzzle, reason } = evaluate(t, g, r, used);
    if (!puzzle) { no(reason); continue; }
    const print = JSON.stringify([puzzle.prompt, puzzle.choices]);
    if (seen.has(print) || seen.has(puzzle.prompt)) { no('same as an earlier puzzle'); continue; }
    seen.add(print);
    seen.add(puzzle.prompt);
    used[puzzle.answer] += 1;
    return { ...puzzle, seed: `${slot.label}:${attempt}` };
  }
  throw new Error(`Template ${t.key} found no good draw for ${slot.label} in ${ATTEMPTS} tries: ${JSON.stringify(rejected[t.key])}`);
}

// Makes every slot in order: { puzzles, rejected }.
function check(seed, slots) {
  const seen = new Set();
  const rejected = {};
  const used = [0, 0, 0, 0];
  return { puzzles: slots.map((s) => make(seed, s, seen, rejected, used)), rejected };
}

module.exports = { check, evaluate, rng, corners, ATTEMPTS, MARGIN };
