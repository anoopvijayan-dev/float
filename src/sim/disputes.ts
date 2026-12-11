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
// A chargeback that is lost (accepted, a fight lost, or lost by default) is recovered at once by
// the waterfall (R31): its amount and fee come from the merchant's unsettled funds first, then from
// its reserve, and only the rest stays out of your cash. The split is recorded on the chargeback.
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
import { merchantAccount, post, type PostingLine } from './ledger.ts';
import { BPS_PER_WHOLE, type Pence } from './money.ts';
import type { Payment } from './payments.ts';
import type { PrearbCase } from './prearb.ts';
import { recoveryWaterfall, reserveHeld, useReserve } from './reserves.ts';
import { chanceBps, createRng, nextBelow, nextIntBetween, type RngState } from './rng.ts';
import { takeFromUnsettled, unsettledFunds } from './settlement.ts';
import type { GameState } from './state.ts';

/** A staff member, by their id. */
export type StaffHolder = `staff-${number}`;

/** Who holds a chargeback, or made a decision: the player, or a staff member by id. */
export type Holder = 'player' | StaffHolder;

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

/** How a lost chargeback's amount and fee were recovered (R31). */
export interface ChargebackRecovery {
  /** The amount and the fee. */
  readonly total: Pence;
  readonly fromUnsettled: Pence;
  readonly fromReserve: Pence;
  /** What the merchant's funds could not cover, and so stays out of your cash. */
  readonly fromCash: Pence;
  /** Of `fromUnsettled`: taken from payouts not yet paid, and netted from the merchant's next batch. */
  readonly fromPayouts: Pence;
  readonly fromNextBatch: Pence;
  /** The batch that netted `fromNextBatch`, or null until it runs. */
  readonly batchId: string | null;
  readonly day: number;
  readonly minute: number;
  /** The posting that took the merchant's part, or null when the merchant had nothing to give. */
  readonly postingId: string | null;
}

export interface Chargeback {
  readonly id: string;
  readonly paymentId: string;
  readonly merchantId: string;
  readonly reason: ChargebackReason;
  readonly amount: Pence;
  readonly fee: Pence;
  /** Who approved the original payment, and when (R27). */
  readonly approvedBy: { readonly by: Holder; readonly day: number; readonly minute: number };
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
  /**
   * Set when the chargeback is lost: how its amount and fee were recovered. A won chargeback is never
   * recovered, so when its pre-arbitration case is lost, that loss's recovery is recorded here.
   */
  readonly recovery: ChargebackRecovery | null;
  /** The issuer's pre-arbitration case on a won fight (R29); absent when the issuer did not contest. */
  readonly prearb?: PrearbCase;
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
  | { readonly type: 'chargebackLostByDefault'; readonly chargebackId: string; readonly heldBy: Holder; readonly deadlineDay: number }
  | {
      readonly type: 'chargebackRecovered';
      readonly chargebackId: string;
      readonly merchantId: string;
      readonly total: Pence;
      readonly fromUnsettled: Pence;
      readonly fromReserve: Pence;
      readonly fromCash: Pence;
      readonly postingId: string | null;
    };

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
      recovery: null,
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

/** The state with chargeback `chargeback` in place of the one of its id. */
export const replaceChargeback = replace;

/**
 * Recovers a lost chargeback's amount and fee by the waterfall (R31): the merchant's unsettled funds
 * first, then its reserve, and only the rest from your cash. Cash paid the whole at arrival, so the
 * merchant's part is moved off the loss and fee accounts, and the cash part stays there.
 */
export function recoverChargeback(state: GameState, chargebackId: string, at: { readonly day: number; readonly minute: number }, params: Params, events: DisputeEvent[]): GameState {
  const chargeback = state.disputes.items.find((c) => c.id === chargebackId);
  if (chargeback === undefined) throw new RangeError(`no chargeback ${chargebackId}`);
  if (chargeback.recovery !== null) throw new RangeError(`chargeback ${chargebackId} is already recovered`);
  if (chargeback.status !== 'accepted' && chargeback.status !== 'lost' && chargeback.status !== 'lostByDefault') throw new RangeError(`chargeback ${chargebackId} is not lost`);
  const memo = `Recovery of ${chargebackId} from ${merchantName(state, chargeback.merchantId)}: unsettled funds, then reserve`;
  const made = recoverLoss(state, chargeback, chargeback.amount, chargeback.fee, at, memo, params);
  const { total, fromUnsettled, fromReserve, fromCash, postingId } = made.recovery;
  events.push({ type: 'chargebackRecovered', chargebackId, merchantId: chargeback.merchantId, total, fromUnsettled, fromReserve, fromCash, postingId });
  return made.state;
}

/**
 * Recovers `amount` and `fee` that cash has already paid for chargeback `chargeback` by the waterfall
 * (R31): the merchant's unsettled funds first, then its reserve, and only the rest from your cash.
 * The merchant's part is moved off the loss and fee accounts, the cash part stays there, and the
 * split is recorded as the chargeback's recovery.
 */
export function recoverLoss(
  state: GameState,
  chargeback: Chargeback,
  amount: Pence,
  fee: Pence,
  at: { readonly day: number; readonly minute: number },
  memo: string,
  params: Params,
): { state: GameState; recovery: ChargebackRecovery } {
  if (chargeback.recovery !== null) throw new RangeError(`chargeback ${chargeback.id} is already recovered`);
  const merchantId = chargeback.merchantId;
  const total = amount + fee;
  const funds = unsettledFunds(state, merchantId, params);
  const split = recoveryWaterfall(total, funds.total, Math.max(0, reserveHeld(state.ledger, merchantId)));
  const taken = takeFromUnsettled(state, merchantId, split.fromUnsettled, params);
  let next = useReserve(taken.state, merchantId, split.fromReserve, chargeback.id, at.day);
  const merchantPart = split.fromUnsettled + split.fromReserve;
  let postingId: string | null = null;
  if (merchantPart > 0) {
    const fromAmount = Math.min(amount, merchantPart);
    const lines: PostingLine[] = [
      { account: merchantAccount(merchantId, 'unsettled'), amount: split.fromUnsettled },
      { account: merchantAccount(merchantId, 'reserve'), amount: split.fromReserve },
      { account: 'chargebackLosses', amount: -fromAmount },
      { account: 'chargebackFees', amount: -(merchantPart - fromAmount) },
    ];
    const made = post(next.ledger, { ...at, memo, lines: lines.filter((l) => l.amount !== 0) });
    next = { ...next, ledger: made.ledger };
    postingId = made.posting.id;
  }
  const recovery: ChargebackRecovery = { total, ...split, fromPayouts: taken.fromPayouts, fromNextBatch: taken.fromNextBatch, batchId: null, ...at, postingId };
  const current = next.disputes.items.find((c) => c.id === chargeback.id) as Chargeback;
  return { state: replace(next, { ...current, recovery }), recovery };
}

/** Accepts a chargeback for `by`, who holds it from then on: the amount and fee already debited stay lost. Check `responseError` first. */
export function acceptChargeback(state: GameState, chargebackId: string, params: Params, by: Holder = 'player'): { state: GameState; events: DisputeEvent[] } {
  const error = responseError(state, chargebackId);
  if (error !== null) throw new RangeError(error);
  const chargeback = state.disputes.items.find((c) => c.id === chargebackId) as Chargeback;
  const at = { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) };
  const accepted: Chargeback = {
    ...chargeback,
    heldBy: by,
    status: 'accepted',
    response: { action: 'accept', by, ...at, evidence: [], winBps: 0, resolveDay: null },
    outcome: { result: 'accepted', ...at, text: 'accepted', heldBy: by, returnPostingId: null },
  };
  const events: DisputeEvent[] = [{ type: 'chargebackAccepted', chargebackId, by }];
  return { state: recoverChargeback(replace(state, accepted), chargebackId, at, params, events), events };
}

/**
 * Fights a chargeback for `by`, who holds it from then on, with evidence from what the merchant can
 * supply. Check `responseError` and `parseEvidence` first. A staff member fights with whatever the
 * merchant has, which can be nothing: the fight then has only the reason's base win chance.
 */
export function fightChargeback(state: GameState, chargebackId: string, evidence: readonly EvidenceKind[], params: Params, by: Holder = 'player'): { state: GameState; events: DisputeEvent[] } {
  const error = responseError(state, chargebackId);
  if (error !== null) throw new RangeError(error);
  const chargeback = state.disputes.items.find((c) => c.id === chargebackId) as Chargeback;
  const chosen = by !== 'player' && evidence.length === 0 ? [] : parseEvidence(evidence, chargeback);
  if (typeof chosen === 'string') throw new RangeError(chosen);
  const delay = between(state.disputes.rng, params.disputes.fightResolveDays);
  const day = state.clock.day;
  const winBps = winChanceBps(chargeback.reason, chosen, params.disputes);
  const resolveDay = day + delay.value;
  const fought: Chargeback = {
    ...chargeback,
    heldBy: by,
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
  const lost: string[] = [];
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
      lost.push(c.id);
    }
  }
  const items = state.disputes.items.map((c) => resolved.get(c.id) ?? c);
  let next: GameState = { ...state, ledger, disputes: { ...state.disputes, rng, items } };
  for (const id of lost) next = recoverChargeback(next, id, { day, minute }, params, events);
  return { state: next, events };
}

/** At the cutoff of business day `day`, every chargeback still open at its deadline is lost by default (R30). */
export function endDisputesDay(state: GameState, day: number, params: Params): { state: GameState; events: DisputeEvent[] } {
  const events: DisputeEvent[] = [];
  const minute = params.clock.cutoffMinute;
  const lost: string[] = [];
  const items = state.disputes.items.map((c) => {
    if (c.status !== 'open' || c.deadlineDay > day) return c;
    lost.push(c.id);
    events.push({ type: 'chargebackLostByDefault', chargebackId: c.id, heldBy: c.heldBy, deadlineDay: c.deadlineDay });
    return { ...c, status: 'lostByDefault' as const, outcome: { result: 'lostByDefault' as const, day, minute, text: LOST_BY_DEFAULT_TEXT, heldBy: c.heldBy, returnPostingId: null } };
  });
  if (lost.length === 0) return { state, events };
  let next: GameState = { ...state, disputes: { ...state.disputes, items } };
  for (const id of lost) next = recoverChargeback(next, id, { day, minute }, params, events);
  return { state: next, events };
}
