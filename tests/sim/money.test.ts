import { describe, expect, it } from 'vitest';
import { applyBps, assertPence, BPS_PER_WHOLE, isPence, mulDivHalfUp, sumPence } from '../../src/sim/money.ts';

describe('whole pence and half-up rounding (R18)', () => {
  it('knows whole pence from anything else', () => {
    expect(isPence(0)).toBe(true);
    expect(isPence(-125)).toBe(true);
    expect(isPence(Number.MAX_SAFE_INTEGER)).toBe(true);
    expect(isPence(Number.MAX_SAFE_INTEGER + 1)).toBe(false);
    expect(isPence(0.5)).toBe(false);
    expect(isPence(Number.NaN)).toBe(false);
    expect(isPence(Number.POSITIVE_INFINITY)).toBe(false);
    expect(isPence('5')).toBe(false);
    expect(assertPence(12)).toBe(12);
    expect(() => assertPence(1.25, 'fee')).toThrow('fee must be a whole number of pence (got 1.25)');
  });

  it('rounds a half up, and anything under a half down', () => {
    expect(BPS_PER_WHOLE).toBe(10_000);
    expect(applyBps(2500, 2)).toBe(1); // 0.5p
    expect(applyBps(2499, 2)).toBe(0); // 0.4998p
    expect(applyBps(7500, 2)).toBe(2); // 1.5p
    expect(applyBps(7499, 2)).toBe(1); // 1.4998p
    expect(applyBps(7501, 2)).toBe(2); // 1.5002p
    expect(applyBps(10_000, 175)).toBe(175);
    expect(applyBps(12_345, 175)).toBe(216); // 216.0375p
    expect(applyBps(12_372, 175)).toBe(217); // 216.51p
    expect(applyBps(0, 175)).toBe(0);
    expect(applyBps(12_345, 0)).toBe(0);
  });

  it('rounds a negative half away from zero, mirroring the positive amount', () => {
    expect(applyBps(-2500, 2)).toBe(-1);
    expect(applyBps(-2499, 2)).toBe(0);
    expect(applyBps(-7500, 2)).toBe(-2);
    expect(applyBps(-7499, 2)).toBe(-1);
    expect(applyBps(7500, -2)).toBe(-2);
    expect(mulDivHalfUp(-1, 1, 2)).toBe(-1);
    expect(mulDivHalfUp(-1, 1, 3)).toBe(0);
    expect(Object.is(mulDivHalfUp(-1, 1, 3), 0)).toBe(true); // never -0
  });

  it('works exactly where a floating-point product would lose pence', () => {
    // 900,719,925,474,099p × 1% = 9,007,199,254,740.99p, rounded to ...741.
    expect(applyBps(900_719_925_474_099, 100)).toBe(9_007_199_254_741);
    expect(mulDivHalfUp(Number.MAX_SAFE_INTEGER, 3, 3)).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('divides by any positive denominator', () => {
    expect(mulDivHalfUp(1, 1, 3)).toBe(0);
    expect(mulDivHalfUp(2, 1, 3)).toBe(1);
    expect(mulDivHalfUp(1, 1, 2)).toBe(1);
    expect(mulDivHalfUp(10, 7, 4)).toBe(18); // 17.5
    expect(mulDivHalfUp(10, 1, 1)).toBe(10);
  });

  it('refuses anything that is not whole', () => {
    expect(() => mulDivHalfUp(1.5, 1, 1)).toThrow(RangeError);
    expect(() => mulDivHalfUp(1, 1.5, 1)).toThrow(RangeError);
    expect(() => mulDivHalfUp(1, 1, 0)).toThrow(RangeError);
    expect(() => mulDivHalfUp(1, 1, -2)).toThrow(RangeError);
    expect(() => mulDivHalfUp(1, 1, 1.5)).toThrow(RangeError);
    expect(() => mulDivHalfUp(Number.MAX_SAFE_INTEGER, 2, 1)).toThrow(RangeError);
    expect(() => applyBps(100, 1.5)).toThrow(RangeError);
    expect(() => applyBps(100.5, 1)).toThrow(RangeError);
  });

  it('sums pence exactly and refuses fractions or overflow', () => {
    expect(sumPence([])).toBe(0);
    expect(sumPence([1, 2, 3])).toBe(6);
    expect(sumPence([500, -125])).toBe(375);
    expect(() => sumPence([1, 0.5])).toThrow(RangeError);
    expect(() => sumPence([Number.MAX_SAFE_INTEGER, 1])).toThrow(RangeError);
  });
});
