// Payments and the authorisation queue (R22, R23, R24). At the start of each business day every
// active merchant's payments for the day are generated and spread across it. Each payment's hidden
// truth (genuine or fraud, and whether a genuine one will be disputed) is drawn from its merchant's
// hidden profile, and its visible signals are drawn from likelihoods that differ by truth but never
// reach 0 or 100%, so they point to the truth without any one of them always being right.
//
// A payment enters the queue when its arrival time passes. The player approves it (captured at once
// into the next settlement batch), declines it (earns nothing; a genuine one is a false decline that
// lowers the merchant's satisfaction) or holds it for review (it stays in the queue until the end
// of the business day and is then declined as abandoned). Undecided payments stay in the queue
// until their merchant fails or leaves, when they are withdrawn (R32, R43).

import type { MerchantTypeParams, Params, PaymentParams, SignalLikelihood } from '../params/params.ts';
import { minuteOfDay } from './clock.ts';
import { merchantAccount, post } from './ledger.ts';
import { merchantType, withSatisfaction, type Merchant } from './merchants.ts';
import { applyBps, mulDivHalfUp, type Pence } from './money.ts';
import { HOME_COUNTRY, cardLast4, foreignCountry, otherCountry } from './names.ts';
import { chanceBps, nextBelow, nextIntBetween, type RngState } from './rng.ts';
import type { Holder } from './disputes.ts';
import type { GameState } from './state.ts';

export type ThreeDsResult = 'authenticated' | 'attempted' | 'notAuthenticated';

/** What the player sees at review. */
export interface PaymentSignals {
  readonly amount: Pence;
  readonly cardLast4: string;
  readonly cardAgeDays: number;
  readonly cardCountry: string;
  readonly ipCountry: string;
  readonly threeDs: ThreeDsResult;
  /** Payments on this card in the last 24 hours, this one included. */
  readonly velocity24h: number;
  /** From 0 to RISK_SCORE_MAX; higher is riskier. */
  readonly riskScore: number;
}

/** Hidden from the player. */
export interface PaymentTruth {
  readonly fraudulent: boolean;
  /** A genuine payment its cardholder will later dispute. Always false for fraud. */
  readonly disputed: boolean;
}

export type PaymentStatus = 'pending' | 'held' | 'captured' | 'declined';

export type DeclineReason = 'decided' | 'abandoned' | 'merchantStopped';

export interface PaymentDecision {
  readonly action: 'approve' | 'decline';
  /** The player, or the staff member who decided it under their rules (R49). */
  readonly by: Holder;
  /**
   * `abandoned`: held to the end of the business day and declined then (R23). `merchantStopped`:
   * withdrawn from the queue because its merchant failed or left (R32, R43).
   */
  readonly reason: DeclineReason;
  readonly day: number;
  readonly minute: number;
}

export interface Payment {
  readonly id: string;
  readonly merchantId: string;
  /** The business day and the real milliseconds into it at which the payment arrives. */
  readonly day: number;
  readonly arrivalMs: number;
  readonly signals: PaymentSignals;
  readonly truth: PaymentTruth;
  readonly status: PaymentStatus;
  readonly decision: PaymentDecision | null;
  /** The capture posting; set once the payment is approved. Settlement picks it up in its next batch. */
  readonly capturePostingId: string | null;
}

export interface PaymentsState {
  /** Today's payments that have not arrived yet, in arrival order. */
  readonly scheduled: readonly Payment[];
  /** Every payment that has arrived, in arrival order. */
  readonly items: readonly Payment[];
  readonly nextSeq: number;
}

export const EMPTY_PAYMENTS: PaymentsState = Object.freeze({ scheduled: Object.freeze([]), items: Object.freeze([]), nextSeq: 1 });

export type PaymentEvent =
  | { readonly type: 'paymentArrived'; readonly paymentId: string; readonly merchantId: string }
  | { readonly type: 'paymentHeld'; readonly paymentId: string; readonly merchantId: string }
  | { readonly type: 'paymentCaptured'; readonly paymentId: string; readonly merchantId: string; readonly amount: Pence; readonly postingId: string }
  | { readonly type: 'paymentDeclined'; readonly paymentId: string; readonly merchantId: string; readonly reason: DeclineReason }
  | {
      readonly type: 'merchantSatisfactionChanged';
      readonly merchantId: string;
      readonly from: number;
      readonly to: number;
      readonly cause: 'falseDecline';
      readonly paymentId: string;
    };

export const RISK_SCORE_MAX = 99;

/** Which visible signals show their risky value. */
export interface SignalFlags {
  readonly crossBorder: boolean;
  readonly notAuthenticated: boolean;
  readonly attempted: boolean;
  readonly newCard: boolean;
  readonly highVelocity: boolean;
  readonly largeAmount: boolean;
}

/** The smallest amount that counts as large for a merchant with this average ticket. */
export function largeAmountFrom(averageTicket: Pence, p: PaymentParams): Pence {
  return mulDivHalfUp(averageTicket, p.largeAmountMultipleBps, 10_000);
}

export function signalFlags(signals: Omit<PaymentSignals, 'riskScore' | 'cardLast4'>, averageTicket: Pence, p: PaymentParams): SignalFlags {
  return {
    crossBorder: signals.cardCountry !== signals.ipCountry,
    notAuthenticated: signals.threeDs === 'notAuthenticated',
    attempted: signals.threeDs === 'attempted',
    newCard: signals.cardAgeDays < p.newCardDays,
    highVelocity: signals.velocity24h >= p.highVelocityFrom,
    largeAmount: signals.amount >= largeAmountFrom(averageTicket, p),
  };
}

/** The risk score: points for each risky signal, an uplift for fraud the panel cannot see, and noise. */
export function riskScore(flags: SignalFlags, fraudulent: boolean, noise: number, p: PaymentParams): number {
  const w = p.riskScore;
  let score = noise;
  if (flags.crossBorder) score += w.crossBorder;
  if (flags.notAuthenticated) score += w.notAuthenticated;
  if (flags.attempted) score += w.attempted;
  if (flags.newCard) score += w.newCard;
  if (flags.highVelocity) score += w.highVelocity;
  if (flags.largeAmount) score += w.largeAmount;
  if (fraudulent) score += w.fraudUplift;
  return Math.min(RISK_SCORE_MAX, Math.max(0, score));
}

// A small helper that threads the generator through a run of draws.
class Draws {
  rng: RngState;
  constructor(rng: RngState) {
    this.rng = rng;
  }
  chance(bps: number): boolean {
    const d = chanceBps(this.rng, bps);
    this.rng = d.rng;
    return d.value;
  }
  between(min: number, max: number): number {
    const d = nextIntBetween(this.rng, min, max);
    this.rng = d.rng;
    return d.value;
  }
  below(n: number): number {
    const d = nextBelow(this.rng, n);
    this.rng = d.rng;
    return d.value;
  }
  take<T>(draw: (rng: RngState) => { value: T; rng: RngState }): T {
    const d = draw(this.rng);
    this.rng = d.rng;
    return d.value;
  }
}

const likely = (s: SignalLikelihood, fraudulent: boolean) => (fraudulent ? s.fraudBps : s.genuineBps);

/** One payment's truth and signals, drawn from its merchant's hidden profile (R24). */
export function generatePayment(
  rng: RngState,
  merchant: Merchant,
  type: MerchantTypeParams,
  p: PaymentParams,
  at: { readonly id: string; readonly day: number; readonly arrivalMs: number },
): { payment: Payment; rng: RngState } {
  const d = new Draws(rng);
  const fraudulent = d.chance(merchant.profile.fraudBps);
  const disputed = !fraudulent && d.chance(merchant.profile.disputeBps);
  const large = largeAmountFrom(type.averageTicketPence, p);
  const amount = d.chance(likely(p.largeAmount, fraudulent)) ? d.between(large, 2 * large) : d.between(Math.max(1, Math.floor(type.averageTicketPence / 4)), large - 1);
  const crossBorder = d.chance(likely(p.crossBorder, fraudulent));
  const cardCountry = d.chance(p.domesticCardBps) ? HOME_COUNTRY : d.take(foreignCountry);
  const ipCountry = crossBorder ? d.take((r) => otherCountry(r, cardCountry)) : cardCountry;
  const tds = d.below(10_000);
  const authBps = likely(p.threeDsAuthenticated, fraudulent);
  const threeDs: ThreeDsResult = tds < authBps ? 'authenticated' : tds < authBps + likely(p.threeDsAttempted, fraudulent) ? 'attempted' : 'notAuthenticated';
  const cardAgeDays = d.chance(likely(p.newCard, fraudulent)) ? d.between(0, p.newCardDays - 1) : d.between(p.newCardDays, p.maxCardAgeDays);
  const velocity24h = d.chance(likely(p.highVelocity, fraudulent)) ? d.between(p.highVelocityFrom, p.maxVelocity) : d.between(1, p.highVelocityFrom - 1);
  const last4 = d.take(cardLast4);
  const noise = d.between(-p.riskScore.noise, p.riskScore.noise);
  const visible = { amount, cardAgeDays, cardCountry, ipCountry, threeDs, velocity24h };
  const score = riskScore(signalFlags(visible, type.averageTicketPence, p), fraudulent, noise, p);
  return {
    payment: {
      id: at.id,
      merchantId: merchant.id,
      day: at.day,
      arrivalMs: at.arrivalMs,
      signals: { ...visible, cardLast4: last4, riskScore: score },
      truth: { fraudulent, disputed },
      status: 'pending',
      decision: null,
      capturePostingId: null,
    },
    rng: d.rng,
  };
}

/** How many payments a merchant with this daily average sends today: from half to one and a half times it. */
export function dailyCountRange(paymentsPerDay: number): { min: number; max: number } {
  return { min: Math.ceil(paymentsPerDay / 2), max: paymentsPerDay + Math.floor(paymentsPerDay / 2) };
}

/**
 * Generates `day`'s payments for every active merchant and spreads them over the day: the n-th of N
 * arrives somewhere in the n-th of N equal slots, so the queue fills steadily from the open.
 */
export function scheduleDay(state: GameState, day: number, params: Params): GameState {
  const d = new Draws(state.rng);
  const drafts: { merchant: Merchant; type: MerchantTypeParams }[] = [];
  for (const merchant of state.merchants) {
    if (merchant.status !== 'active' || merchant.firstPaymentDay > day) continue;
    const type = merchantType(params.merchants, merchant.type);
    const range = dailyCountRange(type.paymentsPerDay);
    const count = d.between(range.min, range.max);
    for (let i = 0; i < count; i++) drafts.push({ merchant, type });
  }
  // Shuffle (Fisher–Yates), so merchants' payments interleave through the day.
  for (let i = drafts.length - 1; i > 0; i--) {
    const j = d.below(i + 1);
    [drafts[i], drafts[j]] = [drafts[j], drafts[i]];
  }
  const slot = drafts.length === 0 ? 0 : Math.floor(params.clock.realMsPerBusinessDay / drafts.length);
  let seq = state.payments.nextSeq;
  const scheduled: Payment[] = [];
  for (const [n, draft] of drafts.entries()) {
    const arrivalMs = n * slot + d.below(slot);
    const made = generatePayment(d.rng, draft.merchant, draft.type, params.payments, { id: `pay-${seq}`, day, arrivalMs });
    d.rng = made.rng;
    seq += 1;
    scheduled.push(made.payment);
  }
  return { ...state, rng: d.rng, payments: { ...state.payments, scheduled: [...state.payments.scheduled, ...scheduled], nextSeq: seq } };
}

/**
 * Moves every scheduled payment due before `untilMs` into today into the queue: a payment arrives in
 * the step that passes its arrival time. Only today's payments are ever scheduled, and every one is
 * due before the cutoff, so none is left over when the day ends.
 */
export function arrivePayments(state: GameState, untilMs: number, events: PaymentEvent[]): GameState {
  const { scheduled } = state.payments;
  let n = 0;
  while (n < scheduled.length && scheduled[n].arrivalMs < untilMs) n++;
  if (n === 0) return state;
  const arrived = scheduled.slice(0, n);
  for (const payment of arrived) events.push({ type: 'paymentArrived', paymentId: payment.id, merchantId: payment.merchantId });
  return { ...state, payments: { ...state.payments, scheduled: scheduled.slice(n), items: [...state.payments.items, ...arrived] } };
}

/** The payments waiting for a decision, oldest first: pending and held. */
export function authorisationQueue(state: GameState): Payment[] {
  return state.payments.items.filter((p) => p.status === 'pending' || p.status === 'held');
}

export function findMerchant(state: GameState, merchantId: string): Merchant {
  const merchant = state.merchants.find((m) => m.id === merchantId);
  if (merchant === undefined) throw new RangeError(`no merchant ${merchantId}`);
  return merchant;
}

/** What approving and declining stand to earn or cost (R22). */
export interface DecisionOutlook {
  /** The margin approving earns: the merchant service charge minus interchange and scheme fees. */
  readonly approveEarns: Pence;
  /** What a fraud chargeback on it would cost: the amount plus the chargeback fee. */
  readonly approveRiskIfFraud: Pence;
  readonly declineEarns: Pence;
  /** Satisfaction points the merchant loses if a declined payment was genuine. */
  readonly declineSatisfactionCostIfGenuine: number;
}

export function decisionOutlook(payment: Payment, merchant: Merchant, params: Params): DecisionOutlook {
  const type = merchantType(params.merchants, merchant.type);
  const amount = payment.signals.amount;
  return {
    approveEarns: applyBps(amount, type.mscBps) - applyBps(amount, params.payments.interchangeAndSchemeBps),
    approveRiskIfFraud: amount + params.payments.chargebackFeePence,
    declineEarns: 0,
    declineSatisfactionCostIfGenuine: params.merchants.falseDeclinePenalty,
  };
}

export type PaymentAction = 'approve' | 'decline' | 'hold';

/** Payment ids are `pay-` and a sequence number; a longer id is refused before it is echoed back. */
export const MAX_PAYMENT_ID_LENGTH = 32;

/** Why `action` cannot be taken on this payment now, or null when it can. */
export function decisionError(state: GameState, paymentId: unknown, action: PaymentAction): string | null {
  if (typeof paymentId !== 'string') return 'payment id must be text';
  if (paymentId.length === 0 || paymentId.length > MAX_PAYMENT_ID_LENGTH) return `payment id must be 1 to ${MAX_PAYMENT_ID_LENGTH} characters`;
  const payment = state.payments.items.find((p) => p.id === paymentId);
  if (payment === undefined) return `no payment ${paymentId} in the queue`;
  if (payment.status !== 'pending' && payment.status !== 'held') return `payment ${paymentId} is already decided`;
  if (action === 'hold' && payment.status === 'held') return `payment ${paymentId} is already held`;
  return null;
}

function replacePayment(state: GameState, payment: Payment): GameState {
  return { ...state, payments: { ...state.payments, items: state.payments.items.map((p) => (p.id === payment.id ? payment : p)) } };
}

// Declines a queued payment; a genuine one is a false decline and costs the merchant satisfaction,
// unless it is withdrawn because the merchant stopped.
function decline(state: GameState, payment: Payment, reason: DeclineReason, at: { day: number; minute: number }, params: Params, events: PaymentEvent[], by: Holder = 'player'): GameState {
  let next = replacePayment(state, { ...payment, status: 'declined', decision: { action: 'decline', by, reason, ...at } });
  events.push({ type: 'paymentDeclined', paymentId: payment.id, merchantId: payment.merchantId, reason });
  if (!payment.truth.fraudulent && reason !== 'merchantStopped') {
    const merchant = findMerchant(next, payment.merchantId);
    const changed = withSatisfaction(merchant, -params.merchants.falseDeclinePenalty);
    if (changed !== merchant) {
      next = { ...next, merchants: next.merchants.map((m) => (m.id === merchant.id ? changed : m)) };
      events.push({ type: 'merchantSatisfactionChanged', merchantId: merchant.id, from: merchant.satisfaction, to: changed.satisfaction, cause: 'falseDecline', paymentId: payment.id });
    }
  }
  return next;
}

/** Applies the decision of `by` (the player unless a staff member made it) on a queued payment. Check `decisionError` first. */
export function decidePayment(state: GameState, paymentId: string, action: PaymentAction, params: Params, by: Holder = 'player'): { state: GameState; events: PaymentEvent[] } {
  const error = decisionError(state, paymentId, action);
  if (error !== null) throw new RangeError(error);
  const payment = state.payments.items.find((p) => p.id === paymentId) as Payment;
  const at = { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) };
  const events: PaymentEvent[] = [];
  if (action === 'hold') {
    events.push({ type: 'paymentHeld', paymentId, merchantId: payment.merchantId });
    return { state: replacePayment(state, { ...payment, status: 'held' }), events };
  }
  if (action === 'decline') return { state: decline(state, payment, 'decided', at, params, events, by), events };
  // Approving captures at once: the network owes the amount, and it is the merchant's unsettled funds
  // until the next settlement batch takes its fees, reserve and payout from it.
  const merchant = findMerchant(state, payment.merchantId);
  const amount = payment.signals.amount;
  const { ledger, posting } = post(state.ledger, {
    ...at,
    memo: `Capture ${payment.id} for ${merchant.name}`,
    lines: [
      { account: 'networkSettlement', amount },
      { account: merchantAccount(merchant.id, 'unsettled'), amount: -amount },
    ],
  });
  events.push({ type: 'paymentCaptured', paymentId, merchantId: merchant.id, amount, postingId: posting.id });
  const captured: Payment = { ...payment, status: 'captured', decision: { action: 'approve', by, reason: 'decided', ...at }, capturePostingId: posting.id };
  return { state: replacePayment({ ...state, ledger }, captured), events };
}

/** At the end of business day `day`, every held payment is declined as abandoned (R23). */
export function endPaymentsDay(state: GameState, day: number, params: Params): { state: GameState; events: PaymentEvent[] } {
  const events: PaymentEvent[] = [];
  let next = state;
  for (const payment of state.payments.items) {
    if (payment.status !== 'held') continue;
    next = decline(next, payment, 'abandoned', { day, minute: params.clock.cutoffMinute }, params, events);
  }
  return { state: next, events };
}

/** Withdraws every undecided payment of the merchants that have just failed or left, at no cost to satisfaction (R32, R43). */
export function withdrawPayments(state: GameState, merchantIds: ReadonlySet<string>, at: { readonly day: number; readonly minute: number }, params: Params): { state: GameState; events: PaymentEvent[] } {
  const events: PaymentEvent[] = [];
  let next = state;
  for (const payment of state.payments.items) {
    if ((payment.status !== 'pending' && payment.status !== 'held') || !merchantIds.has(payment.merchantId)) continue;
    next = decline(next, payment, 'merchantStopped', at, params, events);
  }
  return { state: next, events };
}
