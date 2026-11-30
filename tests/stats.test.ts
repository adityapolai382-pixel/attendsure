import { describe, expect, it } from 'vitest';
import { chiSquareCdf, heapingTest, identicalRunTest, lnGamma, lowVarianceTest } from '@/lib/stats';

function prng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function binomial(n: number, p: number, rand: () => number) {
  let k = 0;
  for (let i = 0; i < n; i++) if (rand() < p) k++;
  return k;
}

describe('distributions', () => {
  it('lnGamma matches factorials', () => {
    expect(Math.exp(lnGamma(5))).toBeCloseTo(24, 8);
    expect(Math.exp(lnGamma(0.5))).toBeCloseTo(Math.sqrt(Math.PI), 10);
  });
  it('chi-square CDF matches published critical values', () => {
    expect(chiSquareCdf(3.841, 1)).toBeCloseTo(0.95, 3);
    expect(chiSquareCdf(21.666, 9)).toBeCloseTo(0.99, 3);
    expect(chiSquareCdf(16.919, 9)).toBeCloseTo(0.95, 3);
    expect(chiSquareCdf(124.342, 100)).toBeCloseTo(0.95, 3);
  });
});

describe('tamper tests', () => {
  const rand = prng(7);
  const honest = Array.from({ length: 40 }, () => binomial(52, 0.86, rand));

  it('does not flag honest binomial counts', () => {
    expect(heapingTest(honest).flagged).toBe(false);
    expect(lowVarianceTest(honest, 52).flagged).toBe(false);
    expect(identicalRunTest(honest).flagged).toBe(false);
  });

  it('flags counts heaped on 0 and 5', () => {
    const heaped = Array.from({ length: 30 }, (_, i) => [40, 45, 50][i % 3] + (i % 7 === 0 ? 2 : 0));
    const r = heapingTest(heaped);
    expect(r.flagged).toBe(true);
    expect(r.pValue).toBeLessThan(0.001);
  });

  it('flags a register that barely moves', () => {
    const flat = Array.from({ length: 20 }, (_, i) => (i % 9 === 0 ? 47 : 48));
    expect(lowVarianceTest(flat, 52).flagged).toBe(true);
    expect(identicalRunTest(flat).flagged).toBe(true);
  });
});
