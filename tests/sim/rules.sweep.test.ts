// Seeded sweeps over the rules engine's parsing and arithmetic (R48, R49, R50, R51), each checked
// against an independent version written here rather than against the code under test:
// - the builder's text fields: every in-range value written by `inputOf` reads back by `valueOf`;
//   random typed text (pounds, pence, commas, £, %, junk) reads as the value a BigInt decimal
//   reader gives, or is refused when that reader refuses it or it is out of range;
// - `evaluate`: the first matching rule decides, else the fallback, against a brute-force check;
// - `slipBps`: base by skill plus overload × overloadSlipBps ÷ capacity rounded half up, capped;
// - `allowanceAt`: capacity × elapsed ÷ day, rounded down, against BigInt.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { slipBps, judgementBps } from '../../src/sim/staff/mistakes.ts';
import {
  NUMBER_COMPARISONS,
  RULE_STATIONS,
  STATION_ACTIONS,
  STATION_SIGNALS,
  evaluate,
  type Condition,
  type NumberSignal,
  type RuleSet,
  type SignalDef,
  type SignalValues,
} from '../../src/sim/staff/rules.ts';
import { allowanceAt } from '../../src/sim/staff/work.ts';
import { inputOf, valueOf } from '../../src/ui/rules-builder.ts';

const SEED = 20_261_129;
const W = PARAMS.work;

function rand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
const below = (r: () => number, n: number) => Math.floor(r() * n);
const pick = <T>(r: () => number, xs: readonly T[]): T => xs[below(r, xs.length)];

const numberSignals: NumberSignal[] = RULE_STATIONS.flatMap((s) => STATION_SIGNALS[s]).filter((s): s is NumberSignal => s.kind === 'number');

/** A value in range, skewed to the ends and small numbers where off-by-one bugs live. */
function valueIn(r: () => number, s: NumberSignal): number {
  switch (below(r, 5)) {
    case 0:
      return s.min;
    case 1:
      return s.max;
    case 2:
      return s.min + below(r, Math.min(1_000, s.max - s.min + 1));
    default:
      return s.min + below(r, s.max - s.min + 1);
  }
}

/** An independent reader: digits with an optional fraction of at most `places` digits, scaled by 10^places; null if not that shape. */
function readDecimal(text: string, wholeDigits: number, places: number): bigint | null {
  const [whole, frac, ...rest] = text.split('.');
  if (rest.length > 0 || whole.length < 1 || whole.length > wholeDigits || ![...whole].every((c) => c >= '0' && c <= '9')) return null;
  if (frac !== undefined && (frac.length < 1 || frac.length > places || ![...frac].every((c) => c >= '0' && c <= '9'))) return null;
  return BigInt(whole) * 10n ** BigInt(places) + BigInt((frac ?? '').padEnd(places, '0'));
}

/** What typed text should read as for this signal, by the rules the builder tells the player. */
function expectedValue(s: NumberSignal, input: string): number | null {
  let text = input.trim().split(',').join('');
  let v: bigint | null;
  if (s.unit === 'money') {
    if (text.startsWith('£')) text = text.slice(1);
    v = readDecimal(text, 9, 2);
  } else if (s.unit === 'percent') {
    if (text.endsWith('%')) text = text.slice(0, -1);
    v = readDecimal(text, 3, 2);
  } else {
    v = text.includes('.') ? null : readDecimal(text, 7, 0);
  }
  if (v === null || v < BigInt(s.min) || v > BigInt(s.max)) return null;
  return Number(v);
}

/** Text a player might type: well-formed amounts with decoration, near misses, and junk. */
function typed(r: () => number, s: NumberSignal): string {
  const digits = (n: number) => Array.from({ length: n }, () => String(below(r, 10))).join('');
  let t = digits(1 + below(r, 11));
  if (below(r, 2) === 0) t += `.${digits(below(r, 4))}`;
  if (below(r, 4) === 0) t = t.replace(/^(\d)(\d{3})/, '$1,$2');
  if (below(r, 4) === 0) t = (s.unit === 'money' ? '£' : '') + t;
  if (below(r, 4) === 0) t += s.unit === 'percent' ? '%' : '';
  if (below(r, 8) === 0) t = ` ${t} `;
  if (below(r, 10) === 0) t = pick(r, ['', '-1', '1e3', '0x10', '½', '1..2', '.5', '5.', 'abc', '١٢', '+3', 'NaN', 'Infinity', '£', '%']);
  return t;
}

describe('rules sweeps (seeded)', () => {
  it(`round-trips every number signal's text field over 3000 values (seed ${SEED})`, () => {
    const r = rand(SEED);
    for (let i = 0; i < 3_000; i++) {
      const s = pick(r, numberSignals);
      const v = valueIn(r, s);
      const text = inputOf(s, v);
      expect(valueOf(s, text), `${s.id} ${v} → "${text}"`).toBe(v);
      expect(expectedValue(s, text), `${s.id} "${text}" by the independent reader`).toBe(v);
    }
  });

  it(`reads 5000 typed inputs as an independent decimal reader does (seed ${SEED + 1})`, () => {
    const r = rand(SEED + 1);
    let accepted = 0;
    for (let i = 0; i < 5_000; i++) {
      const s = pick(r, numberSignals);
      const text = typed(r, s);
      const want = expectedValue(s, text);
      if (want !== null) accepted++;
      expect(valueOf(s, text), `${s.id} "${text}"`).toBe(want);
    }
    // The sweep exercises both sides.
    expect(accepted).toBeGreaterThan(500);
    expect(accepted).toBeLessThan(4_500);
  });

  it(`evaluates 3000 random rule sets as a brute-force first match does (seed ${SEED + 2})`, () => {
    const r = rand(SEED + 2);
    const holds = (c: Condition, values: SignalValues): boolean => {
      const a = values[c.signal];
      if (a === undefined) return false;
      if (c.comparison === 'eq') return a === c.value;
      if (c.comparison === 'ne') return a !== c.value;
      const [x, y] = [Number(a), Number(c.value)];
      return { lt: x < y, le: x <= y, gt: x > y, ge: x >= y }[c.comparison];
    };
    const valueOfSignal = (s: SignalDef): number | string => (s.kind === 'choice' ? pick(r, s.options).value : below(r, 4) === 0 ? valueIn(r, s) : s.min + below(r, 20));
    for (let i = 0; i < 3_000; i++) {
      const station = pick(r, RULE_STATIONS);
      const signals = STATION_SIGNALS[station];
      const rules = Array.from({ length: below(r, W.maxRules + 1) }, () => ({
        conditions: Array.from({ length: 1 + below(r, W.maxConditions) }, (): Condition => {
          const s = pick(r, signals);
          return { signal: s.id, comparison: s.kind === 'choice' ? pick(r, ['eq', 'ne'] as const) : pick(r, NUMBER_COMPARISONS), value: valueOfSignal(s) };
        }),
        action: pick(r, STATION_ACTIONS[station]),
      }));
      const ruleSet: RuleSet = { rules, fallback: { action: below(r, 2) === 0 ? 'judgement' : pick(r, STATION_ACTIONS[station]) } };
      const values: Record<string, number | string> = {};
      for (const s of signals) if (below(r, 12) !== 0) values[s.id] = valueOfSignal(s);
      const first = rules.findIndex((rule) => rule.conditions.every((c) => holds(c, values)));
      const want = first < 0 ? { source: { kind: 'fallback' }, action: ruleSet.fallback.action } : { source: { kind: 'rule', index: first }, action: rules[first].action };
      expect(evaluate(ruleSet, values)).toEqual(want);
    }
  });

  it(`computes 3000 slip rates and judgement rates as the formula says (seed ${SEED + 3})`, () => {
    const r = rand(SEED + 3);
    for (let i = 0; i < 3_000; i++) {
      const skill = 1 + below(r, PARAMS.staff.maxSkill);
      const capacity = 1 + below(r, below(r, 2) === 0 ? 50 : 100_000);
      const queue = below(r, 3) === 0 ? below(r, capacity + 1) : below(r, capacity * 6 + 10);
      const base = BigInt(W.slipBaseBps - W.slipPerSkillBps * (skill - 1));
      const over = BigInt(Math.max(0, queue - capacity));
      const cap = BigInt(capacity);
      const add = (2n * over * BigInt(W.overloadSlipBps) + cap) / (2n * cap); // half up, all non-negative
      const total = base + add;
      const want = Number(total < BigInt(W.maxSlipBps) ? total : BigInt(W.maxSlipBps));
      const got = slipBps(skill, queue, capacity, W);
      expect(got, `skill ${skill} queue ${queue} capacity ${capacity}`).toBe(want);
      expect(got).toBeGreaterThanOrEqual(0);
      expect(got).toBeLessThanOrEqual(W.maxSlipBps);
      if (queue <= capacity) expect(got).toBe(Number(base));
      expect(judgementBps(skill, W)).toBe(W.judgementBaseBps - W.judgementPerSkillBps * (skill - 1));
    }
  });

  it(`never lowers the slip rate as the queue grows, over 2000 pairs (seed ${SEED + 4})`, () => {
    const r = rand(SEED + 4);
    for (let i = 0; i < 2_000; i++) {
      const skill = 1 + below(r, PARAMS.staff.maxSkill);
      const capacity = 1 + below(r, 500);
      const q = below(r, capacity * 8);
      expect(slipBps(skill, q + 1 + below(r, 50), capacity, W)).toBeGreaterThanOrEqual(slipBps(skill, q, capacity, W));
    }
  });

  it(`grants 3000 work allowances as floor(capacity × elapsed ÷ day) (seed ${SEED + 5})`, () => {
    const r = rand(SEED + 5);
    const day = PARAMS.clock.realMsPerBusinessDay;
    for (let i = 0; i < 3_000; i++) {
      const capacity = below(r, 2) === 0 ? 1 + below(r, 100) : below(r, 1_000_000);
      const ms = below(r, 6) === 0 ? pick(r, [0, 1, day - 1, day]) : below(r, day + 1);
      const want = Number((BigInt(capacity) * BigInt(ms)) / BigInt(day));
      expect(allowanceAt(capacity, ms, PARAMS), `capacity ${capacity} ms ${ms}`).toBe(want);
    }
  });
});
