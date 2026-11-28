// Refunds (R26, P11). When a payment is captured its refund fate is settled from its hidden truth and
// its merchant's hidden refund rate: only a genuine payment no cardholder will dispute can be
// refunded, so no payment is both refunded and charged back. The refund is made at the open of a
// business day drawn from the parameters, never the day of approval.
//
// A refund is the merchant's choice. Its amount comes out of the merchant's unsettled funds at once
// and goes back to the cardholder through the next settlement batch, where the card network nets it
// from what it pays: no chargeback fee, no chargeback, and nothing the chargeback ratio counts.
//
// Refunds draw from their own seeded generator, held in the state (R20), so the payments and
// chargebacks streams are the same whether or not refunds are drawn.

import type { DayRange, Params, RefundParams } from '../params/params.ts';
import { merchantAccount, post } from './ledger.ts';
import type { Merchant } from './merchants.ts';
import type { Pence } from './money.ts';
import type { Payment } from './payments.ts';
import { chanceBps, createRng, nextIntBetween, type RngState } from './rng.ts';
import type { GameState } from './state.ts';

/** How a refund differs from a chargeback, said wherever refunds are shown (R26). */
export const REFUND_VS_CHARGEBACK_TEXT =
  'A refund is the merchant choosing to give a customer their money back. It comes out of the merchant’s own funds and goes back to the cardholder in the next settlement batch, with no chargeback fee, and it does not count towards your chargeback ratio. A chargeback is the cardholder’s bank taking the money back: it costs a fee, counts towards the ratio, and if it is lost it is recovered from the merchant’s unsettled funds, then its reserve, and only then from your cash.';

/** A refund settled at capture that has not been made yet. Hidden from the player. */
export interface ScheduledRefund {
  readonly paymentId: string;
  readonly approvedDay: number;
  readonly refundDay: number;
}

export interface Refund {
  readonly id: string;
  readonly paymentId: string;
  readonly merchantId: string;
  readonly amount: Pence;
  readonly day: number;
  readonly minute: number;
  /** The posting that took the amount from the merchant's unsettled funds. */
  readonly postingId: string;
  /** The settlement batch that returned it to the cardholder, or null until the next batch runs. */
  readonly batchId: string | null;
}

export interface RefundsState {
  readonly rng: RngState;
  /** Refunds to come, in the order their payments were captured. */
  readonly scheduled: readonly ScheduledRefund[];
  /** Every refund made, oldest first. */
  readonly items: readonly Refund[];
  readonly nextSeq: number;
}

export type RefundEvent = {
  readonly type: 'refundMade';
  readonly refundId: string;
  readonly paymentId: string;
  readonly merchantId: string;
  readonly amount: Pence;
  readonly postingId: string;
};

/** Refunds draw from a generator of their own, seeded from the game's seed. */
export function createRefunds(seed: number): RefundsState {
  return { rng: createRng((seed ^ 0xbb67ae85) >>> 0), scheduled: [], items: [], nextSeq: 1 };
}

/** Every way the refund parameters break the rule that a refund never comes on the day of approval. */
export function refundParamsErrors(p: RefundParams): string[] {
  const r: DayRange = p.delayDays;
  if (!Number.isSafeInteger(r.min) || !Number.isSafeInteger(r.max) || r.min > r.max) return ['delayDays must be whole days with min <= max'];
  if (r.min < 1) return ['delayDays must start at 1 business day or later'];
  return [];
}

/** Settles a just-captured payment's refund: a genuine, undisputed payment is refunded at its merchant's refund rate. */
export function scheduleRefund(state: GameState, payment: Payment, params: Params): GameState {
  if (payment.status !== 'captured' || payment.decision === null) throw new RangeError(`payment ${payment.id} is not captured`);
  if (payment.truth.fraudulent || payment.truth.disputed) return state;
  const merchant = state.merchants.find((m) => m.id === payment.merchantId);
  if (merchant === undefined) throw new RangeError(`no merchant ${payment.merchantId}`);
  const refunded = chanceBps(state.refunds.rng, merchant.profile.refundBps);
  if (!refunded.value) return { ...state, refunds: { ...state.refunds, rng: refunded.rng } };
  const delay = nextIntBetween(refunded.rng, params.refunds.delayDays.min, params.refunds.delayDays.max);
  if (delay.value < 1) throw new RangeError(`refund delay ${delay.value} is the day of approval`);
  const approvedDay = payment.decision.day;
  const scheduled: ScheduledRefund = { paymentId: payment.id, approvedDay, refundDay: approvedDay + delay.value };
  return { ...state, refunds: { ...state.refunds, rng: delay.rng, scheduled: [...state.refunds.scheduled, scheduled] } };
}

/**
 * Records a refund of `payment` by its merchant now: the amount leaves the merchant's unsettled
 * funds and the network owes it back to the cardholder, netted in the next settlement batch.
 */
export function makeRefund(state: GameState, payment: Payment, at: { readonly day: number; readonly minute: number }, events: RefundEvent[]): GameState {
  if (payment.status !== 'captured') throw new RangeError(`payment ${payment.id} is not captured`);
  if (state.refunds.items.some((r) => r.paymentId === payment.id)) throw new RangeError(`payment ${payment.id} is already refunded`);
  if (state.disputes.items.some((c) => c.paymentId === payment.id)) throw new RangeError(`payment ${payment.id} is already charged back`);
  const merchant = state.merchants.find((m) => m.id === payment.merchantId) as Merchant;
  const amount = payment.signals.amount;
  const id = `refund-${state.refunds.nextSeq}`;
  const { ledger, posting } = post(state.ledger, {
    ...at,
    memo: `Refund ${id} of ${payment.id} by ${merchant.name}: back to the cardholder in the next settlement, no fee`,
    lines: [
      { account: merchantAccount(merchant.id, 'unsettled'), amount },
      { account: 'networkSettlement', amount: -amount },
    ],
  });
  const refund: Refund = { id, paymentId: payment.id, merchantId: merchant.id, amount, ...at, postingId: posting.id, batchId: null };
  events.push({ type: 'refundMade', refundId: id, paymentId: payment.id, merchantId: merchant.id, amount, postingId: posting.id });
  return { ...state, ledger, refunds: { ...state.refunds, items: [...state.refunds.items, refund], nextSeq: state.refunds.nextSeq + 1 } };
}

/** At the open of business day `day`, every refund due is made, except by a merchant that has failed, which makes none (R32). */
export function makeDueRefunds(state: GameState, day: number, params: Params): { state: GameState; events: RefundEvent[] } {
  const due = state.refunds.scheduled.filter((r) => r.refundDay <= day);
  if (due.length === 0) return { state, events: [] };
  const events: RefundEvent[] = [];
  let next: GameState = { ...state, refunds: { ...state.refunds, scheduled: state.refunds.scheduled.filter((r) => r.refundDay > day) } };
  for (const r of due) {
    const payment = next.payments.items.find((p) => p.id === r.paymentId);
    if (payment === undefined) throw new RangeError(`no payment ${r.paymentId}`);
    if (next.merchants.find((m) => m.id === payment.merchantId)?.status === 'failed') continue;
    next = makeRefund(next, payment, { day, minute: params.clock.openMinute }, events);
  }
  return { state: next, events };
}

/** The merchant's refunds not yet returned through a settlement batch, oldest first. */
export function pendingRefunds(state: GameState, merchantId: string): Refund[] {
  return state.refunds.items.filter((r) => r.merchantId === merchantId && r.batchId === null);
}
