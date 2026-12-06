// Crafted save codes (R67, P10): a code whose checksums are all right but whose state someone made
// by hand. The schema refuses any value out of its range, and the trial run (validate.ts) refuses a
// state the core cannot play on, so a code that is accepted never stops play afterwards. These sweeps
// found states that passed the schema and then threw on the first tick (seed 20261206: rates past
// 100%, a skill of 2^31, time past the end of the day, amounts near 2^53; seed 20261207: a payment
// naming no merchant, a payment listed twice, a payment of £0); they are kept with those seeds.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { exportCode, importCode, packCode } from '../../src/save/code.ts';
import { MAX_AMOUNT_PENCE, gameStateSchema } from '../../src/save/schema/state.ts';
import { BUILD_ID, serialiseSave } from '../../src/save/serialise.ts';
import { TRIAL_DAYS, trialRun } from '../../src/save/validate.ts';
import { tick } from '../../src/sim/core.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { play } from '../bot/player.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a copy of the state, changed by hand
type Loose = any;
type Path = (string | number)[];

/** mulberry32: a number in [0, 1) fixed by the seed. */
function random(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nodes(value: unknown, path: Path = [], out: { p: Path; v: unknown }[] = []) {
  if (path.length > 0) out.push({ p: path, v: value });
  if (Array.isArray(value)) value.forEach((x, i) => nodes(x, [...path, i], out));
  else if (typeof value === 'object' && value !== null) for (const [k, v] of Object.entries(value)) nodes(v, [...path, k], out);
  return out;
}
const set = (root: Loose, path: Path, value: unknown) => (path.slice(0, -1).reduce((a, k) => a[k], root)[path[path.length - 1]] = value);
const where = (path: Path) => path.map((x) => (typeof x === 'number' ? '[]' : x)).join('.');

/** Plays `state` on for `days` business days; what it threw, or null. */
function playOn(state: GameState, days: number): string | null {
  let current = state;
  try {
    for (let i = 0; i < days * 2; i++) current = tick(current, PARAMS.clock.realMsPerBusinessDay / 2, PARAMS).state;
    return null;
  } catch (error) {
    return String(error);
  }
}

const accepts = (s: GameState) => gameStateSchema.check(s, 'state') === null && trialRun(s, PARAMS) === null;

const BASE: GameState[] = [play(1, 'diligent', PARAMS, 14).state, play(4, 'prompted', PARAMS, 20).state, play(8, 'diligent', PARAMS, 10).state];

describe('a crafted state that is accepted plays on (R67)', () => {
  it('numbers set to edge values anywhere (seed 20261206, 1500 cases)', () => {
    const r = random(20261206);
    const values = [0, -1, 1e6, 1e9, 2 ** 31, MAX_AMOUNT_PENCE, -MAX_AMOUNT_PENCE, Number.MAX_SAFE_INTEGER, -Number.MAX_SAFE_INTEGER];
    const problems: string[] = [];
    let accepted = 0;
    for (let i = 0; i < 1500; i++) {
      const s = structuredClone(BASE[i % 2]) as Loose;
      const numbers = nodes(s).filter((n) => typeof n.v === 'number');
      const { p } = numbers[Math.floor(r() * numbers.length)];
      const v = values[Math.floor(r() * values.length)];
      set(s, p, v);
      if (!accepts(s)) continue;
      accepted++;
      const thrown = playOn(s, 10);
      if (thrown !== null) problems.push(`${where(p)}=${v}: ${thrown}`);
    }
    expect(accepted).toBeGreaterThan(300);
    expect(problems).toEqual([]);
  });

  it('ids swapped, list items removed or repeated, numbers moved by one (seed 20261207, 2000 cases)', () => {
    const r = random(20261207);
    const problems: string[] = [];
    let accepted = 0;
    for (let i = 0; i < 2000; i++) {
      const s = structuredClone(BASE[i % 3]) as Loose;
      const all = nodes(s);
      const pick = <T>(list: T[]) => list[Math.floor(r() * list.length)];
      const strings = all.filter((n) => typeof n.v === 'string');
      const lists = all.filter((n) => Array.isArray(n.v) && n.v.length > 0) as { p: Path; v: unknown[] }[];
      const numbers = all.filter((n) => typeof n.v === 'number') as { p: Path; v: number }[];
      let what: string;
      switch (i % 4) {
        case 0: {
          const n = pick(strings);
          set(s, n.p, pick(strings).v);
          what = `text ${where(n.p)}`;
          break;
        }
        case 1: {
          const n = pick(lists);
          n.v.splice(Math.floor(r() * n.v.length), 1);
          what = `removed from ${where(n.p)}`;
          break;
        }
        case 2: {
          const n = pick(lists);
          n.v.push(structuredClone(n.v[0]));
          what = `repeated in ${where(n.p)}`;
          break;
        }
        default: {
          const n = pick(numbers);
          const v = pick([MAX_AMOUNT_PENCE, -MAX_AMOUNT_PENCE, 10_000, 0, 1, n.v + 1, n.v - 1]);
          set(s, n.p, v);
          what = `${where(n.p)}=${v}`;
        }
      }
      if (!accepts(s)) continue;
      accepted++;
      const thrown = playOn(s, 10);
      if (thrown !== null) problems.push(`${what}: ${thrown}`);
    }
    expect(accepted).toBeGreaterThan(600);
    expect(problems).toEqual([]);
  });
});

describe('the cases the sweeps found are refused as codes, and the reason is "invalid"', () => {
  const craft = async (change: (s: Loose) => void) => {
    const s = structuredClone(BASE[0]) as Loose;
    change(s);
    return importCode(await packCode(serialiseSave(s, { build: BUILD_ID, generation: 1 }), 'z'));
  };
  const cases: [string, (s: Loose) => void][] = [
    ['a merchant rate past 100%', (s) => (s.merchants[0].profile.fraudBps = 10_001)],
    ['a negative rate', (s) => (s.merchants[0].profile.failureBps = -1)],
    ['a reserve rate past 100%', (s) => (s.merchants[0].reserve = { kind: 'rolling', bps: 2 ** 40 })],
    ['a skill past the top level', (s) => (s.staff.members[0].skill = PARAMS.staff.maxSkill + 1)],
    ['time past the end of the day', (s) => (s.clock.msIntoDay = PARAMS.clock.realMsPerBusinessDay)],
    ['an amount past the bound', (s) => (s.payments.scheduled[0].signals.amount = MAX_AMOUNT_PENCE + 1)],
    ['a payment of £0', (s) => (s.payments.scheduled[0].signals.amount = 0)],
    ['a payment for a merchant the save does not hold', (s) => (s.payments.scheduled[0].merchantId = 'nobody')],
    ['no merchants at all', (s) => (s.merchants = [])],
    ['one payment listed twice', (s) => s.payments.scheduled.push(structuredClone(s.payments.scheduled[0]))],
  ];
  for (const [what, change] of cases) {
    it(what, async () => {
      expect(BASE[0].staff.members.length).toBeGreaterThan(0);
      expect(await craft(change)).toEqual({ ok: false, reason: 'invalid' });
    });
  }
});

describe('the trial run never refuses a game the game made (P10)', () => {
  it(`every bot-played state, stopped on a seeded day, imports (60 seeds, ${TRIAL_DAYS}-day trial)`, async () => {
    const r = random(20261208);
    for (let i = 0; i < 60; i++) {
      const seed = Math.floor(r() * 2 ** 32);
      const { state } = play(seed, i % 2 === 0 ? 'diligent' : 'prompted', PARAMS, 1 + Math.floor(r() * 25));
      const result = await importCode(await exportCode(state));
      expect(result.ok, `seed ${seed}`).toBe(true);
      if (result.ok) expect(result.state).toStrictEqual(state);
    }
  });

  it('a new game with the tutorial running imports too', async () => {
    const tutorial = createInitialState(9, PARAMS, { tutorial: true });
    expect(await importCode(await exportCode(tutorial))).toEqual({ ok: true, state: tutorial });
    expect(trialRun(tutorial, PARAMS)).toBeNull();
  });

  it('leaves the state it is given as it was', () => {
    const state = structuredClone(BASE[1]);
    const copy = structuredClone(state);
    expect(trialRun(state, PARAMS)).toBeNull();
    expect(state).toStrictEqual(copy);
  });
});
