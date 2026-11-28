import { describe, expect, it } from 'vitest';
import { chanceBps, createRng, isSeed, nextBelow, nextIntBetween, nextUint32, type RngState } from '../../src/sim/rng.ts';

function take(rng: RngState, n: number): number[] {
  const values: number[] = [];
  let current = rng;
  for (let i = 0; i < n; i++) {
    const draw = nextUint32(current);
    values.push(draw.value);
    current = draw.rng;
  }
  return values;
}

describe('seeded generator (R20)', () => {
  it('gives fixed values for fixed seeds, so the generator cannot change unnoticed', () => {
    expect(createRng(0).s).toEqual([825781611, 1291111337, 3430388840, 2688605167]);
    expect(take(createRng(0), 4)).toEqual([510530819, 491242852, 3627142465, 602859270]);
    expect(createRng(1).s).toEqual([481599709, 2115208075, 2067033370, 3120657323]);
    expect(take(createRng(1), 4)).toEqual([1422497811, 2365969376, 3353355597, 3708388990]);
    expect(take(createRng(4294967295), 4)).toEqual([3375916845, 1125674040, 588582490, 1607806104]);
  });

  it('is plain data that does not change when drawn from', () => {
    const rng = createRng(42);
    const before = JSON.stringify(rng);
    nextUint32(rng);
    expect(JSON.stringify(rng)).toBe(before);
    expect(JSON.parse(JSON.stringify(rng))).toEqual(rng);
    expect(take(JSON.parse(before), 5)).toEqual(take(rng, 5));
  });

  it('accepts exactly the 32-bit unsigned seeds', () => {
    expect(isSeed(0)).toBe(true);
    expect(isSeed(4294967295)).toBe(true);
    expect(isSeed(4294967296)).toBe(false);
    expect(isSeed(-1)).toBe(false);
    expect(isSeed(1.5)).toBe(false);
    expect(isSeed('1')).toBe(false);
    expect(() => createRng(-1)).toThrow(RangeError);
    expect(() => createRng(4294967296)).toThrow(RangeError);
    expect(() => createRng(Number.NaN)).toThrow(RangeError);
  });

  it('gives different sequences for neighbouring seeds', () => {
    expect(take(createRng(2), 3)).not.toEqual(take(createRng(3), 3));
  });

  it('nextBelow stays in range and is fixed for a seed', () => {
    let rng = createRng(7);
    const values: number[] = [];
    for (let i = 0; i < 6; i++) {
      const draw = nextBelow(rng, 6);
      values.push(draw.value);
      rng = draw.rng;
    }
    expect(values).toEqual([2, 0, 2, 3, 4, 1]);
    let r = createRng(9);
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const draw = nextBelow(r, 7);
      expect(draw.value).toBeGreaterThanOrEqual(0);
      expect(draw.value).toBeLessThan(7);
      seen.add(draw.value);
      r = draw.rng;
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(nextBelow(createRng(5), 1).value).toBe(0);
  });

  it('nextBelow redraws values past the last full block instead of biasing low numbers', () => {
    const n = 3 * 2 ** 30; // limit is 3 * 2^30, so raw values from 3 * 2^30 up are redrawn
    let checked = 0;
    for (let seed = 0; seed < 200; seed++) {
      const rng = createRng(seed);
      const first = nextUint32(rng);
      const draw = nextBelow(rng, n);
      if (first.value >= n) {
        let next = nextUint32(first.rng);
        while (next.value >= n) next = nextUint32(next.rng);
        expect(draw.value).toBe(next.value);
        expect(draw.rng).toEqual(next.rng);
        checked += 1;
      } else {
        expect(draw.value).toBe(first.value);
        expect(draw.rng).toEqual(first.rng);
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('nextBelow refuses a bad bound', () => {
    expect(() => nextBelow(createRng(1), 0)).toThrow(RangeError);
    expect(() => nextBelow(createRng(1), 2.5)).toThrow(RangeError);
    expect(() => nextBelow(createRng(1), 2 ** 32 + 1)).toThrow(RangeError);
    expect(nextBelow(createRng(1), 2 ** 32).value).toBe(nextUint32(createRng(1)).value);
  });

  it('nextIntBetween covers both ends and nothing outside', () => {
    let rng = createRng(11);
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const draw = nextIntBetween(rng, 3, 5);
      seen.add(draw.value);
      rng = draw.rng;
    }
    expect([...seen].sort()).toEqual([3, 4, 5]);
    expect(nextIntBetween(createRng(1), 8, 8).value).toBe(8);
    expect(nextIntBetween(createRng(1), -2, 2).value).toBe(-2 + nextBelow(createRng(1), 5).value);
    expect(() => nextIntBetween(createRng(1), 5, 4)).toThrow(RangeError);
    expect(() => nextIntBetween(createRng(1), 0.5, 4)).toThrow(RangeError);
  });

  it('chanceBps is true exactly when the draw out of 10,000 is below the rate', () => {
    for (let seed = 0; seed < 50; seed++) {
      const rng = createRng(seed);
      const roll = nextBelow(rng, 10_000).value;
      expect(chanceBps(rng, roll).value).toBe(false);
      if (roll < 10_000) expect(chanceBps(rng, roll + 1).value).toBe(true);
      expect(chanceBps(rng, 0).value).toBe(false);
      expect(chanceBps(rng, 10_000).value).toBe(true);
      expect(chanceBps(rng, 5000).rng).toEqual(nextBelow(rng, 10_000).rng);
    }
    expect(() => chanceBps(createRng(1), -1)).toThrow(RangeError);
    expect(() => chanceBps(createRng(1), 10_001)).toThrow(RangeError);
    expect(() => chanceBps(createRng(1), 0.5)).toThrow(RangeError);
  });

  it('chanceBps hits close to its rate', () => {
    let rng = createRng(123);
    let hits = 0;
    for (let i = 0; i < 20_000; i++) {
      const draw = chanceBps(rng, 2500);
      if (draw.value) hits += 1;
      rng = draw.rng;
    }
    expect(hits).toBeGreaterThan(4700);
    expect(hits).toBeLessThan(5300);
  });
});
