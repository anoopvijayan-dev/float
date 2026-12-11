// The first-mistake guarantee (R52, P13). When the first hire starts work, the game makes sure their
// first costly mistake comes within 2 business days, so every player sees the core idea: staff who
// run your rules, and what it costs when they or the rules get it wrong.
//
// Until the first hire has made a costly mistake (an incident is raised in their name), their first
// item that can go wrong does, with a kind the player's own setup makes possible:
// - “your rule” when the rule or fallback action that decides the item can cost money: a payment a
//   rule approves turns out to be fraud; a chargeback a rule accepts turns out to be one the
//   merchant's evidence would likely have won; a merchant application a rule declines turns out sound;
// - otherwise a slip: a payment a rule declines, which is fraud, is approved; a chargeback a rule
//   fights, which the evidence would likely win, is accepted; the day's batch a rule runs is left
//   unrun; an application a rule approves, which is sound, is declined;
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
//
// The first-review report (R62, P13). When the first sponsor bank review after the first staff
// mistake ends (the first review held at or after the cutoff of the day the first incident was
// raised), the game keeps a report of the run as it stood at that review's cutoff: volume settled,
// margin, losses by cause, the chargeback ratio, reserves and collateral held, and the costliest
// staff mistake with the rule behind it. Its figures come from the ledger's postings up to the
// review, so they do not depend on how finely time was played past it. The report stays open until
// the player keeps playing; a review that ends the run raises none.

import { CHARGEBACK_REASONS, EVIDENCE_KINDS, NON_FRAUD_REASONS, type ChargebackReason, type EvidenceKind, type NonFraudReason, type Params } from '../params/params.ts';
import type { BankReview } from './bank.ts';
import type { Chargeback, ScheduledChargeback, StaffHolder } from './disputes.ts';
import { balance, type LedgerState, type Posting } from './ledger.ts';
import type { Pence } from './money.ts';
import { COST_KIND, type Incident } from './staff/incidents.ts';
import { findApplication, onboardingOf } from './onboarding.ts';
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

/** What the chargebacks of one reason category have cost your books, net of recoveries and wins. */
export type LossesByReason = { readonly [R in ChargebackReason]: Pence };

/** The staff mistake that cost the most by the review, and what it cost by then. */
export interface CostliestMistake {
  readonly incidentId: string;
  /** Money its costs moved out of your cash or the merchant's funds. */
  readonly lost: Pence;
  /** Margin it forwent. */
  readonly forgone: Pence;
}

/** The run as it stood at the cutoff of the first review after the first staff mistake (R62). */
export interface FirstReviewReport {
  /** The review: its period, the chargeback ratio and the thresholds it was judged by, and its outcome. */
  readonly review: BankReview;
  /** The first incident: the first staff mistake that cost money. */
  readonly firstIncidentId: string;
  /** Payments settled in every batch run by the review, and their value. */
  readonly settledPayments: number;
  readonly settledVolume: Pence;
  /** The processor's margin earned by the review. */
  readonly margin: Pence;
  /** Chargeback amounts and fees still out of your books, by reason category. */
  readonly chargebackLosses: LossesByReason;
  /** Sponsor bank fines paid. */
  readonly fines: Pence;
  /** Every loss: the chargebacks' and the fines. */
  readonly totalLosses: Pence;
  /** Merchant reserves you held. */
  readonly reservesHeld: Pence;
  /** Collateral the sponsor bank held, and what it required at the last settlement (null before any). */
  readonly collateralHeld: Pence;
  readonly collateralRequired: Pence | null;
  /** Null when no mistake had cost anything by the review. */
  readonly costliest: CostliestMistake | null;
  /** Shown until the player keeps playing. */
  readonly open: boolean;
}

export interface StoryState {
  readonly firstMistake: FirstMistake | null;
  /** The first-review report, once raised; absent or null before. */
  readonly firstReview?: FirstReviewReport | null;
}

export const STORY_START: StoryState = Object.freeze({ firstMistake: null, firstReview: null });

export type StoryEvent =
  | { readonly type: 'firstMistakeMet'; readonly staffId: StaffHolder; readonly incidentId: string; readonly forced: boolean }
  | { readonly type: 'firstReviewReported'; readonly period: number; readonly incidentId: string }
  | { readonly type: 'firstReviewClosed'; readonly period: number };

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
    case 'applications': {
      // A sound applicant turned away: the margin it would have earned is forgone at once.
      const a = findApplication(state, itemId);
      if (a === undefined) return null;
      const o = onboardingOf(state);
      const applications = o.applications.map((x) => (x.id === itemId ? { ...x, truth: { sound: true } } : x));
      return { state: { ...state, onboarding: { ...o, applications } }, done: 'decline' };
    }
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

/** Whether something at (`day`, `minute`) came at or before (`atDay`, `atMinute`). */
const atOrBefore = (day: number, minute: number, atDay: number, atMinute: number) => day < atDay || (day === atDay && minute <= atMinute);

/** The ledger as it stood at (`day`, `minute`): its postings up to then. */
function ledgerAt(ledger: LedgerState, day: number, minute: number): LedgerState {
  return { ...ledger, postings: ledger.postings.filter((p) => atOrBefore(p.day, p.minute, day, minute)) };
}

/** Each chargeback's postings (its debit, its recovery, its win, a lost pre-arbitration case's charge) by posting id. */
function chargebackPostings(state: GameState): Map<string, Chargeback> {
  const of = new Map<string, Chargeback>();
  for (const c of state.disputes.items) {
    of.set(c.debitPostingId, c);
    if (c.recovery?.postingId != null) of.set(c.recovery.postingId, c);
    if (c.outcome?.returnPostingId != null) of.set(c.outcome.returnPostingId, c);
    // A lost pre-arbitration case's charge counts for the chargeback's reason (R29).
    if (c.prearb?.outcome?.postingId != null) of.set(c.prearb.outcome.postingId, c);
  }
  return of;
}

/**
 * What the chargebacks of each reason cost the books in these postings, the run's from its start: the
 * amount and fee lines, net. Chargebacks a save folded away (R73) count from the totals it carried:
 * their postings, on or before the day it folded through and named by no chargeback now, are skipped.
 */
export function lossesByReason(state: GameState, postings: readonly Posting[]): LossesByReason {
  const folded = state.folded;
  const totals = Object.fromEntries(CHARGEBACK_REASONS.map((r) => [r, folded?.chargebackLosses[r] ?? 0])) as Record<ChargebackReason, Pence>;
  const of = chargebackPostings(state);
  for (const posting of postings) {
    const lines = posting.lines.filter((l) => l.account === 'chargebackLosses' || l.account === 'chargebackFees');
    if (lines.length === 0) continue;
    const c = of.get(posting.id);
    if (c === undefined && folded !== undefined && posting.day <= folded.chargebacksThroughDay) continue;
    if (c === undefined) throw new RangeError(`posting ${posting.id} moves chargeback losses for no chargeback`);
    for (const l of lines) totals[c.reason] += l.amount;
  }
  return totals;
}

/** The incident whose costs up to (`day`, `minute`) lost and forwent the most; the earlier on a tie. Null when none cost anything. */
export function costliestMistake(incidents: readonly Incident[], day: number, minute: number): CostliestMistake | null {
  let best: CostliestMistake | null = null;
  for (const incident of incidents) {
    let lost = 0;
    let forgone = 0;
    for (const c of incident.costs) {
      if (!atOrBefore(c.day, c.minute, day, minute)) continue;
      const kind = COST_KIND[c.cause];
      if (kind === 'lost') lost += c.amount;
      else if (kind === 'forgone') forgone += c.amount;
    }
    if (lost + forgone > 0 && (best === null || lost + forgone > best.lost + best.forgone)) best = { incidentId: incident.id, lost, forgone };
  }
  return best;
}

/** The report of the run as it stood at the cutoff of `review`. */
export function firstReviewReport(state: GameState, review: BankReview, firstIncidentId: string): FirstReviewReport {
  const ledger = ledgerAt(state.ledger, review.day, review.minute);
  const at = (day: number, minute: number) => atOrBefore(day, minute, review.day, review.minute);
  // Counted from the batches' merchant lines, which a compacted save keeps after its payments fold (R73).
  let settledPayments = 0;
  let settledVolume = 0;
  for (const b of state.settlement.batches) {
    if (!at(b.day, b.minute)) continue;
    for (const line of b.merchants) {
      settledPayments += line.captures;
      settledVolume += line.gross;
    }
  }
  const chargebackLosses = lossesByReason(state, ledger.postings);
  const fines = balance(ledger, 'fines');
  const totalLosses = CHARGEBACK_REASONS.reduce((sum, r) => sum + chargebackLosses[r], fines);
  // Reserves are credit balances: the merchants' money you hold.
  let reservesHeld = 0;
  for (const m of state.merchants) reservesHeld -= balance(ledger, `merchant:${m.id}:reserve`);
  const assessment = state.bank.assessments.findLast((a) => at(a.day, a.minute));
  return {
    review,
    firstIncidentId,
    settledPayments,
    settledVolume,
    margin: 0 - balance(ledger, 'margin'),
    chargebackLosses,
    fines,
    totalLosses,
    reservesHeld,
    collateralHeld: balance(ledger, 'collateral'),
    collateralRequired: assessment === undefined ? null : assessment.required,
    costliest: costliestMistake(state.incidents.items, review.day, review.minute),
    open: true,
  };
}

/**
 * After time has played: once a staff mistake has cost money (the first incident), the first
 * sponsor bank review held at or after the cutoff of that incident's day raises the first-review
 * report (R62). It is raised once; none while the run has ended.
 */
export function noteFirstReview(state: GameState): { state: GameState; events: StoryEvent[] } {
  if ((state.story.firstReview ?? null) !== null || state.bank.runEnd !== null) return { state, events: [] };
  const first = state.incidents.items[0];
  if (first === undefined) return { state, events: [] };
  const review = state.bank.reviews.find((r) => r.day >= first.day);
  if (review === undefined) return { state, events: [] };
  const report = firstReviewReport(state, review, first.id);
  return { state: { ...state, story: { ...state.story, firstReview: report } }, events: [{ type: 'firstReviewReported', period: review.period, incidentId: first.id }] };
}

/** Whether the first-review report is showing: raised, and the player has not yet chosen to keep playing. */
export function firstReviewOpen(state: GameState): boolean {
  return state.story.firstReview?.open === true;
}

/** Why the player cannot keep playing from the report now, or null when they can. */
export function keepPlayingError(state: GameState): string | null {
  return firstReviewOpen(state) ? null : 'no first-review report is showing';
}

/** The player keeps playing in the same run: the report closes and stays on record. */
export function keepPlaying(state: GameState): { state: GameState; events: StoryEvent[] } {
  const report = state.story.firstReview as FirstReviewReport;
  return { state: { ...state, story: { ...state.story, firstReview: { ...report, open: false } } }, events: [{ type: 'firstReviewClosed', period: report.review.period }] };
}
