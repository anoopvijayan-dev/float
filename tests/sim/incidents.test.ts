// Incidents (R53): a staff decision that later costs money raises an incident that traces the cost to
// the decision, the staff member, the rule or slip behind it, and the ledger postings, and the player
// can respond: edit the rule, coach them, move them, take the queue back, hire more help, let them go.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params, type WorkParams } from '../../src/params/params.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import type { Chargeback } from '../../src/sim/disputes.ts';
import { balance } from '../../src/sim/ledger.ts';
import { decisionOutlook, findMerchant, type Payment } from '../../src/sim/payments.ts';
import type { StaffMember } from '../../src/sim/staff/hiring.ts';
import { finalPay, incidentParamsErrors, incidentTotals, noteIncidents, openIncidents, type Incident } from '../../src/sim/staff/incidents.ts';
import type { RuleSet } from '../../src/sim/staff/rules.ts';
import { bestWinBps } from '../../src/sim/staff/stations/disputes.ts';
import { setRules, type StaffDecision } from '../../src/sim/staff/work.ts';
import { onboardingOf } from '../../src/sim/onboarding.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { holderText } from '../../src/ui/panels/disputes.ts';
import { member } from './bank.fixtures.ts';

const P = PARAMS;
const DAY_MS = P.clock.realMsPerBusinessDay;
const withWork = (p: Params, over: Partial<WorkParams>): Params => ({ ...p, work: { ...p.work, ...over } });
/** Merchants whose every other payment is fraud, so costly decisions come quickly. */
const fraudy = (p: Params): Params => ({
  ...p,
  merchants: { ...p.merchants, types: Object.fromEntries(Object.entries(p.merchants.types).map(([k, t]) => [k, { ...t, fraudBps: { minBps: 5_000, maxBps: 5_000 } }])) as Params['merchants']['types'] },
});
/** No slips and no wrong calls. */
const EXACT = withWork(fraudy(P), { slipBaseBps: 0, slipPerSkillBps: 0, judgementBaseBps: 0, judgementPerSkillBps: 0, overloadSlipBps: 0 });
/** Every rule slips. */
const ALWAYS = withWork(fraudy(P), { slipBaseBps: 10_000, slipPerSkillBps: 0, maxSlipBps: 10_000, judgementBaseBps: 10_000, judgementPerSkillBps: 0 });

const staffer = (over: Partial<StaffMember> = {}): StaffMember => member({ id: 'staff-1', role: 'paymentsAnalyst', skill: 3, capacity: 100, salaryPence: 60_000, ...over });
const withStaff = (s: GameState, ...members: StaffMember[]): GameState => ({ ...s, staff: { ...s.staff, members: [...s.staff.members, ...members] } });
const ruled = (s: GameState, staffId: `staff-${number}`, ruleSet: RuleSet, p: Params = P): GameState => setRules(s, staffId, ruleSet, { day: s.clock.day, minute: minuteOfDay(s.clock, p.clock) }).state;

let ids = 0;
function run(s: GameState, type: Command['type'], payload: unknown, p: Params = P): { state: GameState; events: readonly SimEvent[] } {
  return applyCommand(s, { id: `in${++ids}`, type, payload } as Command, p);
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

const paymentOf = (s: GameState, id: string) => s.payments.items.find((p) => p.id === id) as Payment;
const chargebackOf = (s: GameState, id: string) => s.disputes.items.find((c) => c.id === id) as Chargeback;
const incidentsOf = (s: GameState, staffId = 'staff-1') => s.incidents.items.filter((i) => i.staffId === staffId);

const CROSS_BORDER_DECLINE: RuleSet = { rules: [{ conditions: [{ signal: 'crossBorder', comparison: 'eq', value: 'yes' }], action: 'decline' }], fallback: { action: 'approve' } };
const ACCEPT_ALL: RuleSet = { rules: [], fallback: { action: 'accept' } };

/** A payments analyst on CROSS_BORDER_DECLINE with no slips, at fraudy merchants, a whole day worked. No guarantee: they were not hired by command. */
function crossBorderDay(seed: number): GameState {
  const s0 = ruled(withStaff(createInitialState(seed, EXACT), staffer()), 'staff-1', CROSS_BORDER_DECLINE, EXACT);
  return play(s0, DAY_MS - 1, EXACT).state;
}

describe('incidents trace a staff decision’s cost (R53)', () => {
  it('raises one incident for a rule’s false declines, each traced to its decision, with the margin forgone and no posting', () => {
    let seen = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = crossBorderDay(seed);
      const costly = s.work.decisions.filter((d) => d.done === 'decline' && !paymentOf(s, d.itemId).truth.fraudulent);
      const declines = incidentsOf(s).filter((i) => i.source?.kind === 'rule');
      if (costly.length === 0) {
        expect(declines).toEqual([]);
        continue;
      }
      seen += costly.length;
      // One open incident for the rule: every false decline it made joins it.
      expect(declines).toHaveLength(1);
      const [incident] = declines;
      expect(incident).toMatchObject({ staffId: 'staff-1', station: 'authorisation', mistake: 'yourRule', source: { kind: 'rule', index: 0 }, rule: CROSS_BORDER_DECLINE.rules[0], fallback: null, status: 'open', response: null });
      expect(incident.costs.map((c) => c.decisionId)).toEqual(costly.map((d) => d.id));
      for (const [i, cost] of incident.costs.entries()) {
        const p = paymentOf(s, costly[i].itemId);
        expect(cost).toEqual({
          cause: 'falseDecline',
          decisionId: costly[i].id,
          paymentId: p.id,
          chargebackId: null,
          settlementDay: null,
          day: costly[i].day,
          minute: costly[i].minute,
          amount: decisionOutlook(p, findMerchant(s, p.merchantId), EXACT).approveEarns,
          fromCash: null,
          postingIds: [],
        });
        expect(cost.amount).toBeGreaterThan(0);
      }
      expect(incident.day).toBe(costly[0].day);
      expect(incident.minute).toBe(costly[0].minute);
      expect(incidentTotals(incident)).toEqual({ lost: 0, fromCash: 0, forgone: incident.costs.reduce((n, c) => n + c.amount, 0), delayed: 0 });
      // A fraud the rule declined cost nothing, so it is in no incident.
      const fine = s.work.decisions.filter((d) => d.done === 'decline' && paymentOf(s, d.itemId).truth.fraudulent).map((d) => d.id);
      expect(incident.costs.some((c) => fine.includes(c.decisionId as string))).toBe(false);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('raises an incident when a payment staff approved by mistake is charged back, and follows its recovery', () => {
    const s1 = crossBorderDay(1);
    // The fallback approved fraud: a costly “your rule” decision, charged back on a later day.
    const fraudApproved = s1.work.decisions.filter((d) => d.done === 'approve' && paymentOf(s1, d.itemId).truth.fraudulent);
    expect(fraudApproved.length).toBeGreaterThan(0);
    expect(incidentsOf(s1).some((i) => i.source?.kind === 'fallback')).toBe(false);
    // Take the queue back so the analyst decides nothing more, and play on until the first chargeback arrives.
    let s: GameState = { ...s1, incidents: { ...s1.incidents, benched: ['staff-1'] } };
    let events: SimEvent[] = [];
    for (let n = 0; n < 8 * 60 && s.disputes.items.length === 0; n++) {
      const r = tick(s, 1_000, EXACT);
      s = r.state;
      events = [...r.events];
    }
    const cb = s.disputes.items[0];
    const decision = s.work.decisions.find((d) => d.itemId === cb.paymentId)!;
    expect(decision.mistake).toBe('yourRule');
    const incident = incidentsOf(s).find((i) => i.source?.kind === 'fallback')!;
    expect(incident).toMatchObject({ mistake: 'yourRule', source: { kind: 'fallback' }, rule: null, fallback: { action: 'approve' }, status: 'open', day: cb.arrivedDay, minute: P.clock.openMinute });
    expect(incident.costs).toEqual([
      { cause: 'chargedBack', decisionId: decision.id, paymentId: cb.paymentId, chargebackId: cb.id, settlementDay: null, day: cb.arrivedDay, minute: P.clock.openMinute, amount: cb.amount + cb.fee, fromCash: cb.amount + cb.fee, postingIds: [cb.debitPostingId] },
    ]);
    expect(events).toContainEqual({ type: 'incidentRaised', incidentId: incident.id, staffId: 'staff-1', mistake: 'yourRule', cause: 'chargedBack', amount: cb.amount + cb.fee });
    // The player accepts it: the waterfall's posting joins the trace, and what stays out of cash is the recovery's share.
    const accepted = run(s, 'acceptChargeback', { chargebackId: cb.id }, EXACT).state;
    const moved = tick(accepted, 1_000, EXACT).state;
    const recovery = chargebackOf(moved, cb.id).recovery!;
    const traced = moved.incidents.items.find((i) => i.id === incident.id)!.costs[0];
    expect(traced.fromCash).toBe(recovery.fromCash);
    expect(traced.postingIds).toEqual(recovery.postingId === null ? [cb.debitPostingId] : [cb.debitPostingId, recovery.postingId]);
  });

  it('counts a won fight back into the trace: only the fee stays out of cash', () => {
    const s1 = crossBorderDay(1);
    let s: GameState = { ...s1, incidents: { ...s1.incidents, benched: ['staff-1'] } };
    while (s.disputes.items.length === 0) s = tick(s, 1_000, EXACT).state;
    const cb = s.disputes.items[0];
    const id = incidentsOf(s).find((i) => i.source?.kind === 'fallback')!.id;
    const won = noteIncidents(s, [{ type: 'chargebackWon', chargebackId: cb.id, amountReturned: cb.amount, postingId: 'p-won' }], P).state;
    expect(won.incidents.items.find((i) => i.id === id)!.costs[0]).toMatchObject({ fromCash: cb.fee, postingIds: [cb.debitPostingId, 'p-won'] });
  });

  it('never raises an incident for a decision that was not a mistake, nor for the player’s own decisions', () => {
    // The player approves everything for two days at fraudy merchants: chargebacks come, but no staff decided them.
    let s = createInitialState(3, fraudy(P));
    for (let ms = 0; ms < 3 * DAY_MS; ms += 1_000) {
      for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: p.id }, fraudy(P)).state;
      s = tick(s, 1_000, fraudy(P)).state;
    }
    expect(s.disputes.items.length).toBeGreaterThan(0);
    expect(s.incidents.items).toEqual([]);
    // A staff approval that was right (a genuine payment) raises nothing when it is later disputed.
    const genuine = crossBorderDay(2);
    const right = genuine.work.decisions.filter((d) => d.mistake === null).map((d) => d.id);
    expect(genuine.incidents.items.flatMap((i) => i.costs).some((c) => right.includes(c.decisionId as string))).toBe(false);
  });

  it('raises an incident for a winnable chargeback a disputes analyst’s rule accepted, with the debit and the recovery', () => {
    let found = 0;
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      // The player approves day 1's payments; a disputes analyst who accepts everything handles the chargebacks.
      let s = createInitialState(seed, EXACT);
      for (let ms = 0; ms < DAY_MS - 1_000; ms += 1_000) {
        for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: p.id }, EXACT).state;
        s = tick(s, 1_000, EXACT).state;
      }
      s = ruled(withStaff(s, staffer({ role: 'disputesAnalyst', capacity: 50 })), 'staff-1', ACCEPT_ALL, EXACT);
      s = play(s, 3 * DAY_MS, EXACT).state;
      const accepted = s.disputes.items.filter((c) => c.response?.by === 'staff-1');
      for (const c of accepted) {
        const winnable = bestWinBps(c, EXACT) >= EXACT.work.fightFromBps;
        const decision = s.work.decisions.find((d) => d.itemId === c.id)!;
        expect(decision.mistake).toBe(winnable ? 'yourRule' : null);
        const cost = s.incidents.items.flatMap((i) => i.costs).find((x) => x.chargebackId === c.id && x.cause === 'chargebackAccepted');
        if (!winnable) {
          expect(cost).toBeUndefined();
          continue;
        }
        found += 1;
        expect(cost).toEqual({
          cause: 'chargebackAccepted',
          decisionId: decision.id,
          paymentId: c.paymentId,
          chargebackId: c.id,
          settlementDay: null,
          day: c.recovery!.day,
          minute: c.recovery!.minute,
          amount: c.amount + c.fee,
          fromCash: c.recovery!.fromCash,
          postingIds: c.recovery!.postingId === null ? [c.debitPostingId] : [c.debitPostingId, c.recovery!.postingId],
        });
      }
    }
    expect(found).toBeGreaterThan(0);
  });

  it('raises a slip for a chargeback a staff member held past its deadline, with no decision behind it', () => {
    let s = createInitialState(1, EXACT);
    for (let ms = 0; ms < DAY_MS - 1_000; ms += 1_000) {
      for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: p.id }, EXACT).state;
      s = tick(s, 1_000, EXACT).state;
    }
    // A disputes analyst who can work nothing: every chargeback they are given passes its deadline.
    s = withStaff(s, staffer({ role: 'disputesAnalyst', capacity: 0 }));
    s = play(s, 6 * DAY_MS, EXACT).state;
    const lost = s.disputes.items.filter((c) => c.status === 'lostByDefault');
    expect(lost.length).toBeGreaterThan(0);
    const incident = incidentsOf(s).find((i) => i.costs.some((c) => c.cause === 'deadlineMissed'))!;
    expect(incident).toMatchObject({ mistake: 'slip', station: 'disputes', source: null, rule: null, fallback: null });
    expect(incident.costs.map((c) => c.chargebackId)).toEqual(lost.map((c) => c.id));
    for (const [i, cost] of incident.costs.entries()) {
      const c = lost[i];
      expect(cost).toMatchObject({ cause: 'deadlineMissed', decisionId: null, day: c.deadlineDay, minute: P.clock.cutoffMinute, amount: c.amount + c.fee, fromCash: c.recovery!.fromCash });
    }
    // The slips all join one open incident, and a closed one is not joined: the next cost opens another.
    expect(incidentsOf(s)).toHaveLength(1);
  });

  it('raises an incident for a batch a settlement analyst left unrun, with the payouts it delayed', () => {
    let s = createInitialState(1, ALWAYS);
    for (let ms = 0; ms < DAY_MS / 2; ms += 1_000) {
      for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: p.id }, ALWAYS).state;
      s = tick(s, 1_000, ALWAYS).state;
    }
    s = withStaff(s, staffer({ role: 'settlementAnalyst', capacity: 1 }));
    s = ruled(s, 'staff-1', { rules: [], fallback: { action: 'run' } }, ALWAYS);
    const r = play(s, DAY_MS / 2, ALWAYS);
    s = r.state;
    const decision = s.work.decisions.find((d) => d.station === 'settlement')!;
    expect(decision).toMatchObject({ done: 'skip', mistake: 'slip' });
    const missed = s.settlement.missed[0];
    expect(missed.day).toBe(1);
    const [incident] = incidentsOf(s);
    expect(incident).toMatchObject({ mistake: 'slip', station: 'settlement', source: { kind: 'fallback' }, fallback: { action: 'run' } });
    expect(incident.costs).toEqual([
      { cause: 'payoutsDelayed', decisionId: decision.id, paymentId: null, chargebackId: null, settlementDay: 1, day: 1, minute: P.clock.cutoffMinute, amount: missed.total, fromCash: null, postingIds: [] },
    ]);
    expect(incidentTotals(incident)).toEqual({ lost: 0, fromCash: 0, forgone: 0, delayed: missed.total });
  });
});

describe('how costs group into incidents (R53)', () => {
  const skip = (day: number, n: number, over: Partial<StaffDecision> = {}): StaffDecision => ({
    id: `dec-${n}`,
    staffId: 'staff-1',
    station: 'settlement',
    itemId: `settlement-day-${day}`,
    day,
    minute: 960,
    source: { kind: 'fallback' },
    rule: null,
    fallback: { action: 'run' },
    intended: 'run',
    done: 'skip',
    mistake: 'slip',
    errorBps: 800,
    queue: 1,
    capacity: 1,
    ...over,
  });
  const delayed = (day: number, total = 1_000) => ({ type: 'payoutsDelayed', day, earliestPayoutDay: day + 2, merchants: [], total });
  const at = (decisions: StaffDecision[]): GameState => {
    const s = withStaff(createInitialState(1, P), staffer({ role: 'settlementAnalyst' }));
    return { ...s, work: { ...s.work, decisions } };
  };

  it('joins a cost to the open incident of the same member and kind, and opens another once that one is closed', () => {
    const s = at([skip(1, 1), skip(2, 2), skip(3, 3)]);
    const one = noteIncidents(s, [delayed(1)], P);
    expect(one.events).toEqual([{ type: 'incidentRaised', incidentId: 'inc-1', staffId: 'staff-1', mistake: 'slip', cause: 'payoutsDelayed', amount: 1_000 }]);
    const two = noteIncidents(one.state, [delayed(2, 2_000)], P);
    expect(two.events).toEqual([{ type: 'incidentCostAdded', incidentId: 'inc-1', cause: 'payoutsDelayed', amount: 2_000 }]);
    expect(two.state.incidents.items).toHaveLength(1);
    expect(two.state.incidents.items[0].costs.map((c) => c.decisionId)).toEqual(['dec-1', 'dec-2']);
    const closed = respond(two.state, 'hire').state;
    const three = noteIncidents(closed, [delayed(3)], P);
    expect(three.state.incidents.items.map((i) => [i.id, i.status, i.costs.length])).toEqual([
      ['inc-1', 'closed', 2],
      ['inc-2', 'open', 1],
    ]);
    expect(three.state.incidents.nextId).toBe(3);
  });

  it('keeps a “your rule” cost apart when the rule behind it differs, and joins it when the rule is the same', () => {
    const rule = (from: number) => ({ conditions: [{ signal: 'amount', comparison: 'ge' as const, value: from }], action: 'approve' as const });
    const approved = (n: number, from: number): StaffDecision =>
      skip(1, n, { station: 'authorisation', itemId: `pay-${n}`, intended: 'approve', done: 'approve', mistake: 'yourRule', source: { kind: 'rule', index: 0 }, rule: rule(from), fallback: null });
    const s = at([approved(1, 100), approved(2, 100), approved(3, 200)]);
    const arrived = (n: number) => ({ type: 'chargebackArrived', chargebackId: `cb-${n}`, paymentId: `pay-${n}`, merchantId: 'm1', reason: 'fraud', amount: 1_000, fee: 2_000, deadlineDay: 5, postingId: `p-${n}` });
    const r = noteIncidents(s, [arrived(1), arrived(2), arrived(3)], P);
    expect(r.state.incidents.items.map((i) => i.costs.map((c) => c.chargebackId))).toEqual([['cb-1', 'cb-2'], ['cb-3']]);
    expect(r.state.incidents.items[0].costs[0]).toMatchObject({ cause: 'chargedBack', amount: 3_000, fromCash: 3_000, postingIds: ['p-1'] });
    // A slip on the same rule is another kind: an incident of its own.
    const slipped = at([approved(1, 100), { ...approved(2, 100), mistake: 'slip' }]);
    expect(noteIncidents(slipped, [arrived(1), arrived(2)], P).state.incidents.items.map((i) => i.mistake)).toEqual(['yourRule', 'slip']);
    // An approval that was no mistake, or a payment the player approved, raises nothing.
    const fine = at([{ ...approved(1, 100), mistake: null }]);
    expect(noteIncidents(fine, [arrived(1), arrived(4)], P).state).toBe(fine);
  });

  it('raises nothing for a skip that was not a mistake, or a day no staff decided', () => {
    const s = at([skip(1, 1, { mistake: null })]);
    expect(noteIncidents(s, [delayed(1), delayed(2)], P).state).toBe(s);
  });
});

/** A state with one open incident for staff-1 (a payments analyst) and one for staff-2, on day `day`. */
function withIncidents(day = 2, over: Partial<StaffMember> = {}): GameState {
  const base = createInitialState(1, P);
  const s: GameState = { ...base, clock: { day, msIntoDay: DAY_MS / 2 } };
  const incident = (id: string, staffId: `staff-${number}`): Incident => ({
    id,
    staffId,
    station: 'authorisation',
    mistake: 'slip',
    source: { kind: 'fallback' },
    rule: null,
    fallback: { action: 'approve' },
    day,
    minute: 600,
    costs: [{ cause: 'falseDecline', decisionId: null, paymentId: null, chargebackId: null, settlementDay: null, day, minute: 600, amount: 100, fromCash: null, postingIds: [] }],
    status: 'open',
    response: null,
  });
  return {
    ...withStaff(s, staffer({ hiredDay: 1, ...over }), staffer({ id: 'staff-2', name: 'Other Person', role: 'disputesAnalyst' })),
    incidents: { ...s.incidents, items: [incident('inc-1', 'staff-1'), incident('inc-2', 'staff-2'), incident('inc-3', 'staff-1')], nextId: 4 },
  };
}

const respond = (s: GameState, response: string, extra: Record<string, unknown> = {}, incidentId = 'inc-1') => run(s, 'respondToIncident', { incidentId, response, ...extra });

describe('responses to an incident (R53)', () => {
  it('closes every open incident of that staff member, and only theirs, with the response recorded', () => {
    const s = withIncidents();
    const r = respond(s, 'editRule');
    expect(rejection(r)).toBeNull();
    const byId = (id: string) => r.state.incidents.items.find((i) => i.id === id)!;
    expect(byId('inc-1')).toMatchObject({ status: 'closed', response: { kind: 'editRule', day: 2, minute: minuteOfDay(s.clock, P.clock), station: null } });
    expect(byId('inc-3').status).toBe('closed');
    expect(byId('inc-2')).toMatchObject({ status: 'open', response: null });
    expect(openIncidents(r.state).map((i) => i.id)).toEqual(['inc-2']);
    expect(r.events.filter((e) => e.type === 'incidentClosed')).toEqual([
      { type: 'incidentClosed', incidentId: 'inc-1', response: 'editRule' },
      { type: 'incidentClosed', incidentId: 'inc-3', response: 'editRule' },
    ]);
    // Hiring more help is recorded the same way, and changes nothing else.
    const hired = respond(s, 'hire');
    expect(hired.state.staff).toBe(s.staff);
    expect(hired.state.ledger).toBe(s.ledger);
    expect(hired.state.incidents.items[0].response?.kind).toBe('hire');
    // Applied once: the same id again changes nothing (R21).
    const command = { id: 'same', type: 'respondToIncident', payload: { incidentId: 'inc-1', response: 'hire' } } as Command;
    const once = applyCommand(s, command, P).state;
    expect(applyCommand(once, command, P).state).toBe(once);
  });

  it('coaches at a cost from cash, and raises skill by one level at the open coachDays later, not before', () => {
    const s = withIncidents(2, { skill: 2 });
    const cash = balance(s.ledger, 'cash');
    const r = respond(s, 'coach');
    expect(rejection(r)).toBeNull();
    expect(balance(r.state.ledger, 'cash')).toBe(cash - P.incidents.coachCostPence);
    expect(balance(r.state.ledger, 'coaching')).toBe(P.incidents.coachCostPence);
    expect(r.state.incidents.coaching).toEqual([{ staffId: 'staff-1', incidentId: 'inc-1', startDay: 2, skillDay: 2 + P.incidents.coachDays, cost: P.incidents.coachCostPence, postingId: r.state.ledger.postings.at(-1)!.id, done: false }]);
    // Once a member is being coached, coaching again is refused.
    const again = { ...r.state, incidents: { ...r.state.incidents, items: r.state.incidents.items.map((i) => (i.id === 'inc-3' ? { ...i, status: 'open' as const, response: null } : i)) } };
    expect(rejection(respond(again, 'coach', {}, 'inc-3'))).toBe('Ada Ashcombe is already being coached');
    const skillOn = (state: GameState) => state.staff.members.find((m) => m.id === 'staff-1')!.skill;
    // The day before skillDay, at its cutoff, the skill is unchanged; at skillDay's open it rises.
    let t = r.state;
    while (t.clock.day < 1 + P.incidents.coachDays) t = tick(t, DAY_MS / 4, P).state;
    expect(t.clock.day).toBe(1 + P.incidents.coachDays);
    expect(skillOn(t)).toBe(2);
    const opened: SimEvent[] = [];
    while (t.clock.day < 2 + P.incidents.coachDays) {
      const step = tick(t, DAY_MS / 4, P);
      t = step.state;
      opened.push(...step.events);
    }
    expect(skillOn(t)).toBe(3);
    expect(opened).toContainEqual({ type: 'staffCoached', staffId: 'staff-1', skill: 3 });
    expect(t.incidents.coaching[0].done).toBe(true);
    // Capacity and salary stay as they were.
    expect(t.staff.members[0]).toMatchObject({ capacity: 100, salaryPence: 60_000 });
  });

  it('refuses to coach a member at the top skill level, and allows it one level below', () => {
    expect(rejection(respond(withIncidents(2, { skill: P.staff.maxSkill }), 'coach'))).toBe('Ada Ashcombe is already at the top skill level');
    expect(rejection(respond(withIncidents(2, { skill: P.staff.maxSkill - 1 }), 'coach'))).toBeNull();
  });

  it('moves a member to another station: a new role, their rules dropped, their chargebacks handed back', () => {
    let s = withIncidents();
    s = ruled(s, 'staff-1', CROSS_BORDER_DECLINE);
    const r = respond(s, 'move', { station: 'disputes' });
    expect(rejection(r)).toBeNull();
    expect(r.state.staff.members[0]).toMatchObject({ id: 'staff-1', role: 'disputesAnalyst', skill: 3, salaryPence: 60_000 });
    expect(r.state.work.rules.some((x) => x.staffId === 'staff-1')).toBe(false);
    expect(r.events).toContainEqual({ type: 'staffMoved', staffId: 'staff-1', role: 'disputesAnalyst' });
    expect(r.state.incidents.items[0].response).toMatchObject({ kind: 'move', station: 'disputes' });
    // Moving back from disputes hands their open chargebacks to the player.
    const holding: GameState = { ...r.state, disputes: { ...r.state.disputes, items: [{ id: 'cb-9', status: 'open', heldBy: 'staff-1' } as unknown as Chargeback, { id: 'cb-8', status: 'accepted', heldBy: 'staff-1' } as unknown as Chargeback] } };
    const reopened = { ...holding, incidents: { ...holding.incidents, items: holding.incidents.items.map((i) => (i.id === 'inc-3' ? { ...i, status: 'open' as const, response: null } : i)) } };
    const back = respond(reopened, 'move', { station: 'authorisation' }, 'inc-3');
    expect(rejection(back)).toBeNull();
    expect(back.state.disputes.items.map((c) => c.heldBy)).toEqual(['player', 'staff-1']);
  });

  it('refuses a move to the same station, to a station with no queue, or with no station, and a station on any other response', () => {
    const s = withIncidents();
    expect(rejection(respond(s, 'move', { station: 'authorisation' }))).toBe('Ada Ashcombe can move to disputes, settlement or applications');
    expect(rejection(respond(s, 'move'))).toBe('Ada Ashcombe can move to disputes, settlement or applications');
    // With onboarding off, applications have no queue to move to (R81).
    const off = { ...s, onboarding: { ...onboardingOf(s), enabled: false } };
    expect(rejection(respond(off, 'move', { station: 'applications' }))).toBe('Ada Ashcombe can move to disputes or settlement');
    expect(rejection(respond(s, 'coach', { station: 'disputes' }))).toBe('only a move takes a station');
    expect(rejection(respond(s, 'move', { station: 'settlement' }))).toBeNull();
  });

  it('takes the queue back: the member works nothing and holds nothing until it is given back', () => {
    let s = ruled(withIncidents(1), 'staff-1', { rules: [], fallback: { action: 'approve' } });
    s = { ...s, clock: { day: 1, msIntoDay: 0 }, staff: { ...s.staff, members: s.staff.members.filter((m) => m.id === 'staff-1') } };
    const r = respond(s, 'takeBack');
    expect(rejection(r)).toBeNull();
    expect(r.state.incidents.benched).toEqual(['staff-1']);
    expect(r.events).toContainEqual({ type: 'queueTakenBack', staffId: 'staff-1' });
    const idle = play(r.state, DAY_MS / 2, P).state;
    expect(idle.work.decisions).toEqual([]);
    expect(idle.payments.items.filter((p) => p.status === 'pending').length).toBeGreaterThan(0);
    // Taking it back twice is refused; giving it back has them work again.
    const reopened = { ...idle, incidents: { ...idle.incidents, items: idle.incidents.items.map((i) => (i.id === 'inc-3' ? { ...i, status: 'open' as const, response: null } : i)) } };
    expect(rejection(respond(reopened, 'takeBack', {}, 'inc-3'))).toBe("you already took back Ada Ashcombe's queue");
    expect(rejection(run(idle, 'giveQueueBack', { staffId: 'staff-2' }))).toBe('no queue of staff-2 was taken back');
    const given = run(idle, 'giveQueueBack', { staffId: 'staff-1' });
    expect(rejection(given)).toBeNull();
    expect(given.state.incidents.benched).toEqual([]);
    const busy = play(given.state, 2_000, P).state;
    expect(busy.work.decisions.length).toBeGreaterThan(0);
  });

  it('lets a member go: their final pay for the days of this pay period, off the staff and out of the rules, still named', () => {
    // Hired on day 1, let go on day 2 of a 3-day period: 2 of 3 days' salary, rounded half up.
    const s = ruled(withIncidents(2, { salaryPence: 60_001 }), 'staff-1', CROSS_BORDER_DECLINE);
    const cash = balance(s.ledger, 'cash');
    const r = respond(s, 'letGo');
    expect(rejection(r)).toBeNull();
    expect(balance(r.state.ledger, 'cash')).toBe(cash - 40_001);
    expect(balance(r.state.ledger, 'salaries')).toBe(40_001);
    expect(r.state.ledger.postings.at(-1)!.memo).toBe('Final pay for Ada Ashcombe: 2 business days of this pay period');
    expect(r.state.staff.members.map((m) => m.id)).toEqual(['staff-2']);
    expect(r.state.staff.former.map((m) => m.id)).toEqual(['staff-1']);
    expect(r.state.work.rules).toEqual([]);
    expect(r.state.incidents.leavers).toEqual([{ staffId: 'staff-1', incidentId: 'inc-1', day: 2, minute: minuteOfDay(s.clock, P.clock), days: 2, finalPay: 40_001, postingId: r.state.ledger.postings.at(-1)!.id }]);
    expect(r.events).toContainEqual({ type: 'staffLetGo', staffId: 'staff-1', finalPay: 40_001, postingId: r.state.ledger.postings.at(-1)!.id });
    expect(holderText('staff-1', r.state)).toBe('Ada Ashcombe');
    // Their incidents are closed and can take no more responses.
    expect(rejection(respond(r.state, 'hire', {}, 'inc-3'))).toBe('incident inc-3 is already closed');
  });

  it('pays a leaver only for the days of the current pay period they worked', () => {
    const m = staffer({ hiredDay: 1, salaryPence: 90_000 });
    expect(finalPay(m, 1, P)).toEqual({ days: 1, amount: 30_000 });
    expect(finalPay(m, 3, P)).toEqual({ days: 3, amount: 90_000 });
    // Day 4 starts the second period: one day of it.
    expect(finalPay(m, 4, P)).toEqual({ days: 1, amount: 30_000 });
    expect(finalPay(m, 5, P)).toEqual({ days: 2, amount: 60_000 });
    // Hired mid-period, they are paid from the day they were hired.
    expect(finalPay({ ...m, hiredDay: 5 }, 6, P)).toEqual({ days: 2, amount: 60_000 });
    expect(finalPay({ ...m, hiredDay: 6 }, 6, P)).toEqual({ days: 1, amount: 30_000 });
  });

  it('refuses an unknown or closed incident, an unknown response, and a payload with other keys', () => {
    const s = withIncidents();
    expect(rejection(respond(s, 'hire', {}, 'inc-9'))).toBe('no incident inc-9');
    expect(rejection(respond(s, 'hire', {}, ''))).toBe('incident id must be 1 to 32 characters');
    expect(rejection(respond(s, 'hire', {}, 'x'.repeat(33)))).toBe('incident id must be 1 to 32 characters');
    expect(rejection(respond(s, 'hire', {}, 'x'.repeat(32)))).toBe(`no incident ${'x'.repeat(32)}`);
    expect(rejection(respond(s, 'fire'))).toBe('response must be one of editRule, coach, move, takeBack, hire, letGo');
    expect(rejection(run(s, 'respondToIncident', { incidentId: 'inc-1', response: 'hire', extra: 1 }))).toBe('a response takes an incident id, a response and, for a move, a station');
    expect(rejection(run(s, 'giveQueueBack', { staffId: 'staff-1', extra: 1 }))).toBe('giving a queue back takes a staff id');
    const gone = { ...s, staff: { ...s.staff, members: s.staff.members.filter((m) => m.id !== 'staff-1') } };
    expect(rejection(respond(gone, 'hire'))).toBe('that staff member has left');
  });

  it('checks its parameters', () => {
    const I = P.incidents;
    expect(incidentParamsErrors(I, P)).toEqual([]);
    expect(incidentParamsErrors({ ...I, coachCostPence: 0 }, P)).toEqual(['coachCostPence must be whole pence, from 1']);
    expect(incidentParamsErrors({ ...I, coachCostPence: 1 }, P)).toEqual([]);
    expect(incidentParamsErrors({ ...I, coachDays: 0 }, P)).toEqual(['coachDays must be whole business days, from 1']);
    expect(incidentParamsErrors({ ...I, coachDays: 1 }, P)).toEqual([]);
    const bad = ['firstMistakeChargebackDays must be 1 or 2 business days, and no more than windowDays'];
    expect(incidentParamsErrors({ ...I, firstMistakeChargebackDays: 0 }, P)).toEqual(bad);
    expect(incidentParamsErrors({ ...I, firstMistakeChargebackDays: 2 }, P)).toEqual([]);
    expect(incidentParamsErrors({ ...I, firstMistakeChargebackDays: 3 }, P)).toEqual(bad);
    expect(incidentParamsErrors({ ...I, firstMistakeChargebackDays: 1 }, { disputes: { ...P.disputes, windowDays: 1 } })).toEqual([]);
    expect(incidentParamsErrors({ ...I, firstMistakeChargebackDays: 2 }, { disputes: { ...P.disputes, windowDays: 1 } })).toEqual(bad);
  });
});
