// Chargebacks (R25, R27, R28, R30, P3). When a payment is captured its chargeback fate is settled from
// its hidden truth: a fraudulent payment is always charged back for fraud, a genuine one its
// cardholder will dispute is charged back for one of the four non-fraud reasons, and any other
// payment never is. Each chargeback arrives at the open of a business day drawn from the parameters:
// never the day of approval and never after the payment's chargeback window has closed.
//
// When a chargeback arrives the disputed amount and the chargeback fee leave cash at once, and it
// joins the disputes queue with its reason, the original payment, who approved it and the evidence
// deadline. Before that deadline's cutoff it can be accepted (the loss stands) or fought with
// evidence the merchant can supply; a fight resolves some business days later with a win chance set
// by how well the evidence answers the reason, and a win returns the amount but never the fee. A
// chargeback still open at its deadline's cutoff is lost by default, recorded against who held it.
//
// Chargebacks draw from their own seeded generator, held in the state (R20), so the payments stream
// is the same whether or not chargebacks are drawn from it.

import {
  CHARGEBACK_REASONS,
  EVIDENCE_KINDS,
  NON_FRAUD_REASONS,
  type ChargebackReason,
  type DayRange,
  type DisputeParams,
  type DrawnEvidenceKind,
  type EvidenceKind,
  type NonFraudReason,
  type Params,
} from '../params/params.ts';
import { minuteOfDay } from './clock.ts';
import { post } from './ledger.ts';
import { BPS_PER_WHOLE, type Pence } from './money.ts';
import type { Payment } from './payments.ts';
import { chanceBps, createRng, nextBelow, nextIntBetween, type RngState } from './rng.ts';
import type { GameState } from './state.ts';

/** Who holds a chargeback: the one whose job it is to respond. Staff arrive with hiring. */
export type Holder = 'player';

export const REASON_LABELS: Readonly<Record<ChargebackReason, string>> = Object.freeze({
  fraud: 'Fraud: the cardholder says they did not make it',
  goodsNotReceived: 'Goods not received',
  notAsDescribed: 'Not as described',
  duplicate: 'Duplicate processing',
  creditNotProcessed: 'Credit not processed',
});

export const EVIDENCE_LABELS: Readonly<Record<EvidenceKind, string>> = Object.freeze({
  threeDsResult: '3-D Secure authentication result',
  proofOfDelivery: 'Proof of delivery or collection',
  productDescription: 'Product description and terms shown at checkout',
  transactionRecords: 'Records showing separate transactions',
  refundRecords: 'Refund and returns records',
  cardholderCorrespondence: 'Correspondence with the cardholder',
});

/** A label as it reads inside a sentence: its first letter lower case, the rest as written (3-D Secure stays so). */
export function inSentence(label: string): string {
  return label.charAt(0).toLowerCase() + label.slice(1);
}

/** The text an unanswered chargeback's outcome is recorded with (R30). */
export const LOST_BY_DEFAULT_TEXT = 'lost by default: deadline missed';

/** A chargeback settled at capture that has not arrived yet. Hidden from the player. */
export interface ScheduledChargeback {
  readonly paymentId: string;
  readonly reason: ChargebackReason;
  readonly approvedDay: number;
  readonly arrivalDay: number;
}

export type ChargebackStatus = 'open' | 'fighting' | 'accepted' | 'won' | 'lost' | 'lostByDefault';

export interface ChargebackResponse {
  readonly action: 'accept' | 'fight';
  readonly by: Holder;
  readonly day: number;
  readonly minute: number;
  /** The evidence a fight was made with, in the order the panel lists it; empty when accepted. */
  readonly evidence: readonly EvidenceKind[];
  /** A fight's win chance; 0 when accepted. */
  readonly winBps: number;
  /** The business day a fight resolves at the open, or null when accepted. */
  readonly resolveDay: number | null;
}

export interface ChargebackOutcome {
  readonly result: 'accepted' | 'won' | 'lost' | 'lostByDefault';
  readonly day: number;
  readonly minute: number;
  readonly text: string;
  /** Who held the chargeback when it was resolved. */
  readonly heldBy: Holder;
  /** The posting that returned the amount on a win, or null. */
  readonly returnPostingId: string | null;
}

export interface Chargeback {
  readonly id: string;
  readonly paymentId: string;
  readonly merchantId: string;
  readonly reason: ChargebackReason;
  readonly amount: Pence;
  readonly fee: Pence;
  /** Who approved the original payment, and when (R27). */
  readonly approvedBy: { readonly by: 'player'; readonly day: number; readonly minute: number };
  readonly heldBy: Holder;
  readonly arrivedDay: number;
  /** Responses are taken until this business day's cutoff (R28, R30). */
  readonly deadlineDay: number;
  /** The posting that debited the amount and the fee when it arrived. */
  readonly debitPostingId: string;
  /** The evidence the merchant can supply, in EVIDENCE_KINDS order. */
  readonly available: readonly EvidenceKind[];
  readonly status: ChargebackStatus;
  readonly response: ChargebackResponse | null;
  readonly outcome: ChargebackOutcome | null;
}

export interface DisputesState {
  readonly rng: RngState;
  /** Chargebacks to come, in the order their payments were captured. */
  readonly scheduled: readonly ScheduledChargeback[];
  /** Every chargeback that has arrived, oldest first. */
  readonly items: readonly Chargeback[];
  readonly nextSeq: number;
}

export type DisputeEvent =
  | {
      readonly type: 'chargebackArrived';
      readonly chargebackId: string;
      readonly paymentId: string;
      readonly merchantId: string;
      readonly reason: ChargebackReason;
      readonly amount: Pence;
      readonly fee: Pence;
      readonly deadlineDay: number;
      readonly postingId: string;
    }
  | { readonly type: 'chargebackAccepted'; readonly chargebackId: string; readonly by: Holder }
  | { readonly type: 'chargebackFought'; readonly chargebackId: string; readonly by: Holder; readonly evidence: readonly EvidenceKind[]; readonly winBps: number; readonly resolveDay: number }
  | { readonly type: 'chargebackWon'; readonly chargebackId: string; readonly amountReturned: Pence; readonly postingId: string }
  | { readonly type: 'chargebackLost'; readonly chargebackId: string }
  | { readonly type: 'chargebackLostByDefault'; readonly chargebackId: string; readonly heldBy: Holder; readonly deadlineDay: number };

/** Disputes draw from a generator of their own, seeded from the game's seed. */
export function createDisputes(seed: number): DisputesState {
  return { rng: createRng((seed ^ 0x6a09e667) >>> 0), scheduled: [], items: [], nextSeq: 1 };
}

/** Every way the dispute parameters break the rules P3 rests on; empty when they are sound. */
export function disputeParamsErrors(p: DisputeParams): string[] {
  const errors: string[] = [];
  const whole = (n: number) => Number.isSafeInteger(n);
  const range = (name: string, r: DayRange, min: number, max: number) => {
    if (!whole(r.min) || !whole(r.max) || r.min > r.max) errors.push(`${name} must be whole days with min <= max`);
    else if (r.min < min || r.max > max) errors.push(`${name} must lie from ${min} to ${max} business days`);
  };
  if (!whole(p.windowDays) || p.windowDays < 1) errors.push('windowDays must be at least 1');
  range('fraudDelayDays', p.fraudDelayDays, 1, p.windowDays);
  range('nonFraudDelayDays', p.nonFraudDelayDays, 1, p.windowDays);
  range('fightResolveDays', p.fightResolveDays, 1, Number.MAX_SAFE_INTEGER);
  if (!whole(p.evidenceDays) || p.evidenceDays < 0) errors.push('evidenceDays must be 0 or more');
  const weights = NON_FRAUD_REASONS.map((r) => p.nonFraudReasonWeights[r]);
  if (weights.some((w) => !whole(w) || w < 0) || weights.reduce((a, b) => a + b, 0) < 1) errors.push('nonFraudReasonWeights must be whole, 0 or more, and not all 0');
  const bps = (name: string, n: number) => {
    if (!whole(n) || n < 0 || n > BPS_PER_WHOLE) errors.push(`${name} must be from 0 to 10000 basis points`);
  };
  for (const [kind, n] of Object.entries(p.supplyBps)) bps(`supplyBps.${kind}`, n);
  for (const reason of CHARGEBACK_REASONS) {
    bps(`baseWinBps.${reason}`, p.baseWinBps[reason]);
    for (const kind of EVIDENCE_KINDS) bps(`answerBps.${reason}.${kind}`, p.answerBps[reason][kind]);
  }
  return errors;
}

/** The win chance of a fight on `reason` with `evidence`: the base plus what each piece answers, at most 100%. */
export function winChanceBps(reason: ChargebackReason, evidence: readonly EvidenceKind[], p: DisputeParams): number {
  let total = p.baseWinBps[reason];
  for (const kind of evidence) total += p.answerBps[reason][kind];
  return Math.min(BPS_PER_WHOLE, total);
}

function between(rng: RngState, r: DayRange): { value: number; rng: RngState } {
  return nextIntBetween(rng, r.min, r.max);
}

function pickNonFraudReason(rng: RngState, p: DisputeParams): { value: NonFraudReason; rng: RngState } {
  const total = NON_FRAUD_REASONS.reduce((sum, r) => sum + p.nonFraudReasonWeights[r], 0);
  const draw = nextBelow(rng, total);
  let left = draw.value;
  for (const reason of NON_FRAUD_REASONS) {
    left -= p.nonFraudReasonWeights[reason];
    if (left < 0) return { value: reason, rng: draw.rng };
  }
  throw new RangeError('reason weights do not add up');
}

/**
 * Settles a just-captured payment's chargeback from its hidden truth (R25): fraud is always charged
 * back for fraud, a disputed genuine payment for a drawn non-fraud reason, and nothing else ever is.
 */
export function scheduleChargeback(state: GameState, payment: Payment, params: Params): GameState {
  if (payment.status !== 'captured' || payment.decision === null) throw new RangeError(`payment ${payment.id} is not captured`);
  if (!payment.truth.fraudulent && !payment.truth.disputed) return state;
  const p = params.disputes;
  let rng = state.disputes.rng;
  let reason: ChargebackReason = 'fraud';
  if (!payment.truth.fraudulent) {
    const picked = pickNonFraudReason(rng, p);
    reason = picked.value;
    rng = picked.rng;
  }
  const delay = between(rng, reason === 'fraud' ? p.fraudDelayDays : p.nonFraudDelayDays);
  rng = delay.rng;
  if (delay.value < 1 || delay.value > p.windowDays) throw new RangeError(`chargeback delay ${delay.value} is outside windowDays`);
  const approvedDay = payment.decision.day;
  const scheduled: ScheduledChargeback = { paymentId: payment.id, reason, approvedDay, arrivalDay: approvedDay + delay.value };
  return { ...state, disputes: { ...state.disputes, rng, scheduled: [...state.disputes.scheduled, scheduled] } };
}

/** The evidence the merchant can supply for a chargeback on this payment, in EVIDENCE_KINDS order. */
function drawAvailable(rng: RngState, payment: Payment, p: DisputeParams): { value: EvidenceKind[]; rng: RngState } {
  const available: EvidenceKind[] = [];
  let r = rng;
  for (const kind of EVIDENCE_KINDS) {
    if (kind === 'threeDsResult') {
      if (payment.signals.threeDs === 'authenticated') available.push(kind);
      continue;
    }
    const d = chanceBps(r, p.supplyBps[kind as DrawnEvidenceKind]);
    r = d.rng;
    if (d.value) available.push(kind);
  }
  return { value: available, rng: r };
}

function paymentById(state: GameState, paymentId: string): Payment {
  const payment = state.payments.items.find((p) => p.id === paymentId);
  if (payment === undefined) throw new RangeError(`no payment ${paymentId}`);
  return payment;
}

function merchantName(state: GameState, merchantId: string): string {
  return state.merchants.find((m) => m.id === merchantId)?.name ?? merchantId;
}

/**
 * At the open of business day `day`, every chargeback due raises: the amount and the fee leave cash
 * at once and the chargeback joins the disputes queue (R27).
 */
export function arriveChargebacks(state: GameState, day: number, params: Params): { state: GameState; events: DisputeEvent[] } {
  const due = state.disputes.scheduled.filter((s) => s.arrivalDay <= day);
  if (due.length === 0) return { state, events: [] };
  const events: DisputeEvent[] = [];
  const minute = params.clock.openMinute;
  const fee = params.payments.chargebackFeePence;
  let { ledger } = state;
  let { rng, nextSeq } = state.disputes;
  const items = [...state.disputes.items];
  for (const s of due) {
    const payment = paymentById(state, s.paymentId);
    const decision = payment.decision;
    if (payment.status !== 'captured' || decision === null) throw new RangeError(`chargeback on payment ${payment.id}, which is not captured`);
    const id = `cb-${nextSeq}`;
    nextSeq += 1;
    const amount = payment.signals.amount;
    const made = post(ledger, {
      day,
      minute,
      memo: `Chargeback ${id} on ${payment.id} for ${merchantName(state, payment.merchantId)}: ${REASON_LABELS[s.reason]}`,
      lines: [
        { account: 'chargebackLosses', amount },
        { account: 'chargebackFees', amount: fee },
        { account: 'cash', amount: -(amount + fee) },
      ],
    });
    ledger = made.ledger;
    const available = drawAvailable(rng, payment, params.disputes);
    rng = available.rng;
    const chargeback: Chargeback = {
      id,
      paymentId: payment.id,
      merchantId: payment.merchantId,
      reason: s.reason,
      amount,
      fee,
      approvedBy: { by: decision.by, day: decision.day, minute: decision.minute },
      heldBy: 'player',
      arrivedDay: day,
      deadlineDay: day + params.disputes.evidenceDays,
      debitPostingId: made.posting.id,
      available: available.value,
      status: 'open',
      response: null,
      outcome: null,
    };
    items.push(chargeback);
    events.push({ type: 'chargebackArrived', chargebackId: id, paymentId: payment.id, merchantId: payment.merchantId, reason: s.reason, amount, fee, deadlineDay: chargeback.deadlineDay, postingId: made.posting.id });
  }
  const scheduled = state.disputes.scheduled.filter((s) => s.arrivalDay > day);
  return { state: { ...state, ledger, disputes: { rng, scheduled, items, nextSeq } }, events };
}

/** The chargebacks waiting for a response, oldest first (R27). */
export function disputesQueue(state: GameState): Chargeback[] {
  return state.disputes.items.filter((c) => c.status === 'open');
}

/** Chargeback ids are `cb-` and a sequence number; a longer id is refused before it is echoed back. */
export const MAX_CHARGEBACK_ID_LENGTH = 32;

export type ChargebackAction = 'accept' | 'fight';

/** The evidence given, checked and put in EVIDENCE_KINDS order, or the reason it is refused. */
export function parseEvidence(value: unknown, chargeback: Chargeback): EvidenceKind[] | string {
  if (!Array.isArray(value) || value.length > EVIDENCE_KINDS.length) return 'evidence must be a list of evidence kinds';
  if (value.length === 0) return 'a fight needs at least one piece of evidence';
  const chosen = new Set<EvidenceKind>();
  for (const item of value) {
    if (typeof item !== 'string' || !(EVIDENCE_KINDS as readonly string[]).includes(item)) return 'evidence must be a list of evidence kinds';
    const kind = item as EvidenceKind;
    if (chosen.has(kind)) return `${EVIDENCE_LABELS[kind]} is given twice`;
    if (!chargeback.available.includes(kind)) return `the merchant cannot supply ${inSentence(EVIDENCE_LABELS[kind])}`;
    chosen.add(kind);
  }
  return EVIDENCE_KINDS.filter((k) => chosen.has(k));
}

/** Why this chargeback cannot be responded to now, or null when it can. */
export function responseError(state: GameState, chargebackId: unknown): string | null {
  if (typeof chargebackId !== 'string') return 'chargeback id must be text';
  if (chargebackId.length === 0 || chargebackId.length > MAX_CHARGEBACK_ID_LENGTH) return `chargeback id must be 1 to ${MAX_CHARGEBACK_ID_LENGTH} characters`;
  const chargeback = state.disputes.items.find((c) => c.id === chargebackId);
  if (chargeback === undefined) return `no chargeback ${chargebackId}`;
  if (chargeback.status !== 'open') return `chargeback ${chargebackId} has already been responded to`;
  if (state.clock.day > chargeback.deadlineDay) return `chargeback ${chargebackId}'s deadline has passed`;
  return null;
}

function replace(state: GameState, chargeback: Chargeback): GameState {
  return { ...state, disputes: { ...state.disputes, items: state.disputes.items.map((c) => (c.id === chargeback.id ? chargeback : c)) } };
}

/** Accepts a chargeback: the amount and fee already debited stay lost. Check `responseError` first. */
export function acceptChargeback(state: GameState, chargebackId: string, params: Params): { state: GameState; events: DisputeEvent[] } {
  const error = responseError(state, chargebackId);
  if (error !== null) throw new RangeError(error);
  const chargeback = state.disputes.items.find((c) => c.id === chargebackId) as Chargeback;
  const at = { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) };
  const by = chargeback.heldBy;
  const accepted: Chargeback = {
    ...chargeback,
    status: 'accepted',
    response: { action: 'accept', by, ...at, evidence: [], winBps: 0, resolveDay: null },
    outcome: { result: 'accepted', ...at, text: 'accepted', heldBy: by, returnPostingId: null },
  };
  return { state: replace(state, accepted), events: [{ type: 'chargebackAccepted', chargebackId, by }] };
}

/** Fights a chargeback with evidence from what the merchant can supply. Check `responseError` and `parseEvidence` first. */
export function fightChargeback(state: GameState, chargebackId: string, evidence: readonly EvidenceKind[], params: Params): { state: GameState; events: DisputeEvent[] } {
  const error = responseError(state, chargebackId);
  if (error !== null) throw new RangeError(error);
  const chargeback = state.disputes.items.find((c) => c.id === chargebackId) as Chargeback;
  const chosen = parseEvidence(evidence, chargeback);
  if (typeof chosen === 'string') throw new RangeError(chosen);
  const delay = between(state.disputes.rng, params.disputes.fightResolveDays);
  const day = state.clock.day;
  const winBps = winChanceBps(chargeback.reason, chosen, params.disputes);
  const resolveDay = day + delay.value;
  const by = chargeback.heldBy;
  const fought: Chargeback = {
    ...chargeback,
    status: 'fighting',
    response: { action: 'fight', by, day, minute: minuteOfDay(state.clock, params.clock), evidence: chosen, winBps, resolveDay },
  };
  const next = replace({ ...state, disputes: { ...state.disputes, rng: delay.rng } }, fought);
  return { state: next, events: [{ type: 'chargebackFought', chargebackId, by, evidence: chosen, winBps, resolveDay }] };
}

/** At the open of business day `day`, every fight due resolves; a win returns the amount but not the fee (R28). */
export function resolveFights(state: GameState, day: number, params: Params): { state: GameState; events: DisputeEvent[] } {
  const due = state.disputes.items.filter((c) => c.status === 'fighting' && (c.response?.resolveDay ?? Infinity) <= day);
  if (due.length === 0) return { state, events: [] };
  const events: DisputeEvent[] = [];
  const minute = params.clock.openMinute;
  let { ledger } = state;
  let { rng } = state.disputes;
  const resolved = new Map<string, Chargeback>();
  for (const c of due) {
    const draw = chanceBps(rng, (c.response as ChargebackResponse).winBps);
    rng = draw.rng;
    if (draw.value) {
      const made = post(ledger, {
        day,
        minute,
        memo: `Chargeback ${c.id} on ${c.paymentId} won: amount returned, fee kept by the network`,
        lines: [
          { account: 'cash', amount: c.amount },
          { account: 'chargebackLosses', amount: -c.amount },
        ],
      });
      ledger = made.ledger;
      resolved.set(c.id, { ...c, status: 'won', outcome: { result: 'won', day, minute, text: 'won', heldBy: c.heldBy, returnPostingId: made.posting.id } });
      events.push({ type: 'chargebackWon', chargebackId: c.id, amountReturned: c.amount, postingId: made.posting.id });
    } else {
      resolved.set(c.id, { ...c, status: 'lost', outcome: { result: 'lost', day, minute, text: 'lost', heldBy: c.heldBy, returnPostingId: null } });
      events.push({ type: 'chargebackLost', chargebackId: c.id });
    }
  }
  const items = state.disputes.items.map((c) => resolved.get(c.id) ?? c);
  return { state: { ...state, ledger, disputes: { ...state.disputes, rng, items } }, events };
}

/** At the cutoff of business day `day`, every chargeback still open at its deadline is lost by default (R30). */
export function endDisputesDay(state: GameState, day: number, params: Params): { state: GameState; events: DisputeEvent[] } {
  const events: DisputeEvent[] = [];
  let changed = false;
  const items = state.disputes.items.map((c) => {
    if (c.status !== 'open' || c.deadlineDay > day) return c;
    changed = true;
    events.push({ type: 'chargebackLostByDefault', chargebackId: c.id, heldBy: c.heldBy, deadlineDay: c.deadlineDay });
    return { ...c, status: 'lostByDefault' as const, outcome: { result: 'lostByDefault' as const, day, minute: params.clock.cutoffMinute, text: LOST_BY_DEFAULT_TEXT, heldBy: c.heldBy, returnPostingId: null } };
  });
  if (!changed) return { state, events };
  return { state: { ...state, disputes: { ...state.disputes, items } }, events };
}
