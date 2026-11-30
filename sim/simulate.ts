/**
 * Spot-check simulator.
 *
 *   npm run sim
 *
 * Question: if a student gets a friend to check in for them, how likely are they to be caught
 * by the random roll call, and how does that depend on the sample rate and the class size?
 *
 * The analytic answer for a fixed per-class probability p is 1 − (1 − p)^n. The simulator checks
 * that against the *actual* sampling rule the server uses (sampleSize(): ~10%, at least 1,
 * at most 8 names), which is where the interesting effect hides: in a 120-seat hall the cap of 8
 * pulls the effective rate below 10%.
 *
 * Output: Markdown tables on stdout and docs/assets/catch-rate.svg for the README.
 * Deterministic (seeded PRNG), so the numbers in the docs are reproducible.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { sampleSize } from '../src/lib/protocol/sampling';

const TRIALS = 20_000;

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(2026);

/** One class: draw k of `present` without replacement; is seat 0 (the proxy) among them? */
function drawn(present: number, k: number): boolean {
  // Partial Fisher-Yates over seat numbers, same shape as drawSample() on the server.
  const seats = Array.from({ length: present }, (_, i) => i);
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(rand() * (present - i));
    [seats[i], seats[j]] = [seats[j], seats[i]];
    if (seats[i] === 0) return true;
  }
  return false;
}

function caughtProbability(present: number, k: number, proxies: number): number {
  let caught = 0;
  for (let t = 0; t < TRIALS; t++) {
    for (let s = 0; s < proxies; s++) {
      if (drawn(present, k)) {
        caught++;
        break;
      }
    }
  }
  return caught / TRIALS;
}

const pct = (x: number) => `${(x * 100).toFixed(0)}%`;

// ---- Table 1: fixed rates, class of 60 with 54 present
const PRESENT = 54;
const rates = [0.05, 0.1, 0.2];
const ns = [5, 10, 20];
const table1: string[] = ['| Checked per class | 5 proxies | 10 proxies | 20 proxies |', '|---|---|---|---|'];
const series: { p: number; k: number; sim: { n: number; v: number }[] }[] = [];
for (const p of rates) {
  const k = Math.max(1, Math.round(PRESENT * p));
  const cells = ns.map((n) => {
    const sim = caughtProbability(PRESENT, k, n);
    const exact = 1 - (1 - k / PRESENT) ** n;
    return `${pct(sim)} (exact ${pct(exact)})`;
  });
  table1.push(`| ${pct(p)} (${k} of ${PRESENT}) | ${cells.join(' | ')} |`);
  series.push({
    p: k / PRESENT,
    k,
    sim: [5, 10, 15, 20, 25, 30].map((n) => ({ n, v: caughtProbability(PRESENT, k, n) })),
  });
}

// ---- Table 2: the real sampling rule across class sizes
const table2: string[] = [
  '| Class size | Present (90%) | Names called | Effective rate | Caught within 10 proxies | Within 20 |',
  '|---|---|---|---|---|---|',
];
for (const size of [30, 60, 120]) {
  const present = Math.round(size * 0.9);
  const k = sampleSize(present);
  table2.push(
    `| ${size} | ${present} | ${k} | ${pct(k / present)} | ${pct(caughtProbability(present, k, 10))} | ${pct(caughtProbability(present, k, 20))} |`,
  );
}

// ---- Table 3: a whole term. The proxy skips half of 40 classes; a friend checks in each time.
const term = (present: number) => {
  const k = sampleSize(present);
  let caught = 0;
  let firstCatch = 0;
  for (let t = 0; t < TRIALS; t++) {
    for (let s = 1; s <= 40; s++) {
      if (rand() < 0.5 && drawn(present, k)) {
        caught++;
        firstCatch += s;
        break;
      }
    }
  }
  return { caught: caught / TRIALS, meanClass: firstCatch / Math.max(1, caught) };
};
const t60 = term(54);
const t120 = term(108);

console.log('\n## Catch rate by spot-check rate (class of 60, 54 present)\n');
console.log(table1.join('\n'));
console.log('\n## The real sampling rule (10%, min 1, max 8) by class size\n');
console.log(table2.join('\n'));
console.log('\n## One term: 40 classes, the proxy skips half of them\n');
console.log(`- Class of 60: caught during the term in ${pct(t60.caught)} of runs, on average by class ${t60.meanClass.toFixed(0)}.`);
console.log(`- Class of 120: caught in ${pct(t120.caught)} of runs, on average by class ${t120.meanClass.toFixed(0)}.`);
console.log(`- Single-signal baseline (static QR or roll-number entry, no roll call): caught in 0% of runs.\n`);

// ---- Chart
const W = 720;
const H = 380;
const M = { l: 56, r: 120, t: 44, b: 52 };
const X = (n: number) => M.l + (n / 30) * (W - M.l - M.r);
const Y = (v: number) => M.t + (1 - v) * (H - M.t - M.b);
const COLORS = ['#2a78d6', '#eb6834', '#1baf7a']; // validated categorical slots 1-3 (all-pairs safe)
const curve = (p: number) =>
  Array.from({ length: 31 }, (_, n) => `${n ? 'L' : 'M'}${X(n).toFixed(1)},${Y(1 - (1 - p) ** n).toFixed(1)}`).join(' ');

const grid = [0, 0.25, 0.5, 0.75, 1]
  .map(
    (v) =>
      `<line x1="${M.l}" x2="${W - M.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e4e4df" stroke-width="1"/>` +
      `<text x="${M.l - 10}" y="${Y(v) + 4}" text-anchor="end" font-size="12" fill="#52514e">${v * 100}%</text>`,
  )
  .join('');
const xTicks = [0, 5, 10, 15, 20, 25, 30]
  .map((n) => `<text x="${X(n)}" y="${H - M.b + 20}" text-anchor="middle" font-size="12" fill="#52514e">${n}</text>`)
  .join('');
const lines = series
  .map((s, i) => {
    const end = 1 - (1 - s.p) ** 30;
    const dots = s.sim
      .map((d) => `<circle cx="${X(d.n).toFixed(1)}" cy="${Y(d.v).toFixed(1)}" r="4" fill="${COLORS[i]}" stroke="#fcfcfb" stroke-width="2"/>`)
      .join('');
    return (
      `<path d="${curve(s.p)}" fill="none" stroke="${COLORS[i]}" stroke-width="2" stroke-linejoin="round"/>${dots}` +
      `<text x="${X(30) + 10}" y="${Y(end) + 4 + (i === 2 ? -6 : i === 1 ? 6 : 0)}" font-size="12" fill="#0b0b0b">${pct(rates[i])} checked</text>`
    );
  })
  .join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d" font-family="system-ui, -apple-system, Segoe UI, sans-serif">
<title id="t">Chance a proxy is caught at least once, by number of proxied classes</title>
<desc id="d">Lines show the exact probability 1 − (1 − p)^n for 5%, 10% and 20% of the class checked; dots show ${TRIALS.toLocaleString('en')}-run simulations. At 10%, 20 proxied classes are caught ${pct(1 - (1 - series[1].p) ** 20)} of the time.</desc>
<rect width="${W}" height="${H}" rx="12" fill="#fcfcfb"/>
${grid}${xTicks}
<line x1="${M.l}" x2="${W - M.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="#a8a7a2" stroke-width="1"/>
${lines}
<text x="${(M.l + W - M.r) / 2}" y="${H - 12}" text-anchor="middle" font-size="12" fill="#52514e">Classes a friend checked in for you</text>
<g transform="translate(${M.l + 8}, ${M.t - 22})" font-size="12" fill="#52514e">
  <line x1="0" x2="18" y1="0" y2="0" stroke="#52514e" stroke-width="2"/><text x="24" y="4">exact</text>
  <circle cx="74" cy="0" r="4" fill="#52514e"/><text x="84" y="4">simulated</text>
</g>
</svg>
`;
const out = path.join(process.cwd(), 'docs', 'assets');
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, 'catch-rate.svg'), svg);
console.log(`Wrote ${path.relative(process.cwd(), path.join(out, 'catch-rate.svg'))}`);
