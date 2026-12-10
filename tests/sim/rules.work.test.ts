// Staff at work (R49, R50, R51, R54): each staff member works their station's queue through the
// day up to their capacity, decides every item by the first matching rule or the fallback, records
// the rule behind each decision and whether it was a mistake (your rule, slip or judgement), slips
// more when overloaded and lets deadlines pass unworked, and escalates into the player's own queue.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params, type WorkParams } from '../../src/params/params.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, replay, tick, type Command, type Input, type SimEvent } from '../../src/sim/core.ts';
import { disputesQueue, type Chargeback } from '../../src/sim/disputes.ts';
import { authorisationQueue, type Payment } from '../../src/sim/payments.ts';
import type { StaffMember } from '../../src/sim/staff/hiring.ts';
import { slipBps } from '../../src/sim/staff/mistakes.ts';
import type { RuleSet } from '../../src/sim/staff/rules.ts';
import { assignChargebacks, bestEvidence } from '../../src/sim/staff/stations/disputes.ts';
import { batchItemId } from '../../src/sim/staff/stations/settlement.ts';
import { allowanceAt, openEscalations, rulesOf, setRules, workedToday } from '../../src/sim/staff/work.ts';
import { onboardingOf } from '../../src/sim/onboarding.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { member } from './bank.fixtures.ts';

const P = PARAMS;
const DAY_MS = P.clock.realMsPerBusinessDay;
const CUTOFF = P.clock.cutoffMinute;
const withWork = (over: Partial<WorkParams>): Params => ({ ...P, work: { ...P.work, ...over } });
/** No slips and no wrong calls, except what overload adds. */
const EXACT = withWork({ slipBaseBps: 0, slipPerSkillBps: 0, judgementBaseBps: 0, judgementPerSkillBps: 0 });
/** Every rule slips and every judgement call is wrong. */
const ALWAYS = withWork({ slipBaseBps: 10_000, slipPerSkillBps: 0, judgementBaseBps: 10_000, judgementPerSkillBps: 0, maxSlipBps: 10_000 });

const analyst = (over: Partial<StaffMember> = {}): StaffMember => member({ id: 'staff-1', role: 'paymentsAnalyst', skill: 3, capacity: 100, salaryPence: 0, ...over });
const withStaff = (s: GameState, ...members: StaffMember[]): GameState => ({ ...s, staff: { ...s.staff, members: [...s.staff.members, ...members] } });
const ruled = (s: GameState, staffId: `staff-${number}`, ruleSet: RuleSet): GameState => setRules(s, staffId, ruleSet, { day: s.clock.day, minute: minuteOfDay(s.clock, P.clock) }).state;

let ids = 0;
function run(s: GameState, type: Command['type'], payload: unknown, p: Params = P): { state: GameState; events: readonly SimEvent[] } {
  return applyCommand(s, { id: `wk${++ids}`, type, payload } as Command, p);
}
const rejection = (r: { events: readonly SimEvent[] }) => (r.events.find((e) => e.type === 'commandRejected') as { reason: string } | undefined)?.reason ?? null;

function play(s: GameState, ms: number, p: Params, step = 1_000): { state: GameState; events: SimEvent[] } {
  const events: SimEvent[] = [];
  let state = s;
  for (let left = ms; left > 0; left -= step) {
    const r = tick(state, Math.min(step, left), p);
    state = r.state;
    events.push(...r.events);
  }
  return { state, events };
}

/** Merchants whose every other payment is fraud, so chargebacks come quickly. */
const fraudy = (p: Params): Params => ({
  ...p,
  merchants: { ...p.merchants, types: Object.fromEntries(Object.entries(p.merchants.types).map(([k, t]) => [k, { ...t, fraudBps: { minBps: 5_000, maxBps: 5_000 } }])) as Params['merchants']['types'] },
});

/** A game whose player approved every payment for `days` days at fraudy merchants, so chargebacks come; no staff yet. */
function approvedFor(days: number, seed = 1): GameState {
  const p = fraudy(P);
  let s = createInitialState(seed, p);
  for (let ms = 0; ms < days * DAY_MS; ms += 1_000) {
    for (const q of authorisationQueue(s)) s = run(s, 'approvePayment', { paymentId: q.id }, p).state;
    if (s.settlement.lastRunDay !== s.clock.day && minuteOfDay(s.clock, p.clock) >= 16 * 60) s = run(s, 'runSettlement', {}, p).state;
    s = tick(s, 1_000, p).state;
  }
  return s;
}

const decisionsAt = (s: GameState, station: string) => s.work.decisions.filter((d) => d.station === station);
const paymentOf = (s: GameState, id: string) => s.payments.items.find((p) => p.id === id) as Payment;
const chargebackOf = (s: GameState, id: string) => s.disputes.items.find((c) => c.id === id) as Chargeback;

const CROSS_BORDER_DECLINE: RuleSet = { rules: [{ conditions: [{ signal: 'crossBorder', comparison: 'eq', value: 'yes' }], action: 'decline' }], fallback: { action: 'approve' } };

describe('a payments analyst works the authorisation queue by the rules (R49)', () => {
  it('decides each payment by the first matching rule, or the fallback, records which, and acts in their own name', () => {
    const kinds = new Set<string>();
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s0 = ruled(withStaff(createInitialState(seed, EXACT), analyst()), 'staff-1', CROSS_BORDER_DECLINE);
      const { state } = play(s0, DAY_MS - 1, EXACT);
      const decisions = decisionsAt(state, 'authorisation');
      // Capacity 100 covers the day: every payment that arrived is decided, once.
      expect(decisions.map((d) => d.itemId).sort()).toEqual(state.payments.items.map((p) => p.id).sort());
      for (const d of decisions) {
        const p = paymentOf(state, d.itemId);
        const cross = p.signals.cardCountry !== p.signals.ipCountry;
        expect(d.staffId).toBe('staff-1');
        expect(d.source).toEqual(cross ? { kind: 'rule', index: 0 } : { kind: 'fallback' });
        expect(d.rule).toEqual(cross ? CROSS_BORDER_DECLINE.rules[0] : null);
        expect(d.fallback).toEqual(cross ? null : CROSS_BORDER_DECLINE.fallback);
        expect(d.intended).toBe(cross ? 'decline' : 'approve');
        expect(d.done).toBe(d.intended);
        expect(p.status).toBe(cross ? 'declined' : 'captured');
        expect(p.decision?.by).toBe('staff-1');
        // The rule did what it said: when that costs money (a genuine payment declined, a fraud approved) it is a “your rule” mistake.
        const costly = cross ? !p.truth.fraudulent : p.truth.fraudulent;
        expect(d.mistake).toBe(costly ? 'yourRule' : null);
        kinds.add(`${d.done}:${p.truth.fraudulent}`);
        // A fraud approved by staff is charged back just as the player's would be (R25).
        if (d.done === 'approve' && p.truth.fraudulent) expect(state.disputes.scheduled.some((c) => c.paymentId === p.id && c.reason === 'fraud')).toBe(true);
      }
      expect(workedToday(state, 'staff-1')).toBe(decisions.length);
    }
    // The sweep met every case the assertions above cover.
    expect([...kinds].sort()).toEqual(['approve:false', 'approve:true', 'decline:false', 'decline:true']);
  });

  it('records every slip as a slip: the opposite of what the rule said (R50)', () => {
    const s0 = ruled(withStaff(createInitialState(1, ALWAYS), analyst()), 'staff-1', CROSS_BORDER_DECLINE);
    const { state } = play(s0, DAY_MS - 1, ALWAYS);
    const decisions = decisionsAt(state, 'authorisation');
    expect(decisions.length).toBeGreaterThan(3);
    for (const d of decisions) {
      expect(d.mistake).toBe('slip');
      expect(d.errorBps).toBe(10_000);
      expect(d.done).toBe(d.intended === 'approve' ? 'decline' : 'approve');
      expect(paymentOf(state, d.itemId).status).toBe(d.done === 'approve' ? 'captured' : 'declined');
    }
  });

  it('makes judgement calls on the truth the signals hint at, wrong at the rate skill sets (R50)', () => {
    const right = play(withStaff(createInitialState(2, EXACT), analyst()), DAY_MS - 1, EXACT).state;
    const wrong = play(withStaff(createInitialState(2, ALWAYS), analyst()), DAY_MS - 1, ALWAYS).state;
    for (const [state, wrongCall] of [
      [right, false],
      [wrong, true],
    ] as const) {
      const decisions = decisionsAt(state, 'authorisation');
      expect(decisions.length).toBeGreaterThan(3);
      for (const d of decisions) {
        const fraud = paymentOf(state, d.itemId).truth.fraudulent;
        expect(d.source).toEqual({ kind: 'fallback' });
        expect(d.intended).toBe('judgement');
        expect(d.done).toBe(fraud !== wrongCall ? 'decline' : 'approve');
        expect(d.mistake).toBe(wrongCall ? 'judgement' : null);
      }
    }
    // The rate a judgement call is drawn at is the one skill sets.
    const skilled = play(withStaff(createInitialState(2, P), analyst({ skill: 5 })), DAY_MS - 1, P).state;
    expect(new Set(decisionsAt(skilled, 'authorisation').map((d) => d.errorBps))).toEqual(new Set([600]));
  });

  it('works no more than their capacity times the share of the day gone, and starts afresh each day', () => {
    expect(allowanceAt(4, DAY_MS / 4 - 1, P)).toBe(0);
    expect(allowanceAt(4, DAY_MS / 4, P)).toBe(1);
    expect(allowanceAt(4, DAY_MS, P)).toBe(4);
    const s0 = withStaff(createInitialState(1, EXACT), analyst({ capacity: 4 }));
    const half = play(s0, DAY_MS / 2, EXACT).state;
    expect(half.payments.items.length).toBeGreaterThanOrEqual(2);
    expect(decisionsAt(half, 'authorisation')).toHaveLength(2);
    // A moment before the cutoff, not quite all the day has gone: 3 of 4.
    const late = play(half, DAY_MS / 2 - 1, EXACT).state;
    expect(late.clock.day).toBe(1);
    expect(decisionsAt(late, 'authorisation')).toHaveLength(3);
    // The last is worked at the cutoff itself, before the day ends.
    const end = play(late, 1, EXACT).state;
    expect(end.clock.day).toBe(2);
    const day1 = decisionsAt(end, 'authorisation');
    expect(day1).toHaveLength(4);
    expect(day1.every((d) => d.day === 1)).toBe(true);
    // The oldest payments are worked first; the rest wait.
    expect(day1.map((d) => d.itemId)).toEqual(end.payments.items.slice(0, 4).map((p) => p.id));
    expect(end.payments.items.filter((p) => p.day === 1 && p.status === 'pending')).toHaveLength(end.payments.items.filter((p) => p.day === 1).length - 4);
    expect(workedToday(end, 'staff-1')).toBe(0);
    const next = play(end, DAY_MS / 4, EXACT).state;
    expect(workedToday(next, 'staff-1')).toBe(1);
    expect(decisionsAt(next, 'authorisation')).toHaveLength(5);
  });

  it('shares the queue with a second payments analyst, each to their own capacity', () => {
    const s0 = withStaff(createInitialState(3, EXACT), analyst({ capacity: 2 }), analyst({ id: 'staff-2', name: 'Bea Brook', capacity: 3 }));
    const { state } = play(s0, DAY_MS, EXACT);
    expect(state.payments.items.length).toBeGreaterThanOrEqual(5);
    expect(decisionsAt(state, 'authorisation').filter((d) => d.staffId === 'staff-1')).toHaveLength(2);
    expect(decisionsAt(state, 'authorisation').filter((d) => d.staffId === 'staff-2')).toHaveLength(3);
  });
});

describe('escalations into the player’s own queue (R54)', () => {
  it('holds an escalated payment for the player with its deadline, and staff leave it alone', () => {
    const s0 = ruled(withStaff(createInitialState(1, EXACT), analyst()), 'staff-1', { rules: [{ conditions: [{ signal: 'amount', comparison: 'ge', value: 0 }], action: 'escalate' }], fallback: { action: 'approve' } });
    const { state, events } = play(s0, DAY_MS / 2, EXACT);
    const open = openEscalations(state);
    expect(open.length).toBeGreaterThan(0);
    expect(open.map((e) => e.itemId).sort()).toEqual(state.payments.items.map((p) => p.id).sort());
    for (const e of open) {
      expect(paymentOf(state, e.itemId).status).toBe('held');
      expect(e).toMatchObject({ staffId: 'staff-1', station: 'authorisation', deadlineDay: 1, deadlineMinute: CUTOFF });
      const d = state.work.decisions.find((x) => x.id === e.decisionId);
      expect(d).toMatchObject({ itemId: e.itemId, source: { kind: 'rule', index: 0 }, done: 'escalate', mistake: null, errorBps: 0 });
    }
    expect(events.filter((e) => e.type === 'itemEscalated')).toHaveLength(open.length);
    // Each item is escalated once: staff do not decide what they handed on.
    expect(new Set(state.work.decisions.map((d) => d.itemId)).size).toBe(state.work.decisions.length);
    // The player decides one; it leaves their queue.
    const first = open[0];
    const decided = run(state, 'approvePayment', { paymentId: first.itemId }).state;
    expect(paymentOf(decided, first.itemId).decision?.by).toBe('player');
    expect(openEscalations(decided).map((e) => e.id)).not.toContain(first.id);
    // What the player leaves is declined as abandoned at the cutoff, and the queue empties.
    const after = play(decided, DAY_MS / 2, EXACT).state;
    expect(after.clock.day).toBe(2);
    expect(openEscalations(after)).toEqual([]);
    for (const e of open.slice(1)) expect(paymentOf(after, e.itemId).decision?.reason).toBe('abandoned');
  });
});

describe('a disputes analyst works the chargebacks (R49, R51, R54)', () => {
  const base = approvedFor(3);
  const open = disputesQueue(base);

  it('takes every open chargeback in their name and answers it by their rules', () => {
    expect(open.length).toBeGreaterThan(2);
    const s0 = withStaff(base, analyst({ role: 'disputesAnalyst', capacity: 50 }));
    const accept = play(ruled(s0, 'staff-1', { rules: [], fallback: { action: 'accept' } }), DAY_MS / 2, EXACT).state;
    for (const c of open) {
      const after = chargebackOf(accept, c.id);
      expect(after.status).toBe('accepted');
      expect(after.heldBy).toBe('staff-1');
      expect(after.response?.by).toBe('staff-1');
      expect(after.outcome?.heldBy).toBe('staff-1');
      const d = accept.work.decisions.find((x) => x.itemId === c.id);
      expect(d).toMatchObject({ station: 'disputes', source: { kind: 'fallback' }, intended: 'accept', done: 'accept' });
    }
    const fight = play(ruled(s0, 'staff-1', { rules: [], fallback: { action: 'fight' } }), DAY_MS / 2, EXACT).state;
    for (const c of open) {
      const after = chargebackOf(fight, c.id);
      expect(after.status).toBe('fighting');
      expect(after.response).toMatchObject({ action: 'fight', by: 'staff-1', evidence: bestEvidence(c, P) });
    }
  });

  it('escalates a chargeback to the player with its own deadline', () => {
    const s0 = ruled(withStaff(base, analyst({ role: 'disputesAnalyst', capacity: 50 })), 'staff-1', { rules: [{ conditions: [{ signal: 'reason', comparison: 'eq', value: 'fraud' }], action: 'escalate' }], fallback: { action: 'accept' } });
    const state = play(s0, DAY_MS / 2, EXACT).state;
    const escalated = openEscalations(state);
    const fraud = open.filter((c) => c.reason === 'fraud');
    expect(fraud.length).toBeGreaterThan(0);
    expect(escalated.map((e) => e.itemId).sort()).toEqual(fraud.map((c) => c.id).sort());
    for (const e of escalated) {
      const c = chargebackOf(state, e.itemId);
      expect(c.status).toBe('open');
      expect(c.heldBy).toBe('player');
      expect(e).toMatchObject({ station: 'disputes', deadlineDay: c.deadlineDay, deadlineMinute: CUTOFF });
    }
    // Left with the player, it is lost by default in the player's name, not the analyst's.
    const later = play(state, 4 * DAY_MS, EXACT).state;
    for (const e of escalated) expect(chargebackOf(later, e.itemId).outcome?.heldBy).toBe('player');
    expect(later.work.missed.filter((m) => escalated.some((e) => e.itemId === m.chargebackId))).toEqual([]);
  });

  it('when overloaded, slips more and lets deadlines pass unworked: lost by default in their name, a slip (R51)', () => {
    const s0 = ruled(withStaff(base, analyst({ role: 'disputesAnalyst', capacity: 1, skill: 1 })), 'staff-1', { rules: [], fallback: { action: 'fight' } });
    const { state, events } = play(s0, 6 * DAY_MS, EXACT);
    const lost = state.disputes.items.filter((c) => c.status === 'lostByDefault');
    expect(lost.length).toBeGreaterThan(0);
    for (const c of lost) expect(c.outcome?.heldBy).toBe('staff-1');
    const missed = lost.filter((c) => !state.work.escalations.some((e) => e.itemId === c.id));
    expect(state.work.missed).toEqual(missed.map((c) => ({ staffId: 'staff-1', chargebackId: c.id, deadlineDay: c.deadlineDay, mistake: 'slip' })));
    expect(events.filter((e) => e.type === 'deadlineMissed').map((e) => (e as { chargebackId: string }).chargebackId)).toEqual(missed.map((c) => c.id));
    // Every decision's slip rate is the one its queue and capacity set; overload raised it above the base.
    const decisions = decisionsAt(state, 'disputes');
    expect(decisions.length).toBeGreaterThan(0);
    for (const d of decisions) expect(d.errorBps).toBe(slipBps(1, d.queue, 1, EXACT.work));
    expect(decisions.some((d) => d.queue > d.capacity && d.errorBps > 0)).toBe(true);
    // At most one a day.
    const perDay = new Map<number, number>();
    for (const d of decisions) perDay.set(d.day, (perDay.get(d.day) ?? 0) + 1);
    expect(Math.max(...perDay.values())).toBe(1);
  });

  it('shares the chargebacks between disputes analysts, to whoever holds fewest, the earlier hire on a tie', () => {
    const two = withStaff(base, analyst({ role: 'disputesAnalyst', capacity: 0 }), analyst({ id: 'staff-2', name: 'Bea Brook', role: 'disputesAnalyst', capacity: 0 }));
    const held = assignChargebacks(two, two.staff.members, new Set());
    const by = (id: string) => disputesQueue(held).filter((c) => c.heldBy === id).map((c) => c.id);
    const ids = open.map((c) => c.id);
    expect(by('staff-1')).toEqual(ids.filter((_, i) => i % 2 === 0));
    expect(by('staff-2')).toEqual(ids.filter((_, i) => i % 2 === 1));
    // One already holding more is given none until the other catches up.
    const lopsided = { ...two, disputes: { ...two.disputes, items: two.disputes.items.map((c) => (c.id === ids[0] || c.id === ids[1] ? { ...c, heldBy: 'staff-1' as const } : c)) } };
    const after = assignChargebacks(lopsided, lopsided.staff.members, new Set([ids[2]]));
    expect(chargebackOf(after, ids[2]).heldBy).toBe('player');
    expect(ids.slice(3).map((id) => chargebackOf(after, id).heldBy)).toEqual(ids.slice(3).map((_, i) => (i < 2 ? 'staff-2' : i % 2 === 0 ? 'staff-1' : 'staff-2')));
    // No disputes analyst: nothing changes.
    expect(assignChargebacks(base, [], new Set())).toBe(base);
  });

  it('gives a chargeback back to the player who answers it themselves', () => {
    const s0 = withStaff(base, analyst({ role: 'disputesAnalyst', capacity: 0 }));
    const held = play(s0, 1_000, EXACT).state;
    const c = disputesQueue(held)[0];
    expect(c.heldBy).toBe('staff-1');
    const answered = run(held, 'acceptChargeback', { chargebackId: c.id }).state;
    expect(chargebackOf(answered, c.id)).toMatchObject({ heldBy: 'player', response: { by: 'player' }, outcome: { heldBy: 'player' } });
  });
});

describe('a settlement analyst runs the day’s batch (R49, R50, R54)', () => {
  // A morning of the player approving payments, then the analyst on the books.
  function morning(seed = 1): GameState {
    let s = createInitialState(seed, P);
    for (let ms = 0; ms < DAY_MS / 2; ms += 1_000) {
      for (const p of authorisationQueue(s)) s = run(s, 'approvePayment', { paymentId: p.id }).state;
      s = tick(s, 1_000, P).state;
    }
    return withStaff(s, analyst({ role: 'settlementAnalyst', capacity: 1 }));
  }

  it('runs it at the parameters’ minute, in their name', () => {
    const { state } = play(ruled(morning(), 'staff-1', { rules: [], fallback: { action: 'run' } }), DAY_MS / 2 - 1, EXACT);
    const batch = state.settlement.batches.at(-1);
    expect(batch).toMatchObject({ day: 1, minute: 16 * 60, by: 'staff-1' });
    expect(decisionsAt(state, 'settlement')).toEqual([expect.objectContaining({ itemId: batchItemId(1), minute: 16 * 60, done: 'run', mistake: null, source: { kind: 'fallback' } })]);
  });

  it('leaves it unrun on a slip, so the cutoff passes and payouts slip a day', () => {
    const { state, events } = play(ruled(morning(), 'staff-1', { rules: [], fallback: { action: 'run' } }), DAY_MS / 2, ALWAYS);
    expect(state.settlement.batches).toEqual([]);
    expect(decisionsAt(state, 'settlement')).toEqual([expect.objectContaining({ done: 'skip', intended: 'run', mistake: 'slip' })]);
    expect(events.some((e) => e.type === 'payoutsDelayed')).toBe(true);
  });

  it('escalates by a rule, leaving the run to the player before the cutoff', () => {
    const rules: RuleSet = { rules: [{ conditions: [{ signal: 'capturesWaiting', comparison: 'ge', value: 1 }], action: 'escalate' }], fallback: { action: 'run' } };
    const { state } = play(ruled(morning(), 'staff-1', rules), DAY_MS / 2 - 1_000, EXACT);
    expect(state.settlement.batches).toEqual([]);
    expect(openEscalations(state)).toEqual([expect.objectContaining({ station: 'settlement', itemId: batchItemId(1), deadlineDay: 1, deadlineMinute: CUTOFF })]);
    const ran = run(state, 'runSettlement', {}).state;
    expect(ran.settlement.batches.at(-1)?.by).toBe('player');
    expect(openEscalations(ran)).toEqual([]);
  });
});

describe('setting the rules (R48)', () => {
  const s = withStaff(createInitialState(1, P), analyst(), analyst({ id: 'staff-2', role: 'underwriter', name: 'Cal Crane' }));

  it('keeps a sound rule set for a staff member, and refuses what does not fit', () => {
    const set = run(s, 'setRules', { staffId: 'staff-1', rules: CROSS_BORDER_DECLINE });
    expect(rejection(set)).toBeNull();
    expect(rulesOf(set.state, 'staff-1')).toEqual(CROSS_BORDER_DECLINE);
    expect(set.events).toContainEqual({ type: 'rulesSet', staffId: 'staff-1', rules: 1, fallback: 'approve' });
    expect(rulesOf(s, 'staff-1')).toEqual({ rules: [], fallback: { action: 'judgement' } });
    expect(rejection(run(s, 'setRules', { staffId: 'staff-9', rules: CROSS_BORDER_DECLINE }))).toBe('no staff member staff-9');
    // An underwriter's rules test the applications panel's signals, not a payment's.
    expect(rejection(run(s, 'setRules', { staffId: 'staff-2', rules: CROSS_BORDER_DECLINE }))).toBe('rule 1, condition 1, tests a signal the applications station does not show');
    const off = { ...s, onboarding: { ...onboardingOf(s), enabled: false } };
    expect(rejection(run(off, 'setRules', { staffId: 'staff-2', rules: { rules: [], fallback: { action: 'approve' } } }))).toBe('Cal Crane has no queue to work by rules: merchants arrive pre-approved');
    expect(rejection(run(s, 'setRules', { staffId: 'staff-1', rules: { rules: [], fallback: { action: 'fight' } } }))).toBe('the fallback has an action the authorisation station does not offer');
    expect(rejection(run(s, 'setRules', { staffId: 'staff-1', rules: CROSS_BORDER_DECLINE, extra: 1 }))).toBe('rules take a staff id and a rule set');
    expect(rejection(run(s, 'setRules', { staffId: 7, rules: CROSS_BORDER_DECLINE }))).toBe('staff id must be text');
  });

  it('applies a repeated command once, and keeps each decision’s rule as it stood when edited later (R21, R49)', () => {
    const everything: RuleSet = { rules: [{ conditions: [{ signal: 'amount', comparison: 'ge', value: 0 }], action: 'approve' }], fallback: { action: 'decline' } };
    const command = { id: 'rules-once', type: 'setRules', payload: { staffId: 'staff-1', rules: everything } } as Command;
    const once = applyCommand(s, command, P).state;
    const twice = applyCommand(once, command, P);
    expect(twice.state).toBe(once);
    expect(twice.events).toEqual([{ type: 'commandIgnored', id: 'rules-once', reason: 'already applied' }]);
    const worked = play(once, DAY_MS / 2, EXACT).state;
    const edited = run(worked, 'setRules', { staffId: 'staff-1', rules: { rules: [], fallback: { action: 'escalate' } } }).state;
    const old = edited.work.decisions.filter((d) => d.source.kind === 'rule');
    expect(old.length).toBeGreaterThan(0);
    for (const d of old) expect(d.rule).toEqual(everything.rules[0]);
    expect(rulesOf(edited, 'staff-1')).toEqual({ rules: [], fallback: { action: 'escalate' } });
  });

  it('plays the same game from the same seed and commands', () => {
    const inputs: Input[] = [
      { kind: 'tick', ms: 5_000 },
      { kind: 'command', command: { id: 'r1', type: 'setRules', payload: { staffId: 'staff-1', rules: CROSS_BORDER_DECLINE } } as Command },
      ...Array.from({ length: 60 }, (): Input => ({ kind: 'tick', ms: 4_000 })),
    ];
    const hiredGame = (seed: number) => {
      let state = withStaff(createInitialState(seed, P), analyst({ capacity: 10 }));
      for (const input of inputs) state = input.kind === 'tick' ? tick(state, input.ms, P).state : applyCommand(state, input.command, P).state;
      return state;
    };
    expect(hiredGame(7)).toEqual(hiredGame(7));
    expect(hiredGame(7).work.decisions.length).toBeGreaterThan(5);
    // Without staff, the game is the one it always was.
    expect(replay(7, inputs.filter((i) => i.kind === 'tick'), P).work.decisions).toEqual([]);
  });
});
