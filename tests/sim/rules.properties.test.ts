// P6 across random rule sets and seeds: every staff decision records the rule or fallback that
// produced it, as it stood; a decision not recorded as a mistake does what the first matching rule,
// or the fallback, said; a slip does the opposite; a judgement call is right unless recorded as a
// wrong one. The first match is checked here by an evaluator of the test's own, against the item's
// signals, so the property does not rest on the engine checking itself.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { chanceBps, createRng, nextBelow, type RngState } from '../../src/sim/rng.ts';
import type { StaffMember } from '../../src/sim/staff/hiring.ts';
import { misapplied } from '../../src/sim/staff/mistakes.ts';
import { STATION_ACTIONS, STATION_SIGNALS, type Condition, type FallbackAction, type Rule, type RuleSet, type RuleStation, type SignalValues } from '../../src/sim/staff/rules.ts';
import { authSignals } from '../../src/sim/staff/stations/auth.ts';
import { bestWinBps, disputeSignals } from '../../src/sim/staff/stations/disputes.ts';
import type { StaffDecision } from '../../src/sim/staff/work.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { member } from './bank.fixtures.ts';

const P: Params = {
  ...PARAMS,
  // Fraudier merchants, so chargebacks and every kind of decision come within a few days.
  merchants: { ...PARAMS.merchants, types: Object.fromEntries(Object.entries(PARAMS.merchants.types).map(([k, t]) => [k, { ...t, fraudBps: { minBps: 2_000, maxBps: 4_000 } }])) as Params['merchants']['types'] },
};
const DAY_MS = P.clock.realMsPerBusinessDay;

class Rand {
  rng: RngState;
  constructor(seed: number) {
    this.rng = createRng(seed);
  }
  below(n: number): number {
    const d = nextBelow(this.rng, n);
    this.rng = d.rng;
    return d.value;
  }
  chance(bps: number): boolean {
    const d = chanceBps(this.rng, bps);
    this.rng = d.rng;
    return d.value;
  }
  pick<T>(items: readonly T[]): T {
    return items[this.below(items.length)];
  }
}

// Values that sit on the boundaries real signals take, so matches and misses both happen.
function randomCondition(r: Rand, station: RuleStation): Condition {
  const signal = r.pick(STATION_SIGNALS[station]);
  if (signal.kind === 'choice') return { signal: signal.id, comparison: r.pick(['eq', 'ne'] as const), value: r.pick(signal.options).value };
  const typical: Record<string, readonly number[]> = {
    amount: [0, 500, 650, 2_000, 18_000, 36_000],
    riskScore: [0, 20, 40, 50, 70, 99],
    cardAgeDays: [0, 29, 30, 365],
    velocity24h: [1, 3, 4, 8],
    merchantMonths: [3, 12, 30, 60],
    winChance: [0, 500, 1_000, 5_000, 10_000],
    daysToDeadline: [0, 1, 2, 3],
    capturesWaiting: [0, 1, 5, 20],
    amountWaiting: [0, 10_000, 100_000],
  };
  return { signal: signal.id, comparison: r.pick(['lt', 'le', 'gt', 'ge', 'eq', 'ne'] as const), value: r.pick(typical[signal.id]) };
}

function randomRuleSet(r: Rand, station: RuleStation): RuleSet {
  const rules: Rule[] = [];
  const n = r.below(P.work.maxRules + 1);
  for (let i = 0; i < n; i++) {
    const conditions = Array.from({ length: 1 + r.below(P.work.maxConditions) }, () => randomCondition(r, station));
    rules.push({ conditions, action: r.pick(STATION_ACTIONS[station]) });
  }
  const fallbacks: readonly FallbackAction[] = [...STATION_ACTIONS[station], 'judgement'];
  return { rules, fallback: { action: r.pick(fallbacks) } };
}

// The test's own first-match evaluator.
function holds(c: Condition, values: SignalValues): boolean {
  const a = values[c.signal];
  const b = c.value;
  if (c.comparison === 'eq') return a === b;
  if (c.comparison === 'ne') return a !== b;
  if (typeof a !== 'number' || typeof b !== 'number') return false;
  return { lt: a < b, le: a <= b, gt: a > b, ge: a >= b }[c.comparison];
}
function firstMatch(set: RuleSet, values: SignalValues): { index: number | null; action: FallbackAction } {
  for (let i = 0; i < set.rules.length; i++) if (set.rules[i].conditions.every((c) => holds(c, values))) return { index: i, action: set.rules[i].action };
  return { index: null, action: set.fallback.action };
}

/** What the item's signals were when the decision was made: payments' and chargebacks' do not change, but the days to a deadline do. */
function valuesAt(state: GameState, d: StaffDecision): SignalValues | null {
  if (d.station === 'authorisation') return authSignals(state, state.payments.items.find((p) => p.id === d.itemId) as never, P);
  if (d.station === 'disputes') return disputeSignals({ ...state, clock: { day: d.day, msIntoDay: 0 } }, state.disputes.items.find((c) => c.id === d.itemId) as never, P);
  return null;
}

function rightCall(state: GameState, d: StaffDecision): string {
  if (d.station === 'authorisation') return state.payments.items.find((p) => p.id === d.itemId)?.truth.fraudulent ? 'decline' : 'approve';
  if (d.station === 'disputes') return bestWinBps(state.disputes.items.find((c) => c.id === d.itemId) as never, P) >= P.work.fightFromBps ? 'fight' : 'accept';
  return 'run';
}

const staff = (id: `staff-${number}`, role: StaffMember['role'], capacity: number, skill: number) => member({ id, role, capacity, skill, salaryPence: 0, name: `Person ${id}` });

function game(seed: number): { state: GameState; sets: Map<string, RuleSet[]>; changeAt: number } {
  const r = new Rand((seed ^ 0x9e3779b9) >>> 0);
  const members = [staff('staff-1', 'paymentsAnalyst', 3 + r.below(20), 1 + r.below(5)), staff('staff-2', 'disputesAnalyst', 1 + r.below(4), 1 + r.below(5)), staff('staff-3', 'settlementAnalyst', 1, 1 + r.below(5))];
  let state: GameState = { ...createInitialState(seed, P), staff: { ...createInitialState(seed, P).staff, members } };
  const sets = new Map<string, RuleSet[]>();
  let n = 0;
  const setAll = () => {
    for (const m of members) {
      const station = P.staff.roles[m.role].station as RuleStation;
      const set = randomRuleSet(r, station);
      const out = applyCommand(state, { id: `p6-${seed}-${n++}`, type: 'setRules', payload: { staffId: m.id, rules: set } } as Command, P);
      expect(out.events.find((e) => e.type === 'commandRejected')).toBeUndefined();
      state = out.state;
      sets.set(m.id, [...(sets.get(m.id) ?? []), set]);
    }
  };
  setAll();
  let changeAt = -1;
  for (let ms = 0; ms < 6 * DAY_MS && state.bank.runEnd === null; ms += 3_000) {
    if (ms === 3 * DAY_MS) {
      changeAt = state.work.decisions.length;
      setAll();
    }
    // The player takes the odd payment themselves, so staff and player share the queue.
    const mine = authorisationQueue(state).find((p) => p.status === 'pending');
    if (mine !== undefined && r.chance(1_500)) state = applyCommand(state, { id: `p6-${seed}-${n++}`, type: 'approvePayment', payload: { paymentId: mine.id } } as Command, P).state;
    state = tick(state, 3_000, P).state;
  }
  return { state, sets, changeAt };
}

describe('P6: staff decisions follow the first matching rule or the fallback, unless recorded as a mistake', () => {
  it('holds for random rule sets and seeds (30 games of 6 days, rules changed half-way)', () => {
    const seen = { rule: 0, fallback: 0, slip: 0, judgement: 0, yourRule: 0, escalate: 0, settlement: 0, disputes: 0 };
    for (let seed = 1; seed <= 30; seed++) {
      const { state, sets, changeAt } = game(seed);
      expect(state.work.decisions.length).toBeGreaterThan(0);
      for (const [i, d] of state.work.decisions.entries()) {
        const set = (sets.get(d.staffId) as RuleSet[])[changeAt >= 0 && i >= changeAt ? 1 : 0];
        // Every decision records the rule or the fallback that produced it, as it stood then.
        if (d.source.kind === 'rule') {
          expect(d.rule).toEqual(set.rules[d.source.index]);
          expect(d.fallback).toBeNull();
          expect(d.intended).toBe(set.rules[d.source.index].action);
          seen.rule++;
        } else {
          expect(d.rule).toBeNull();
          expect(d.fallback).toEqual(set.fallback);
          expect(d.intended).toBe(set.fallback.action);
          seen.fallback++;
        }
        // It is the first match, by the test's own evaluator.
        const values = valuesAt(state, d);
        if (values !== null) {
          const want = firstMatch(set, values);
          expect({ index: d.source.kind === 'rule' ? d.source.index : null, action: d.intended }).toEqual(want);
        }
        // Not a slip and not a wrong call: what was done is what was said (or the right call, for judgement).
        if (d.mistake === 'slip') {
          expect(d.intended).not.toBe('judgement');
          expect(d.done).toBe(misapplied(d.station, d.intended as never));
          seen.slip++;
        } else if (d.mistake === 'judgement') {
          expect(d.intended).toBe('judgement');
          expect(d.done).toBe(misapplied(d.station, rightCall(state, d) as never));
          seen.judgement++;
        } else {
          expect(d.done).toBe(d.intended === 'judgement' ? rightCall(state, d) : d.intended);
          if (d.mistake === 'yourRule') seen.yourRule++;
        }
        if (d.done === 'escalate') seen.escalate++;
        if (d.station === 'settlement') seen.settlement++;
        if (d.station === 'disputes') seen.disputes++;
      }
    }
    // The sweep met every case.
    for (const [kind, n] of Object.entries(seen)) expect(n, kind).toBeGreaterThan(0);
  }, 120_000);
});
