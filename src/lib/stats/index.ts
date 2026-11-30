/**
 * Statistical tamper tests for reported daily counts.
 *
 * Numbers typed in by a person who isn't counting leave fingerprints. These tests look for
 * them in a run of daily counts for one class. They are screening tools: a flag means
 * "send an inspector", never "this school cheated".
 *
 * Why not Benford's law? It needs values spanning several orders of magnitude. Class counts
 * sit in a narrow band (say 30-60), so their first digits are fixed by class size, and Benford
 * would flag honest schools. Terminal-digit heaping and variance tests fit bounded counts.
 */

// ---------- distributions ----------

/** ln Γ(x), Lanczos approximation (g = 7, n = 9). Accurate to ~1e-15 for x > 0. */
export function lnGamma(x: number): number {
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);
  x -= 1;
  let a = c[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

/** Regularized lower incomplete gamma P(a, x). Series for x < a+1, continued fraction otherwise. */
export function gammaP(a: number, x: number): number {
  if (x <= 0) return 0;
  if (x < a + 1) {
    let sum = 1 / a;
    let term = sum;
    for (let n = 1; n < 500; n++) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
  }
  // Lentz's method for the continued fraction of Q(a, x)
  let b = x + 1 - a;
  let c = 1 / 1e-300;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 500; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c;
    if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-15) break;
  }
  return 1 - Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h;
}

/** CDF of the chi-square distribution with k degrees of freedom. */
export function chiSquareCdf(x: number, k: number): number {
  return gammaP(k / 2, x / 2);
}

// ---------- descriptive ----------

export function mean(xs: number[]): number {
  return xs.reduce((s, x) => s + x, 0) / xs.length;
}

export function sampleVariance(xs: number[]): number {
  const m = mean(xs);
  return xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1);
}

// ---------- tests ----------

export interface TestResult {
  test: 'heaping' | 'low_variance' | 'identical_run' | 'perfect_reconciliation';
  flagged: boolean;
  severity: 'low' | 'medium' | 'high';
  statistic: number;
  pValue: number | null;
  summary: string;
}

/**
 * Terminal-digit heaping. Under honest counting the last digit of a count is close to
 * uniform over 0-9. Invented numbers pile up on 0 and 5. Pearson χ² with 9 d.f.
 */
export function heapingTest(counts: number[], alpha = 0.01): TestResult {
  const observed = new Array(10).fill(0);
  for (const c of counts) observed[Math.abs(Math.round(c)) % 10]++;
  const expected = counts.length / 10;
  const chi2 = observed.reduce((s, o) => s + (o - expected) ** 2 / expected, 0);
  const p = 1 - chiSquareCdf(chi2, 9);
  const roundShare = (observed[0] + observed[5]) / counts.length;
  const flagged = counts.length >= 20 && p < alpha && roundShare > 0.3;
  return {
    test: 'heaping',
    flagged,
    severity: flagged ? (p < 1e-4 ? 'high' : 'medium') : 'low',
    statistic: chi2,
    pValue: p,
    summary: `${Math.round(roundShare * 100)}% of ${counts.length} daily counts end in 0 or 5 (about 20% expected)`,
  };
}

/**
 * "Too perfect" stability. If each of n enrolled children attends independently with
 * probability p, the daily count has variance n·p·(1−p). Real classes vary *more* than that
 * (illness spreads, rain keeps whole villages home), so binomial variance is a conservative
 * floor. We test whether the observed variance is implausibly far below it:
 *   (k−1)·s² / σ² ~ χ²(k−1), lower tail.
 */
export function lowVarianceTest(counts: number[], enrolled: number, alpha = 0.01): TestResult {
  const k = counts.length;
  const m = mean(counts);
  const p = Math.min(Math.max(m / enrolled, 0.01), 0.99);
  const sigma2 = enrolled * p * (1 - p);
  const s2 = k > 1 ? sampleVariance(counts) : 0;
  const stat = ((k - 1) * s2) / sigma2;
  const pLow = chiSquareCdf(stat, k - 1);
  const flagged = k >= 10 && pLow < alpha;
  return {
    test: 'low_variance',
    flagged,
    severity: flagged ? (pLow < 1e-4 ? 'high' : 'medium') : 'low',
    statistic: stat,
    pValue: pLow,
    summary: `Day-to-day variance ${s2.toFixed(2)} vs at least ${sigma2.toFixed(1)} expected for ${enrolled} enrolled`,
  };
}

/** Longest run of identical consecutive counts. Five school days in a row with the same number is rare. */
export function identicalRunTest(counts: number[], threshold = 5): TestResult {
  let best = counts.length ? 1 : 0;
  let run = 1;
  for (let i = 1; i < counts.length; i++) {
    run = counts[i] === counts[i - 1] ? run + 1 : 1;
    best = Math.max(best, run);
  }
  const flagged = best >= threshold;
  return {
    test: 'identical_run',
    flagged,
    severity: flagged ? (best >= threshold * 2 ? 'high' : 'medium') : 'low',
    statistic: best,
    pValue: null,
    summary: `Longest run of the same count: ${best} days`,
  };
}

/**
 * Headcount vs marked count. Small honest disagreements are normal (a child stepped out).
 * A register that *always* matches the headcount exactly may mean one number was copied
 * into the other. Low severity: worth a look, nothing more.
 */
export function perfectReconciliationTest(reported: number[], headcounts: number[]): TestResult {
  const pairs = reported.map((r, i) => [r, headcounts[i]] as const).filter(([, h]) => Number.isFinite(h));
  const exact = pairs.filter(([r, h]) => r === h).length;
  const share = pairs.length ? exact / pairs.length : 0;
  const flagged = pairs.length >= 15 && share >= 0.95;
  return {
    test: 'perfect_reconciliation',
    flagged,
    severity: 'low',
    statistic: share,
    pValue: null,
    summary: `Headcount matched the register exactly on ${exact} of ${pairs.length} days`,
  };
}

export function runAllTests(counts: number[], enrolled: number, headcounts?: number[]): TestResult[] {
  const results = [heapingTest(counts), lowVarianceTest(counts, enrolled), identicalRunTest(counts)];
  if (headcounts) results.push(perfectReconciliationTest(counts, headcounts));
  return results;
}
