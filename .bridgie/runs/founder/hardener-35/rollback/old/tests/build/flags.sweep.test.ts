// Seeded sweep over resolveFlags (R80, R81): random environments with known, unknown, core-path
// and unrelated variables and valid, invalid, padded and differently cased values, checked
// against a plain independent model of the rule.
import { describe, expect, it } from 'vitest';
import { DEFAULT_FLAGS, FLAG_NAMES, resolveFlags, type FlagName, type Flags } from '../../src/params/flags.ts';

const SEED = 20261128;
const RUNS = 3000;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Written out by hand rather than derived with envNameFor, so the model is independent.
const KNOWN: Record<string, FlagName> = {
  FLOAT_FLAG_LAUNCH: 'launch',
  FLOAT_FLAG_ONBOARDING: 'onboarding',
  FLOAT_FLAG_RECONCILIATION_BREAKS: 'reconciliationBreaks',
  FLOAT_FLAG_PRE_ARBITRATION: 'preArbitration',
  FLOAT_FLAG_OFFICE_MOVE: 'officeMove',
  FLOAT_FLAG_SOUND: 'sound',
};
const UNKNOWN = ['FLOAT_FLAG_SETTLEMENT', 'FLOAT_FLAG_STAFF', 'FLOAT_FLAG_', 'FLOAT_FLAG_launch', 'FLOAT_FLAG_RECONCILIATIONBREAKS', 'FLOAT_FLAG___PROTO__'];
const UNRELATED = ['PATH', 'FLOAT_FLAGS', 'float_flag_launch', 'XFLOAT_FLAG_LAUNCH', 'CI'];
const TRUE = ['on', 'true', '1', 'ON', 'True', ' on ', '\ton\n'];
const FALSE = ['off', 'false', '0', 'OFF', 'False', ' off'];
const BAD = ['', 'yes', 'no', '2', 'onn', 'o n', 'enabled', ' '];

function model(env: Record<string, string | undefined>, base: Flags): Flags | 'unknown' | 'bad' {
  const out: Record<string, boolean> = { ...base };
  let verdict: 'unknown' | 'bad' | null = null;
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined || !k.startsWith('FLOAT_FLAG_')) continue;
    const name = Object.hasOwn(KNOWN, k) ? KNOWN[k] : undefined;
    if (name === undefined) verdict ??= 'unknown';
    else if (TRUE.includes(v)) out[name] = true;
    else if (FALSE.includes(v)) out[name] = false;
    else verdict ??= 'bad';
  }
  return verdict ?? (out as Flags);
}

describe(`resolveFlags seeded sweep (seed ${SEED}, ${RUNS} environments)`, () => {
  it('matches the independent model on every environment', () => {
    const rand = mulberry32(SEED);
    const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];
    const counts = { ok: 0, unknown: 0, bad: 0 };
    for (let i = 0; i < RUNS; i++) {
      const env: Record<string, string | undefined> = {};
      const n = Math.floor(rand() * 6);
      for (let j = 0; j < n; j++) {
        const r = rand();
        const key = r < 0.75 ? pick(Object.keys(KNOWN)) : r < 0.85 ? pick(UNKNOWN) : pick(UNRELATED);
        const v = rand();
        env[key] = v < 0.05 ? undefined : v < 0.5 ? pick(TRUE) : v < 0.92 ? pick(FALSE) : pick(BAD);
      }
      const base = Object.fromEntries(FLAG_NAMES.map((f) => [f, rand() < 0.5])) as Flags;
      const useBase = rand() < 0.5;
      const expected = model(env, useBase ? base : DEFAULT_FLAGS);
      const run = () => (useBase ? resolveFlags(env, base) : resolveFlags(env));
      if (expected === 'unknown') {
        expect(run, JSON.stringify(env)).toThrow(/Unknown flag|must be on or off/);
        counts.unknown++;
      } else if (expected === 'bad') {
        expect(run, JSON.stringify(env)).toThrow(/must be on or off/);
        counts.bad++;
      } else {
        expect(run(), JSON.stringify(env)).toEqual(expected);
        counts.ok++;
      }
    }
    // Every outcome is exercised in volume.
    expect(Math.min(counts.ok, counts.unknown, counts.bad)).toBeGreaterThan(150);
  });
});
