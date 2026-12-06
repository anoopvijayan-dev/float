// The first-mistake guarantee (R52, P13): when the first hire starts work, their first costly mistake
// comes within 2 business days, of a kind the player's own setup makes possible: “your rule” when a
// rule can cost money, otherwise a slip, or a wrong judgement call when everything is left to them.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import type { Chargeback } from '../../src/sim/disputes.ts';
import type { Payment } from '../../src/sim/payments.ts';
import type { StaffMember } from '../../src/sim/staff/hiring.ts';
import type { RuleSet } from '../../src/sim/staff/rules.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { forceFirstMistake, guaranteeWaits, noteFirstIncident, stageFirstMistakeChargeback, startFirstMistake } from '../../src/sim/story.ts';
import { member } from './bank.fixtures.ts';

const P = PARAMS;
/** No slips and no wrong calls: any mistake the first hire makes is the guarantee's. */
const EXACT: Params = { ...P, work: { ...P.work, slipBaseBps: 0, slipPerSkillBps: 0, judgementBaseBps: 0, judgementPerSkillBps: 0, overloadSlipBps: 0 } };

/** EXACT, at merchants whose every other payment is fraud. */
const FRAUDY: Params = {
  ...EXACT,
  merchants: { ...EXACT.merchants, types: Object.fromEntries(Object.entries(EXACT.merchants.types).map(([k, t]) => [k, { ...t, fraudBps: { minBps: 5_000, maxBps: 5_000 } }])) as Params['merchants']['types'] },
};

let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown, p: Params = P) => applyCommand(s, { id: `st${++ids}`, type, payload } as Command, p);

/**
 * A scripted player: approves every payment, accepts every chargeback and runs settlement each day
 * at 16:00 until hiring unlocks, then hires the first `role` candidate and sets `rules`; then plays on
 * to the cutoff of the third business day after the hire, doing nothing more.
 */
function scripted(seed: number, rules: RuleSet | null, p: Params = P, role = 'paymentsAnalyst'): { state: GameState; hire: StaffMember; events: SimEvent[] } {
  let s = createInitialState(seed, p);
  while (s.staff.unlocked === null) {
    for (const q of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: q.id }, p).state;
    for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id }, p).state;
    if (s.settlement.lastRunDay !== s.clock.day && minuteOfDay(s.clock, p.clock) >= 16 * 60) s = run(s, 'runSettlement', {}, p).state;
    s = tick(s, 1_000, p).state;
  }
  const candidate = s.staff.candidates.find((c) => c.role === role)!;
  s = run(s, 'hire', { candidateId: candidate.id }, p).state;
  const hire = s.staff.members[0];
  if (rules !== null) s = run(s, 'setRules', { staffId: hire.id, rules }, p).state;
  const events: SimEvent[] = [];
  while (s.clock.day <= hire.hiredDay + 2 && s.bank.runEnd === null) {
    const r = tick(s, 1_000, p);
    s = r.state;
    events.push(...r.events);
  }
  return { state: s, hire, events };
}

const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1);

describe('the first hire’s first costly mistake comes within 2 business days (R52, P13)', () => {
  it('with no rules, it is a wrong judgement call: a fraud approved and charged back the next business day', () => {
    for (const seed of SEEDS) {
      const { state, hire, events } = scripted(seed, null, EXACT);
      const f = state.story.firstMistake!;
      expect(f.staffId).toBe(hire.id);
      expect(f.hiredDay).toBe(hire.hiredDay);
      expect(f.status).toBe('met');
      expect(f.incidentDay).toBeLessThanOrEqual(hire.hiredDay + 2);
      const incident = state.incidents.items.find((i) => i.id === f.incidentId)!;
      expect(incident).toMatchObject({ staffId: hire.id, mistake: 'judgement', station: 'authorisation', source: { kind: 'fallback' }, fallback: { action: 'judgement' } });
      const forced = state.work.decisions.find((d) => d.id === f.decisionId)!;
      expect(forced).toMatchObject({ staffId: hire.id, intended: 'judgement', done: 'approve', mistake: 'judgement' });
      // The guarantee's decision is the hire's first, and the cost is its chargeback, the next business day at the open.
      expect(state.work.decisions.find((d) => d.staffId === hire.id)!.id).toBe(forced.id);
      const payment = state.payments.items.find((p) => p.id === forced.itemId) as Payment;
      expect(payment.truth).toEqual({ fraudulent: true, disputed: false });
      const cb = state.disputes.items.find((c) => c.paymentId === payment.id) as Chargeback;
      expect(cb).toMatchObject({ reason: 'fraud', arrivedDay: forced.day + P.incidents.firstMistakeChargebackDays });
      expect(incident.costs[0]).toMatchObject({ cause: 'chargedBack', decisionId: forced.id, chargebackId: cb.id, day: cb.arrivedDay, minute: P.clock.openMinute });
      expect(events).toContainEqual({ type: 'firstMistakeMet', staffId: hire.id, incidentId: incident.id, forced: true });
      // With no slips or wrong calls at these rates, it is the only mistake they make.
      expect(state.work.decisions.filter((d) => d.mistake !== null && d.staffId === hire.id).map((d) => d.id)).toEqual(
        state.work.decisions.filter((d) => d.mistake !== null && d.staffId === hire.id && (d.id === forced.id || (d.done === 'decline' && !state.payments.items.find((p) => p.id === d.itemId)!.truth.fraudulent))).map((d) => d.id),
      );
    }
  });

  it('with a rule that approves, it is “your rule”: the rule did what it said and the payment was fraud', () => {
    const APPROVE: RuleSet = { rules: [], fallback: { action: 'approve' } };
    for (const seed of SEEDS) {
      const { state, hire } = scripted(seed, APPROVE, EXACT);
      const f = state.story.firstMistake!;
      expect(f.status).toBe('met');
      expect(f.incidentDay).toBeLessThanOrEqual(hire.hiredDay + 2);
      const incident = state.incidents.items.find((i) => i.id === f.incidentId)!;
      expect(incident).toMatchObject({ mistake: 'yourRule', fallback: { action: 'approve' } });
      const forced = state.work.decisions.find((d) => d.id === f.decisionId);
      // The guarantee forced it, or a fraud the rule approved came back as fast by itself.
      if (forced !== undefined) expect(forced).toMatchObject({ intended: 'approve', done: 'approve', mistake: 'yourRule' });
    }
  });

  it('with a rule that declines, a genuine payment declined is a “your rule” mistake as it is; a fraud declined is approved by a slip', () => {
    const DECLINE: RuleSet = { rules: [], fallback: { action: 'decline' } };
    const kinds = new Set<string>();
    for (const seed of SEEDS) {
      const { state, hire } = scripted(seed, DECLINE, FRAUDY);
      const f = state.story.firstMistake!;
      expect(f.status).toBe('met');
      expect(f.incidentDay).toBeLessThanOrEqual(hire.hiredDay + 2);
      const incident = state.incidents.items.find((i) => i.id === f.incidentId)!;
      const first = state.work.decisions.find((d) => d.staffId === hire.id)!;
      const genuine = !state.payments.items.find((p) => p.id === first.itemId)!.truth.fraudulent;
      kinds.add(first.mistake as string);
      if (genuine) {
        // Not forced: the rule's false decline is the first costly mistake, at once.
        expect(f.decisionId).toBeNull();
        expect(incident.mistake).toBe('yourRule');
        // Each later false decline by the same rule joins the same incident.
        expect(incident.costs[0]).toMatchObject({ cause: 'falseDecline', decisionId: first.id });
        expect(f.incidentDay).toBe(first.day);
      } else {
        // Forced: the fraud the rule declined is approved by a slip, and charged back the next business day.
        expect(f.decisionId).toBe(first.id);
        expect(first).toMatchObject({ intended: 'decline', done: 'approve', mistake: 'slip' });
        const slip = state.incidents.items.find((i) => i.mistake === 'slip')!;
        expect(slip.costs[0]).toMatchObject({ cause: 'chargedBack', decisionId: first.id, day: first.day + 1 });
        // A false decline later the same day may come first; either way the first incident is within the window.
        expect(['slip', 'yourRule']).toContain(incident.mistake);
      }
    }
    expect([...kinds].sort()).toEqual(['slip', 'yourRule']);
  });

  it('with a settlement analyst whose rule runs the batch, it is a slip: the batch is left unrun and the payouts are delayed', () => {
    const RUN: RuleSet = { rules: [], fallback: { action: 'run' } };
    for (const seed of [1, 2, 3]) {
      const { state, hire } = scripted(seed, RUN, EXACT, 'settlementAnalyst');
      const f = state.story.firstMistake!;
      expect(f.status).toBe('met');
      expect(f.incidentDay).toBeLessThanOrEqual(hire.hiredDay + 2);
      const incident = state.incidents.items.find((i) => i.id === f.incidentId)!;
      expect(incident).toMatchObject({ mistake: 'slip', station: 'settlement' });
      expect(incident.costs[0]).toMatchObject({ cause: 'payoutsDelayed', decisionId: f.decisionId });
      expect(state.work.decisions.find((d) => d.id === f.decisionId)).toMatchObject({ intended: 'run', done: 'skip', mistake: 'slip' });
    }
  });

  it('with a disputes analyst, whatever the setup, a chargeback the evidence would win is accepted within the window', () => {
    const setups: [RuleSet | null, string, string][] = [
      [null, 'judgement', 'judgement'],
      [{ rules: [], fallback: { action: 'accept' } }, 'accept', 'yourRule'],
      [{ rules: [], fallback: { action: 'fight' } }, 'fight', 'slip'],
    ];
    for (const [rules, intended, kind] of setups) {
      for (const seed of SEEDS) {
        const { state, hire } = scripted(seed, rules, EXACT, 'disputesAnalyst');
        const f = state.story.firstMistake!;
        expect(f.status, `seed ${seed}, ${intended}`).toBe('met');
        expect(f.incidentDay! - hire.hiredDay).toBeLessThanOrEqual(2);
        const incident = state.incidents.items.find((i) => i.id === f.incidentId)!;
        expect(incident).toMatchObject({ staffId: hire.id, station: 'disputes', mistake: kind });
        const forced = state.work.decisions.find((d) => d.id === f.decisionId)!;
        expect(forced).toMatchObject({ staffId: hire.id, intended, done: 'accept', mistake: kind });
        const cb = state.disputes.items.find((c) => c.id === forced.itemId)!;
        expect(incident.costs[0]).toMatchObject({ cause: 'chargebackAccepted', decisionId: forced.id, chargebackId: cb.id, amount: cb.amount + cb.fee });
        // The chargeback keeps every rule P3 sets: never fraud on a genuine payment, never the day of approval, never past the window.
        const payment = state.payments.items.find((p) => p.id === cb.paymentId)!;
        expect(cb.reason === 'fraud').toBe(payment.truth.fraudulent);
        expect(cb.arrivedDay).toBeGreaterThan(payment.decision!.day);
        expect(cb.arrivedDay - payment.decision!.day).toBeLessThanOrEqual(P.disputes.windowDays);
      }
    }
  });

  it('applies only to the first hire, and once met, mistakes come only at their rates', () => {
    const { state, hire } = scripted(4, null, EXACT);
    expect(state.story.firstMistake!.staffId).toBe(hire.id);
    const second = state.staff.candidates.find((c) => c.role === 'disputesAnalyst')!;
    const after = run(state, 'hire', { candidateId: second.id }, EXACT).state;
    expect(after.story).toBe(state.story);
    expect(guaranteeWaits(after, second.id)).toBe(false);
    expect(guaranteeWaits(after, hire.id)).toBe(false);
    // Played on at EXACT rates, the first hire makes no more judgement mistakes.
    let s = after;
    for (let n = 0; n < 60; n++) s = tick(s, 1_000, EXACT).state;
    const forcedId = s.story.firstMistake!.decisionId;
    expect(s.work.decisions.filter((d) => d.mistake === 'judgement' && d.id !== forcedId)).toEqual([]);
  });
});

/** A state on day 3 whose guarantee waits for staff-1, a payments analyst. */
function waiting(): GameState {
  const base = createInitialState(1, P);
  const hire = member({ id: 'staff-1', hiredDay: 3 });
  const s: GameState = { ...base, clock: { day: 3, msIntoDay: 1_000 }, staff: { ...base.staff, members: [hire] } };
  return startFirstMistake(s, hire);
}

const pendingPayment = (s: GameState, fraudulent: boolean): GameState => {
  const p = { ...s.payments.scheduled[0], status: 'pending', truth: { fraudulent, disputed: false } } as Payment;
  return { ...s, payments: { ...s.payments, items: [p] } };
};

const chargeback = (reason: Chargeback['reason'], available: Chargeback['available']): Chargeback =>
  ({ id: 'cb-1', paymentId: 'pay-1', merchantId: 'm1', reason, amount: 1_000, fee: 2_000, status: 'open', heldBy: 'staff-1', available, deadlineDay: 6 }) as unknown as Chargeback;

describe('what the guarantee makes of an item (R52)', () => {
  const hire = member({ id: 'staff-1', hiredDay: 3 });

  it('starts once, with the first hire, waiting', () => {
    const s = waiting();
    expect(s.story.firstMistake).toEqual({ staffId: 'staff-1', hiredDay: 3, status: 'waiting', decisionId: null, incidentId: null, incidentDay: null });
    expect(startFirstMistake(s, member({ id: 'staff-2' }))).toBe(s);
    expect(guaranteeWaits(s, 'staff-1')).toBe(true);
    expect(guaranteeWaits(s, 'staff-2')).toBe(false);
  });

  it('turns a payment a rule approves into fraud, and leaves its signals alone', () => {
    const s = pendingPayment(waiting(), false);
    const id = s.payments.items[0].id;
    const forced = forceFirstMistake(s, hire, 'authorisation', id, 'approve', P)!;
    expect(forced.done).toBe('approve');
    expect(forced.state.payments.items[0]).toEqual({ ...s.payments.items[0], truth: { fraudulent: true, disputed: false } });
    // Judgement: the same, approved as a wrong call.
    expect(forceFirstMistake(s, hire, 'authorisation', id, 'judgement', P)!.done).toBe('approve');
  });

  it('leaves a genuine payment a rule declines (already a costly false decline), and has a declined fraud approved', () => {
    const genuine = pendingPayment(waiting(), false);
    expect(forceFirstMistake(genuine, hire, 'authorisation', genuine.payments.items[0].id, 'decline', P)).toBeNull();
    const fraud = pendingPayment(waiting(), true);
    const forced = forceFirstMistake(fraud, hire, 'authorisation', fraud.payments.items[0].id, 'decline', P)!;
    expect(forced.done).toBe('approve');
    expect(forced.state.payments.items[0].truth).toEqual({ fraudulent: true, disputed: false });
  });

  it('never forces an escalation, another member’s item, or once the guarantee no longer waits', () => {
    const s = pendingPayment(waiting(), false);
    const id = s.payments.items[0].id;
    expect(forceFirstMistake(s, hire, 'authorisation', id, 'escalate', P)).toBeNull();
    expect(forceFirstMistake(s, member({ id: 'staff-2' }), 'authorisation', id, 'approve', P)).toBeNull();
    const forcedAlready = { ...s, story: { firstMistake: { ...s.story.firstMistake!, status: 'forced' as const } } };
    expect(forceFirstMistake(forcedAlready, hire, 'authorisation', id, 'approve', P)).toBeNull();
    expect(forceFirstMistake(s, hire, 'authorisation', 'pay-none', 'approve', P)).toBeNull();
  });

  it('gives a chargeback the fewest pieces of evidence that make it worth fighting, then has it accepted', () => {
    const s0 = waiting();
    const at = (c: Chargeback) => ({ ...s0, disputes: { ...s0.disputes, items: [c] } });
    // Goods not received: 10% alone, 70% with proof of delivery, so that one piece is enough.
    const gnr = forceFirstMistake(at(chargeback('goodsNotReceived', [])), hire, 'disputes', 'cb-1', 'accept', P)!;
    expect(gnr.done).toBe('accept');
    expect(gnr.state.disputes.items[0].available).toEqual(['proofOfDelivery']);
    // Already winnable: left as it is.
    const won = forceFirstMistake(at(chargeback('duplicate', ['transactionRecords'])), hire, 'disputes', 'cb-1', 'fight', P)!;
    expect(won.done).toBe('accept');
    expect(won.state.disputes.items[0].available).toEqual(['transactionRecords']);
    // Credit not processed: 10% alone; refund records add 50% and reach 60% on their own.
    expect(forceFirstMistake(at(chargeback('creditNotProcessed', ['cardholderCorrespondence'])), hire, 'disputes', 'cb-1', 'judgement', P)!.state.disputes.items[0].available).toEqual([
      'refundRecords',
      'cardholderCorrespondence',
    ]);
    // Fraud without a 3-D Secure result can reach only 40%: nothing the merchant could supply would win it.
    expect(forceFirstMistake(at(chargeback('fraud', [])), hire, 'disputes', 'cb-1', 'accept', P)).toBeNull();
    // With a lower bar, the two best pieces against fraud reach it: 5% + 15% + 15% = 35%.
    const low: Params = { ...P, work: { ...P.work, fightFromBps: 3_500 } };
    expect(forceFirstMistake(at(chargeback('fraud', [])), hire, 'disputes', 'cb-1', 'accept', low)!.state.disputes.items[0].available).toEqual(['proofOfDelivery', 'cardholderCorrespondence']);
    const justShort: Params = { ...P, work: { ...P.work, fightFromBps: 4_001 } };
    expect(forceFirstMistake(at(chargeback('fraud', [])), hire, 'disputes', 'cb-1', 'accept', justShort)).toBeNull();
    const exactly: Params = { ...P, work: { ...P.work, fightFromBps: 4_000 } };
    expect(forceFirstMistake(at(chargeback('fraud', [])), hire, 'disputes', 'cb-1', 'accept', exactly)!.state.disputes.items[0].available).toEqual([
      'proofOfDelivery',
      'transactionRecords',
      'cardholderCorrespondence',
    ]);
  });

  it('leaves a day’s batch unrun only when captures wait for it', () => {
    const s = waiting();
    expect(forceFirstMistake(s, hire, 'settlement', 'settlement-day-3', 'run', P)).toBeNull();
    const captured = { ...pendingPayment(s, false) };
    const withCapture = { ...captured, payments: { ...captured.payments, items: [{ ...captured.payments.items[0], status: 'captured' as const, capturePostingId: 'p1' }] } };
    expect(forceFirstMistake(withCapture, hire, 'settlement', 'settlement-day-3', 'run', P)).toEqual({ state: withCapture, done: 'skip' });
  });

  it('is met by the first incident raised in the first hire’s name, not another’s', () => {
    const s0 = waiting();
    const incident = { id: 'inc-1', staffId: 'staff-1', day: 4 } as unknown as GameState['incidents']['items'][number];
    const s = { ...s0, incidents: { ...s0.incidents, items: [incident] } };
    expect(noteFirstIncident(s, [{ type: 'incidentRaised', incidentId: 'inc-1', staffId: 'staff-2' }]).state).toBe(s);
    expect(noteFirstIncident(s, [{ type: 'incidentCostAdded', incidentId: 'inc-1', staffId: 'staff-1' }]).state).toBe(s);
    const met = noteFirstIncident(s, [{ type: 'incidentRaised', incidentId: 'inc-1', staffId: 'staff-1' }]);
    expect(met.state.story.firstMistake).toEqual({ staffId: 'staff-1', hiredDay: 3, status: 'met', decisionId: null, incidentId: 'inc-1', incidentDay: 4 });
    expect(met.events).toEqual([{ type: 'firstMistakeMet', staffId: 'staff-1', incidentId: 'inc-1', forced: false }]);
    // Met once: a later incident changes nothing.
    expect(noteFirstIncident(met.state, [{ type: 'incidentRaised', incidentId: 'inc-2', staffId: 'staff-1' }]).state).toBe(met.state);
  });
});

describe('a chargeback staged for a disputes analyst first hire (R52)', () => {
  const analyst = member({ id: 'staff-1', role: 'disputesAnalyst', hiredDay: 3, capacity: 10 });
  const DAY = 5;

  /** Day 5's open; the guarantee waits for staff-1, a disputes analyst; payments captured as given. */
  function at(captured: { id: string; day: number; fraudulent?: boolean; disputed?: boolean }[], over: Partial<GameState> = {}): GameState {
    const base = createInitialState(1, P);
    const template = base.payments.scheduled[0];
    const items = captured.map(
      (c) => ({ ...template, id: c.id, status: 'captured', capturePostingId: `p-${c.id}`, truth: { fraudulent: c.fraudulent ?? false, disputed: c.disputed ?? false }, decision: { action: 'approve', by: 'player', day: c.day, minute: 600 } }) as unknown as Payment,
    );
    const s: GameState = { ...base, clock: { day: DAY, msIntoDay: 0 }, staff: { ...base.staff, members: [analyst] }, payments: { ...base.payments, items }, ...over };
    return startFirstMistake(s, analyst);
  }

  // The non-fraud reason with the most weight: goods not received (4 of 10).
  const staged = (paymentId: string) => ({ paymentId, reason: 'goodsNotReceived', approvedDay: expect.any(Number), arrivalDay: DAY });

  it('brings the newest genuine capture’s chargeback to today’s open, marking it disputed', () => {
    const s = at([
      { id: 'pay-1', day: 3 },
      { id: 'pay-2', day: 4 },
    ]);
    const next = stageFirstMistakeChargeback(s, DAY, P);
    expect(next.disputes.scheduled).toEqual([{ paymentId: 'pay-2', reason: 'goodsNotReceived', approvedDay: 4, arrivalDay: DAY }]);
    expect(next.payments.items.map((p) => p.truth)).toEqual([
      { fraudulent: false, disputed: false },
      { fraudulent: false, disputed: true },
    ]);
  });

  it('moves a chargeback already to come on a genuine payment forward, keeping its reason', () => {
    const s0 = at([{ id: 'pay-1', day: 4, disputed: true }]);
    const s = { ...s0, disputes: { ...s0.disputes, scheduled: [{ paymentId: 'pay-1', reason: 'duplicate' as const, approvedDay: 4, arrivalDay: 9 }] } };
    expect(stageFirstMistakeChargeback(s, DAY, P).disputes.scheduled).toEqual([{ paymentId: 'pay-1', reason: 'duplicate', approvedDay: 4, arrivalDay: DAY }]);
  });

  it('passes over fraud, today’s approvals, payments past the window, refunded or refunding, and those already charged back', () => {
    const window = P.disputes.windowDays;
    const s0 = at([
      { id: 'pay-ok', day: DAY - window },
      { id: 'pay-old', day: DAY - window - 1 },
      { id: 'pay-fraud', day: 4, fraudulent: true },
      { id: 'pay-today', day: DAY },
      { id: 'pay-refunding', day: 4 },
      { id: 'pay-refunded', day: 4 },
      { id: 'pay-charged', day: 4 },
    ]);
    const s: GameState = {
      ...s0,
      refunds: { ...s0.refunds, scheduled: [{ paymentId: 'pay-refunding', approvedDay: 4, refundDay: 7 }], items: [{ paymentId: 'pay-refunded' } as unknown as GameState['refunds']['items'][number]] },
      disputes: { ...s0.disputes, items: [{ ...chargeback('duplicate', []), paymentId: 'pay-charged', status: 'accepted' }] },
    };
    expect(stageFirstMistakeChargeback(s, DAY, P).disputes.scheduled).toEqual([staged('pay-ok')]);
    // With the oldest one inside the window gone too, nothing can be staged.
    const none = { ...s, payments: { ...s.payments, items: s.payments.items.filter((p) => p.id !== 'pay-ok') } };
    expect(stageFirstMistakeChargeback(none, DAY, P)).toBe(none);
  });

  it('stages nothing when a chargeback the analyst could get wrong already waits, or arrives today', () => {
    const s = at([{ id: 'pay-1', day: 4 }]);
    const withOpen = (c: Chargeback): GameState => ({ ...s, disputes: { ...s.disputes, items: [{ ...c, paymentId: 'pay-other' }] } });
    // A winnable one, held by them or waiting to be handed to them: nothing staged.
    const winnable = withOpen({ ...chargeback('goodsNotReceived', []), deadlineDay: DAY });
    expect(stageFirstMistakeChargeback(winnable, DAY, P)).toBe(winnable);
    const forThem = withOpen({ ...chargeback('goodsNotReceived', []), heldBy: 'player' });
    expect(stageFirstMistakeChargeback(forThem, DAY, P)).toBe(forThem);
    // An unwinnable fraud, one already fought, one past its deadline, one escalated to the player, or another analyst's: staged.
    expect(stageFirstMistakeChargeback(withOpen(chargeback('fraud', [])), DAY, P).disputes.scheduled).toEqual([staged('pay-1')]);
    expect(stageFirstMistakeChargeback(withOpen({ ...chargeback('goodsNotReceived', []), status: 'fighting' }), DAY, P).disputes.scheduled).toEqual([staged('pay-1')]);
    expect(stageFirstMistakeChargeback(withOpen({ ...chargeback('goodsNotReceived', []), deadlineDay: DAY - 1 }), DAY, P).disputes.scheduled).toEqual([staged('pay-1')]);
    expect(stageFirstMistakeChargeback(withOpen({ ...chargeback('goodsNotReceived', []), heldBy: 'staff-2' }), DAY, P).disputes.scheduled).toEqual([staged('pay-1')]);
    const escalated = withOpen({ ...chargeback('goodsNotReceived', []), heldBy: 'player' });
    const esc = { ...escalated, work: { ...escalated.work, escalations: [{ itemId: 'cb-1' } as unknown as GameState['work']['escalations'][number]] } };
    expect(stageFirstMistakeChargeback(esc, DAY, P).disputes.scheduled).toEqual([staged('pay-1')]);
  });

  it('stages nothing when one is already due today, even a fraud on an authenticated payment', () => {
    const s0 = at([{ id: 'pay-1', day: 4 }, { id: 'pay-2', day: 4 }]);
    const due = { ...s0, disputes: { ...s0.disputes, scheduled: [{ paymentId: 'pay-2', reason: 'creditNotProcessed' as const, approvedDay: 4, arrivalDay: DAY }] } };
    expect(stageFirstMistakeChargeback(due, DAY, P)).toBe(due);
    // A fraud due today on a payment without 3-D Secure cannot be won: one more is staged.
    const items = s0.payments.items.map((p) => (p.id === 'pay-2' ? { ...p, truth: { fraudulent: true, disputed: false }, signals: { ...p.signals, threeDs: 'notAttempted' } } : p)) as Payment[];
    const fraudDue = { ...s0, payments: { ...s0.payments, items }, disputes: { ...s0.disputes, scheduled: [{ paymentId: 'pay-2', reason: 'fraud' as const, approvedDay: 4, arrivalDay: DAY }] } };
    expect(stageFirstMistakeChargeback(fraudDue, DAY, P).disputes.scheduled).toEqual([{ paymentId: 'pay-2', reason: 'fraud', approvedDay: 4, arrivalDay: DAY }, staged('pay-1')]);
    const authenticated = { ...fraudDue, payments: { ...fraudDue.payments, items: items.map((p) => (p.id === 'pay-2' ? { ...p, signals: { ...p.signals, threeDs: 'authenticated' } } : p)) as Payment[] } };
    expect(stageFirstMistakeChargeback(authenticated, DAY, P)).toBe(authenticated);
  });

  it('stages nothing unless the guarantee waits for a disputes analyst at work', () => {
    const s = at([{ id: 'pay-1', day: 4 }]);
    const met = { ...s, story: { firstMistake: { ...s.story.firstMistake!, status: 'met' as const } } };
    expect(stageFirstMistakeChargeback(met, DAY, P)).toBe(met);
    const forced = { ...s, story: { firstMistake: { ...s.story.firstMistake!, status: 'forced' as const } } };
    expect(stageFirstMistakeChargeback(forced, DAY, P)).toBe(forced);
    const payments = { ...s, staff: { ...s.staff, members: [{ ...analyst, role: 'paymentsAnalyst' as const }] } };
    expect(stageFirstMistakeChargeback(payments, DAY, P)).toBe(payments);
    const benched = { ...s, incidents: { ...s.incidents, benched: ['staff-1' as const] } };
    expect(stageFirstMistakeChargeback(benched, DAY, P)).toBe(benched);
    const gone = { ...s, staff: { ...s.staff, members: [] } };
    expect(stageFirstMistakeChargeback(gone, DAY, P)).toBe(gone);
    expect(stageFirstMistakeChargeback(createInitialState(1, P), DAY, P).disputes.scheduled).toEqual([]);
  });
});
