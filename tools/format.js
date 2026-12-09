// Number words for FermiFables: powers of ten for the choices, rough values for the explanations.
'use strict';

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (k) => String(k).split('').map((c) => SUP[c]).join('');
const BIG = ['million', 'billion', 'trillion'];

// The power of ten nearest x on a log scale: 10^k covers 10^(k-0.5) up to 10^(k+0.5).
const bucket = (x) => Math.round(Math.log10(x));

// "100", "10,000", "10 million", "10¹⁸", "0.01".
function power(k) {
  if (k <= -4) return `10${sup(k)}`;
  if (k < 0) return `0.${'0'.repeat(-k - 1)}1`;
  if (k < 6) return (10 ** k).toLocaleString('en-US');
  if (k < 15) return `${['1', '10', '100'][k % 3]} ${BIG[Math.floor(k / 3) - 2]}`;
  return `10${sup(k)}`;
}

// A choice: "About 100,000 heartbeats", "About 1 second", "About $10 million".
function choice(k, unit) {
  if (unit.money) return `About $${power(k)}`;
  return `About ${power(k)} ${k === 0 ? unit.one : unit.many}`;
}

// Two significant figures, in words for large values: 86,000; 4.1 million; 6.0 × 10²³; 0.013.
function rough(x) {
  if (x >= 1e15) {
    const e = Math.floor(Math.log10(x));
    let m = Number((x / 10 ** e).toPrecision(2));
    let ex = e;
    if (m >= 10) { m /= 10; ex += 1; }
    return `${m.toFixed(1)} × 10${sup(ex)}`;
  }
  if (x >= 1e6) {
    const g = Math.min(2, Math.floor(Math.log10(x) / 3) - 2);
    const v = Number((x / 10 ** (3 * g + 6)).toPrecision(2));
    if (v >= 1000 && g < 2) return rough(1000 * 10 ** (3 * g + 6));
    return `${v.toLocaleString('en-US')} ${BIG[g]}`;
  }
  if (x >= 1) return Number(x.toPrecision(2)).toLocaleString('en-US');
  return String(Number(x.toPrecision(2)));
}

// Exact givens with commas: 1,440; 0.7.
const num = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 3 });
const money = (x) => `$${x.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 })}`;

// "60 to 100", or one value when the ends agree.
const span = (lo, hi, f = rough) => (Math.abs(hi - lo) <= 1e-9 * Math.abs(hi) || f(lo) === f(hi) ? f(lo) : `${f(lo)} to ${f(hi)}`);

module.exports = { bucket, power, choice, rough, num, money, span, sup };
