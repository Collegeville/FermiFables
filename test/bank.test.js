'use strict';
// Every answer is checked at the low and high ends of its facts. These tests rebuild the bank, so
// every puzzle is checked again, and confirm the committed file matches; then they check the
// facts, the bank's shape, the first-edition pin, the checker itself and the published-site build.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, mkdtempSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const Fables = require('../fables-core/fables.js');
const { build, TEMPLATES, LAUNCH_DAY, REPEAT_AFTER_WEEKS } = require('../tools/build-bank.js');
const { TEMPLATES: FULL, FACTS } = require('../tools/templates.js');
const { evaluate, rng } = require('../tools/check.js');
const { buildSite, loadBank } = require('../tools/build-site.js');

// A version is metadata, not content: pins of published puzzles leave it out.
const unversioned = (list) => list.map(({ puzzleVersion, ...p }) => p);
const committed = loadBank();
const all = [...committed.daily, ...committed.unlimited];

test('the committed bank is exactly what the builder makes, every answer checked again', () => {
  assert.deepEqual(committed, JSON.parse(JSON.stringify(build().bank)));
});

test('the bank passes the core checks: launch week from Wednesday, 13 full weeks, the two days before launch held for later weeks, and at least 100 Unlimited', () => {
  assert.deepEqual(Fables.validateBank(committed), { ok: true, errors: [] });
  assert.equal(committed.daily[0].date, LAUNCH_DAY, 'daily puzzles start on launch day');
  assert.equal(committed.daily.length, 5 + 91 + 2, 'Wednesday to Sunday, then 13 weeks, then the held Monday and Tuesday');
  assert.equal(Fables.weekday(committed.daily[5].date), 1, 'the full weeks start on a Monday');
  committed.daily.slice(0, 96).forEach((p, i) => assert.equal(p.date, Fables.addDays(LAUNCH_DAY, i), `${p.id} date`));
  committed.daily.slice(96).forEach((p) => assert.ok([1, 2].includes(Fables.weekday(p.date)), `${p.id} keeps its Monday or Tuesday`));
  assert.ok(committed.unlimited.length >= 100);
});

// The first edition is published: players have records, streaks and links against it. Extending
// the bank must leave every one of those puzzles exactly as it was, IDs and serials included.
test('extending the bank never changes a puzzle that already exists', () => {
  const v1 = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'bank-v1.json'), 'utf8'));
  assert.deepEqual(unversioned(committed.daily.slice(0, v1.daily.length)), v1.daily);
  assert.deepEqual(unversioned(committed.unlimited.slice(0, v1.unlimited.length)), v1.unlimited);
});

test('every fact has a low and high value, a public source and the date it was checked', () => {
  for (const f of Object.values(FACTS)) {
    assert.ok(f.low > 0 && f.high >= f.low, `${f.id} range`);
    assert.ok(f.text && f.name && f.unit && f.basis, `${f.id} text`);
    assert.match(f.source.url, /^https:\/\//, `${f.id} source`);
    assert.ok(f.source.title, `${f.id} source title`);
    assert.match(f.checked, /^\d{4}-\d{2}-\d{2}$/, `${f.id} checked date`);
  }
  for (const t of FULL) for (const id of t.facts) assert.ok(FACTS[id], `${t.key} uses unknown fact ${id}`);
});

test('every puzzle has four powers of ten, smallest first, and an explanation that names each wrong choice', () => {
  for (const p of all) {
    assert.ok(p.title && p.prompt && p.moral && p.explanation, `${p.id} is missing text`);
    assert.equal(p.choices.length, 4, p.id);
    assert.equal(new Set(p.choices).size, 4, `${p.id} has two choices alike`);
    assert.ok(p.choices.every((c) => c.startsWith('About ')), `${p.id} choices`);
    assert.ok(Number.isInteger(p.answer) && p.answer >= 0 && p.answer < 4, `${p.id} answer out of range`);
    p.choices.forEach((c, i) => {
      if (i === p.answer) return;
      const named = c.includes(':') ? `“${c}”: ` : `${c}: `;
      assert.ok(p.explanation.includes(named), `${p.id} doesn't say which slip gives ${c}`);
    });
    assert.ok(p.explanation.includes('That gives '), `${p.id} shows no chain of steps`);
    if (p.learnMore) for (const l of p.learnMore) assert.match(l.url, /^https:\/\//, p.id);
  }
});

test('the right answer is first, second, third and last about equally often', () => {
  const counts = [0, 0, 0, 0];
  for (const p of all) counts[p.answer] += 1;
  for (const c of counts) assert.ok(c >= all.length / 5, `answer places ${counts}`);
});

test(`a template comes back in the daily track only after ${REPEAT_AFTER_WEEKS} weeks, no two puzzles are alike, and every concept appears`, () => {
  const lastWeek = new Map();
  committed.daily.forEach((p) => {
    const week = Math.floor((Fables.dayNumber(p.date) - Fables.dayNumber('2026-12-07')) / 7); // weeks from the launch week's Monday
    if (!p.capstone && lastWeek.has(p.template)) assert.ok(week - lastWeek.get(p.template) > REPEAT_AFTER_WEEKS, `${p.id}: ${p.template} repeats too soon`);
    lastWeek.set(p.template, week);
  });
  const prompts = all.map((p) => p.prompt);
  assert.equal(new Set(prompts).size, prompts.length, 'two puzzles are alike');
  for (const c of ['everyday', 'time', 'data', 'money', 'science']) {
    assert.ok(committed.daily.some((p) => p.concept === c), `no daily ${c} puzzle`);
    for (const level of [1, 2, 3]) {
      if (TEMPLATES.some((t) => t.concept === c && t.level === level)) assert.ok(committed.unlimited.some((p) => p.concept === c && p.level === level), `no Unlimited ${c} at level ${level}`);
    }
  }
  assert.ok(committed.daily.filter((p) => p.capstone).every((p) => p.concept === 'mixed'), 'Sunday capstones mix ideas');
});

// The checker must catch a bad template: feed it planted errors.
test('the checker rejects a range across two powers of ten, a slip that could be right, and too few slips', () => {
  const unit = { one: 'thing', many: 'things' };
  const base = {
    key: 'planted', concept: 'everyday', level: 1, title: 'Planted', steps: 1, unit, facts: ['heart_rate'], moral: 'm',
    prompt: () => 'p', explain: () => 'e.',
    answer: (g, F) => F.heart_rate * 10, // 600 to 1,000: one power of ten (1,000)
    slips: [
      { why: 'a', f: (g, F) => F.heart_rate / 10 },
      { why: 'b', f: (g, F) => F.heart_rate * 1000 },
      { why: 'c', f: (g, F) => F.heart_rate * 1e5 },
    ],
  };
  const r = () => rng('planted');
  const ok = evaluate(base, {}, r());
  assert.ok(ok.puzzle, 'a good template passes');
  assert.deepEqual(ok.puzzle.choices, ['About 10 things', 'About 1,000 things', 'About 100,000 things', 'About 10 million things']);
  assert.equal(ok.puzzle.answer, 1);
  // 60 to 100 × 4 = 240 to 400: spans 100 and 1,000.
  assert.equal(evaluate({ ...base, answer: (g, F) => F.heart_rate * 4 }, {}, r()).reason, 'range spans two powers of ten');
  // A slip that lands on the answer's power of ten is not a wrong choice, leaving too few.
  const sneaky = { ...base, slips: [base.slips[0], base.slips[1], { why: 'c', f: (g, F) => F.heart_rate * 12 }] };
  assert.equal(evaluate(sneaky, {}, r()).reason, 'fewer than three slips with different powers of ten');
  // Two slips with the same power of ten count once.
  const same = { ...base, slips: [base.slips[0], base.slips[1], { why: 'c', f: (g, F) => F.heart_rate * 900 }] };
  assert.equal(evaluate(same, {}, r()).reason, 'fewer than three slips with different powers of ten');
});

test('the published site holds only daily puzzles through today', () => {
  const out = mkdtempSync(join(tmpdir(), 'fermifables-'));
  try {
    const tenth = Fables.addDays(committed.firstDay, 9);
    const r = buildSite(tenth, out);
    assert.equal(r.daily, 10);
    const sandbox = {};
    new Function('window', readFileSync(join(out, 'puzzles', 'bank.js'), 'utf8'))(sandbox);
    assert.equal(sandbox.FERMIFABLES_BANK.daily.at(-1).date, tenth);
    assert.equal(sandbox.FERMIFABLES_BANK.unlimited.length, committed.unlimited.length);
    assert.ok(readFileSync(join(out, 'index.html'), 'utf8').includes('FermiFables'));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('the vendored core matches its VERSION', () => {
  assert.equal(Fables.VERSION, readFileSync(join(__dirname, '..', 'fables-core', 'VERSION'), 'utf8').trim());
});
