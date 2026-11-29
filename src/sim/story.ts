// The first-mistake guarantee (R52, P13). When the first hire starts work, the game makes sure their
// first costly mistake comes within 2 business days, so every player sees the core idea: staff who
// run your rules, and what it costs when they or the rules get it wrong.
//
// Until the first hire has made a costly mistake (an incident is raised in their name), their first
// item that can go wrong does, with a kind the player's own setup makes possible:
// - “your rule” when the rule or fallback action that decides the item can cost money: a payment a
//   rule approves turns out to be fraud; a chargeback a rule accepts turns out to be one the
//   merchant's evidence would likely have won;
// - otherwise a slip: a payment a rule declines, which is fraud, is approved; a chargeback a rule
//   fights, which the evidence would likely win, is accepted; the day's batch a rule runs is left
//   unrun;
// - and, with no rule at all (everything left to their judgement), a wrong judgement call, the only
//   kind such a setup makes possible.
// A payment they approve this way is charged back `firstMistakeChargebackDays` later, at the open,
// so the cost lands inside the window. An item they escalate, a declined payment that is genuine (a
// false decline, already a costly mistake), and a chargeback no evidence the merchant could supply
// would win, are left as they are, and the guarantee waits for the next item.
//
// A disputes analyst can only get a chargeback wrong if one reaches them that the evidence would
// win. So, at each open while the guarantee waits for one, if nothing in their queue that day could
// go wrong, a genuine payment's chargeback is brought to that open (`stageFirstMistakeChargeback`).
//
// Like the tutorial's chargeback, this sets an item's hidden truth (whether a payment is fraud, what
// evidence the merchant can supply); the signals the player and the rules see are left unchanged.

import { EVIDENCE_KINDS, NON_FRAUD_REASONS, type EvidenceKind, type NonFraudReason, type Params } from '../params/params.ts';
import type { Chargeback, ScheduledChargeback, StaffHolder } from './disputes.ts';
import type { GameState } from './state.ts';
import type { StaffMember } from './staff/hiring.ts';
import type { DoneAction } from './staff/mistakes.ts';
import type { FallbackAction, RuleStation } from './staff/rules.ts';
import { bestWinBps } from './staff/stations/disputes.ts';
import { unsettledCaptures } from './settlement.ts';

export interface FirstMistake {
  readonly staffId: StaffHolder;
  readonly hiredDay: number;
  /** `waiting`: no costly mistake yet; `forced`: one was made, its cost to come; `met`: an incident was raised. */
  readonly status: 'waiting' | 'forced' | 'met';
  /** The decision the guarantee made a mistake of, or null when the first costly mistake came by itself. */
  readonly decisionId: string | null;
  /** The first incident raised in the first hire's name. */
  readonly incidentId: string | null;
  readonly incidentDay: number | null;
}

export interface StoryState {
  readonly firstMistake: FirstMistake | null;
}

export const STORY_START: StoryState = Object.freeze({ firstMistake: null });

export type StoryEvent = { readonly type: 'firstMistakeMet'; readonly staffId: StaffHolder; readonly incidentId: string; readonly forced: boolean };

/** The first hire starts work: the guarantee begins. No change for any later hire. */
export function startFirstMistake(state: GameState, member: StaffMember): GameState {
  if (state.story.firstMistake !== null) return state;
  const firstMistake: FirstMistake = { staffId: member.id as StaffHolder, hiredDay: member.hiredDay, status: 'waiting', decisionId: null, incidentId: null, incidentDay: null };
  return { ...state, story: { ...state.story, firstMistake } };
}

/** Whether the guarantee still waits for this member's first costly mistake. */
export function guaranteeWaits(state: GameState, staffId: string): boolean {
  const f = state.story.firstMistake;
  return f !== null && f.status === 'waiting' && f.staffId === staffId;
}

/** The fewest pieces of evidence, best first, that would give a fight the right-call win chance, or null when none can. */
function winningEvidence(c: Chargeback, params: Params): EvidenceKind[] | null {
  if (bestWinBps(c, params) >= params.work.fightFromBps) return [...c.available];
  // A 3-D Secure result comes from the payment itself, so it is never added.
  const extra = EVIDENCE_KINDS.filter((k) => k !== 'threeDsResult' && !c.available.includes(k) && params.disputes.answerBps[c.reason][k] > 0).sort(
    (a, b) => params.disputes.answerBps[c.reason][b] - params.disputes.answerBps[c.reason][a] || EVIDENCE_KINDS.indexOf(a) - EVIDENCE_KINDS.indexOf(b),
  );
  const chosen = new Set(c.available);
  for (const kind of extra) {
    chosen.add(kind);
    const available = EVIDENCE_KINDS.filter((k) => chosen.has(k));
    if (bestWinBps({ ...c, available }, params) >= params.work.fightFromBps) return available;
  }
  return null;
}

/**
 * The mistake the guarantee makes of this decision: the item's hidden truth set so the action costs
 * money, and what the member does. Null when the guarantee does not wait for this member or this
 * item cannot be made a costly mistake.
 */
export function forceFirstMistake(state: GameState, member: StaffMember, station: RuleStation, itemId: string, intended: FallbackAction, params: Params): { state: GameState; done: DoneAction } | null {
  if (!guaranteeWaits(state, member.id) || intended === 'escalate') return null;
  switch (station) {
    case 'authorisation': {
      const payment = state.payments.items.find((p) => p.id === itemId);
      if (payment === undefined) return null;
      // A genuine payment a rule declines is a false decline: a costly “your rule” mistake as it is.
      if (intended === 'decline' && !payment.truth.fraudulent) return null;
      const fraud = { ...payment, truth: { fraudulent: true, disputed: false } };
      const items = state.payments.items.map((p) => (p.id === itemId ? fraud : p));
      return { state: { ...state, payments: { ...state.payments, items } }, done: 'approve' };
    }
    case 'disputes': {
      const c = state.disputes.items.find((x) => x.id === itemId);
      if (c === undefined) return null;
      const available = winningEvidence(c, params);
      if (available === null) return null;
      const items = state.disputes.items.map((x) => (x.id === itemId ? { ...x, available } : x));
      return { state: { ...state, disputes: { ...state.disputes, items } }, done: 'accept' };
    }
    case 'settlement':
      // Left unrun, the cutoff delays payouts only when captures wait for the batch.
      return unsettledCaptures(state).length > 0 ? { state, done: 'skip' } : null;
  }
}

/** Whether a chargeback could be made a costly mistake: the merchant could supply evidence that would win it. */
function workable(c: Chargeback, params: Params): boolean {
  return winningEvidence(c, params) !== null;
}

/** The non-fraud reason drawn most often, the first in order on a tie: the one a staged chargeback is raised for. */
function commonestNonFraudReason(params: Params): NonFraudReason {
  const w = params.disputes.nonFraudReasonWeights;
  return NON_FRAUD_REASONS.reduce((best, r) => (w[r] > w[best] ? r : best));
}

/**
 * At the open of business day `day`, before the disputes analyst first hire starts work: if nothing
 * in their queue today could be made a costly mistake (no chargeback is open for them, or every one
 * is a fraud no evidence could win), the newest genuine capture that may still be charged back has
 * its chargeback brought to today's open, for the commonest non-fraud reason, which the merchant's
 * evidence can always answer. Like the tutorial's chargeback, it sets the payment's hidden truth
 * (disputed) and keeps P3: never fraud on a genuine payment, never the day of approval, never past
 * the window. The caller raises it with `arriveChargebacks`. No change otherwise, or when no
 * payment can be charged back (the player approved nothing in the window); the next open tries again.
 */
export function stageFirstMistakeChargeback(state: GameState, day: number, params: Params): GameState {
  const f = state.story.firstMistake;
  if (f === null || f.status !== 'waiting') return state;
  const member = state.staff.members.find((m) => m.id === f.staffId);
  if (member === undefined || params.staff.roles[member.role].station !== 'disputes' || state.incidents.benched.includes(f.staffId)) return state;
  const escalated = new Set(state.work.escalations.map((e) => e.itemId));
  const forThem = (c: Chargeback) => c.status === 'open' && c.deadlineDay >= day && (c.heldBy === member.id || (c.heldBy === 'player' && !escalated.has(c.id)));
  if (state.disputes.items.some((c) => forThem(c) && workable(c, params))) return state;
  const payment = (id: string) => state.payments.items.find((p) => p.id === id);
  // A chargeback due today is workable unless it is a fraud on a payment without a 3-D Secure result.
  const dueToday = state.disputes.scheduled.filter((s) => s.arrivalDay <= day);
  if (dueToday.some((s) => s.reason !== 'fraud' || payment(s.paymentId)?.signals.threeDs === 'authenticated')) return state;
  const charged = new Set([...state.disputes.items.map((c) => c.paymentId), ...dueToday.map((s) => s.paymentId)]);
  const refunded = new Set([...state.refunds.scheduled.map((r) => r.paymentId), ...state.refunds.items.map((r) => r.paymentId)]);
  const chosen = state.payments.items.findLast(
    (p) =>
      p.status === 'captured' &&
      p.decision !== null &&
      p.decision.day < day &&
      day - p.decision.day <= params.disputes.windowDays &&
      !p.truth.fraudulent &&
      !charged.has(p.id) &&
      !refunded.has(p.id),
  );
  if (chosen === undefined || chosen.decision === null) return state;
  const existing = state.disputes.scheduled.find((s) => s.paymentId === chosen.id);
  const entry: ScheduledChargeback = existing === undefined ? { paymentId: chosen.id, reason: commonestNonFraudReason(params), approvedDay: chosen.decision.day, arrivalDay: day } : { ...existing, arrivalDay: day };
  const scheduled = existing === undefined ? [...state.disputes.scheduled, entry] : state.disputes.scheduled.map((s) => (s === existing ? entry : s));
  const items = state.payments.items.map((p) => (p === chosen ? { ...p, truth: { ...p.truth, disputed: true } } : p));
  return { ...state, payments: { ...state.payments, items }, disputes: { ...state.disputes, scheduled } };
}

/** After a forced decision: a payment approved is charged back inside the window, and the guarantee waits for its cost. */
export function firstMistakeMade(state: GameState, decisionId: string, station: RuleStation, itemId: string, params: Params): GameState {
  const f = state.story.firstMistake as FirstMistake;
  let next: GameState = { ...state, story: { ...state.story, firstMistake: { ...f, status: 'forced', decisionId } } };
  if (station === 'authorisation') {
    const scheduled = next.disputes.scheduled.find((s) => s.paymentId === itemId);
    if (scheduled === undefined) throw new RangeError(`no chargeback scheduled on ${itemId}`);
    const arrivalDay = scheduled.approvedDay + params.incidents.firstMistakeChargebackDays;
    next = { ...next, disputes: { ...next.disputes, scheduled: next.disputes.scheduled.map((s) => (s === scheduled ? { ...s, arrivalDay } : s)) } };
  }
  return next;
}

/** An incident was raised: the first one in the first hire's name meets the guarantee. */
export function noteFirstIncident(state: GameState, raised: readonly { readonly type: string; readonly incidentId?: string; readonly staffId?: string }[]): { state: GameState; events: StoryEvent[] } {
  const f = state.story.firstMistake;
  if (f === null || f.status === 'met') return { state, events: [] };
  const first = raised.find((e) => e.type === 'incidentRaised' && e.staffId === f.staffId);
  if (first === undefined) return { state, events: [] };
  const incidentId = first.incidentId as string;
  const incident = state.incidents.items.find((i) => i.id === incidentId);
  const met: FirstMistake = { ...f, status: 'met', incidentId, incidentDay: incident?.day ?? state.clock.day };
  return { state: { ...state, story: { ...state.story, firstMistake: met } }, events: [{ type: 'firstMistakeMet', staffId: f.staffId, incidentId, forced: f.decisionId !== null }] };
}
