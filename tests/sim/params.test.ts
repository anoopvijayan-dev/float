import { describe, expect, it } from 'vitest';
import { PARAMS, PARAMS_VERSION } from '../../src/params/params.ts';

describe('versioned params', () => {
  it('carries its version', () => {
    expect(PARAMS_VERSION).toBe(15);
    expect(PARAMS.version).toBe(PARAMS_VERSION);
  });

  it('holds the clock and money defaults the requirements name', () => {
    expect(PARAMS.clock).toEqual({ openMinute: 540, cutoffMinute: 1020, realMsPerBusinessDay: 120_000, compressionDaysPerGameDay: 10 });
    expect(PARAMS.money).toEqual({ currency: 'GBP', startingCashPence: 500_000 });
    expect(Number.isSafeInteger(PARAMS.money.startingCashPence)).toBe(true);
  });

  it('cannot be changed at run time', () => {
    expect(Object.isFrozen(PARAMS)).toBe(true);
    expect(Object.isFrozen(PARAMS.clock)).toBe(true);
    expect(Object.isFrozen(PARAMS.money)).toBe(true);
    expect(() => {
      (PARAMS.clock as { openMinute: number }).openMinute = 0;
    }).toThrow(TypeError);
  });
});
