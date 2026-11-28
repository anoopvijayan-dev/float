// Settlement (R33, R35). Once a business day, before the 17:00 cutoff, the player runs settlement:
// every capture not yet settled goes into one batch. For each merchant in it the card network pays
// the captures less interchange and scheme fees into cash, the merchant is charged its merchant
// service charge, and the difference between those two fees is the processor's margin. The
// merchant's reserve then holds its share (R36), and what is left is the merchant's net payout, paid
// from cash at the open of the next business day.
//
// If the day reaches its cutoff without a run, its captures wait for the next day's batch, so their
// payouts come one business day later: each merchant affected loses satisfaction, and the player is
// told which merchants were delayed and by how much money.
//
// Each merchant's batch line is one posting for its captures and fees, one for its reserve hold, and
// one for its payout, so every fee is rounded half-up to the penny once, on the batch total.

import type { Params } from '../params/params.ts';
import { minuteOfDay } from './clock.ts';
import { merchantAccount, post, type PostingLine } from './ledger.ts';
import { merchantType, withSatisfaction, type Merchant } from './merchants.ts';
import { applyBps, type Pence } from './money.ts';
import type { Payment } from './payments.ts';
import { holdbackFor, reserveHeld, takeHold, type ReserveEvent } from './reserves.ts';
import type { GameState } from './state.ts';

/** One merchant's part of a settlement batch. */
export interface MerchantSettlement {
  readonly merchantId: string;
  /** How many captures, and their total. */
  readonly captures: number;
  readonly gross: Pence;
  /** The merchant service charge on `gross`: what the merchant pays you. */
  readonly msc: Pence;
  /** Interchange and scheme fees on `gross`: what the network keeps for issuers and schemes. */
  readonly interchange: Pence;
  /** Yours: `msc` minus `interchange`. */
  readonly margin: Pence;
  /** What the merchant's reserve holds from this batch. */
  readonly reserveHold: Pence;
  /** `gross` minus `msc` and `reserveHold`: paid to the merchant on the payout day. */
  readonly payout: Pence;
}

export interface SettledMerchant extends MerchantSettlement {
  readonly postingId: string;
  readonly holdId: string | null;
  readonly payoutPostingId: string | null;
}

export interface SettlementBatch {
  readonly id: string;
  readonly day: number;
  readonly minute: number;
  readonly by: 'player';
  /** The captured payments the batch settled, in capture order. */
  readonly paymentIds: readonly string[];
  readonly merchants: readonly SettledMerchant[];
  /** The business day the merchants are paid: the next one after the run. */
  readonly payoutDay: number;
  /** The day the payouts were paid, or null until then. */
  readonly paidDay: number | null;
}

export interface PayoutDelay {
  readonly merchantId: string;
  /** The payout that would have been paid on the next business day, and now comes a day later. */
  readonly payout: Pence;
}

/** A cutoff that passed without a settlement run, and the payouts it delayed (R35). */
export interface MissedCutoff {
  readonly day: number;
  readonly merchants: readonly PayoutDelay[];
  readonly total: Pence;
}

export interface SettlementState {
  /** Every batch, oldest first. */
  readonly batches: readonly SettlementBatch[];
  /** Every cutoff missed with captures waiting, oldest first. */
  readonly missed: readonly MissedCutoff[];
  /** The business day settlement last ran, or null before the first run. */
  readonly lastRunDay: number | null;
  readonly nextBatchSeq: number;
}

export const EMPTY_SETTLEMENT: SettlementState = Object.freeze({ batches: Object.freeze([]), missed: Object.freeze([]), lastRunDay: null, nextBatchSeq: 1 });

export type SettlementEvent =
  | ReserveEvent
  | { readonly type: 'settlementRan'; readonly batchId: string; readonly day: number; readonly payoutDay: number; readonly captures: number; readonly payout: Pence; readonly margin: Pence }
  | { readonly type: 'payoutPaid'; readonly batchId: string; readonly merchantId: string; readonly amount: Pence; readonly postingId: string }
  | {
      readonly type: 'payoutsDelayed';
      readonly day: number;
      /** The earliest day the delayed payouts can now be paid: two business days after the missed cutoff. */
      readonly earliestPayoutDay: number;
      readonly merchants: readonly PayoutDelay[];
      readonly total: Pence;
    }
  | {
      readonly type: 'merchantSatisfactionChanged';
      readonly merchantId: string;
      readonly from: number;
      readonly to: number;
      readonly cause: 'latePayout';
      readonly day: number;
    };

/** Captured payments not yet in any settlement batch, in capture order. */
export function unsettledCaptures(state: GameState): Payment[] {
  const settled = new Set<string>();
  for (const batch of state.settlement.batches) for (const id of batch.paymentIds) settled.add(id);
  const captured = state.payments.items.filter((p) => p.status === 'captured' && !settled.has(p.id));
  const seq = (p: Payment) => Number((p.capturePostingId ?? 'p0').slice(1));
  return captured.sort((a, b) => seq(a) - seq(b));
}

/** One merchant's batch line for these captures, given the reserve it already holds. */
export function merchantSettlement(merchant: Merchant, captures: readonly Payment[], held: Pence, params: Params): MerchantSettlement {
  const gross = captures.reduce((sum, p) => sum + p.signals.amount, 0);
  const msc = applyBps(gross, merchantType(params.merchants, merchant.type).mscBps);
  const interchange = applyBps(gross, params.payments.interchangeAndSchemeBps);
  const beforeReserve = gross - msc;
  const reserveHold = holdbackFor(merchant.reserve, beforeReserve, held, params.reserves);
  return { merchantId: merchant.id, captures: captures.length, gross, msc, interchange, margin: msc - interchange, reserveHold, payout: beforeReserve - reserveHold };
}

/** What a run now would settle: one line per merchant with captures, in merchant order. */
export function settlementPreview(state: GameState, params: Params): MerchantSettlement[] {
  const captures = unsettledCaptures(state);
  const lines: MerchantSettlement[] = [];
  for (const merchant of state.merchants) {
    const own = captures.filter((p) => p.merchantId === merchant.id);
    if (own.length === 0) continue;
    lines.push(merchantSettlement(merchant, own, reserveHeld(state.ledger, merchant.id), params));
  }
  return lines;
}

/** Why settlement cannot run now, or null when it can. */
export function settlementError(state: GameState): string | null {
  if (state.settlement.lastRunDay === state.clock.day) return `settlement already ran on day ${state.clock.day}; later captures go in the next business day's batch`;
  return null;
}

const nonZero = (lines: PostingLine[]) => lines.filter((l) => l.amount !== 0);

/** Runs today's settlement batch. Check `settlementError` first. */
export function runSettlement(state: GameState, params: Params): { state: GameState; events: SettlementEvent[] } {
  const error = settlementError(state);
  if (error !== null) throw new RangeError(error);
  const day = state.clock.day;
  const minute = minuteOfDay(state.clock, params.clock);
  const batchId = `batch-${state.settlement.nextBatchSeq}`;
  const captures = unsettledCaptures(state);
  const lines = settlementPreview(state, params);
  const events: SettlementEvent[] = [];
  const reserveEvents: ReserveEvent[] = [];
  let next = state;
  const settled: SettledMerchant[] = [];
  for (const line of lines) {
    const merchant = next.merchants.find((m) => m.id === line.merchantId) as Merchant;
    const unsettled = merchantAccount(merchant.id, 'unsettled');
    // The network pays the captures less its fees; the merchant is charged its service charge.
    const made = post(next.ledger, {
      day,
      minute,
      memo: `Settlement ${batchId}: ${merchant.name}, ${line.captures} capture${line.captures === 1 ? '' : 's'}`,
      lines: nonZero([
        { account: 'networkSettlement', amount: -line.gross },
        { account: 'cash', amount: line.gross - line.interchange },
        { account: unsettled, amount: line.msc },
        { account: 'margin', amount: -line.margin },
      ]),
    });
    next = { ...next, ledger: made.ledger };
    let holdId: string | null = null;
    if (line.reserveHold > 0) {
      next = takeHold(next, merchant, line.reserveHold, { batchId, day, minute }, params, reserveEvents);
      holdId = next.reserves.holds[next.reserves.holds.length - 1].id;
    }
    settled.push({ ...line, postingId: made.posting.id, holdId, payoutPostingId: null });
  }
  const batch: SettlementBatch = { id: batchId, day, minute, by: 'player', paymentIds: captures.map((p) => p.id), merchants: settled, payoutDay: day + 1, paidDay: null };
  events.push({
    type: 'settlementRan',
    batchId,
    day,
    payoutDay: batch.payoutDay,
    captures: captures.length,
    payout: settled.reduce((sum, m) => sum + m.payout, 0),
    margin: settled.reduce((sum, m) => sum + m.margin, 0),
  });
  events.push(...reserveEvents);
  next = { ...next, settlement: { ...next.settlement, batches: [...next.settlement.batches, batch], lastRunDay: day, nextBatchSeq: next.settlement.nextBatchSeq + 1 } };
  return { state: next, events };
}

/** At the open of business day `day`, pays every batch's merchants whose payout day has come. */
export function payDuePayouts(state: GameState, day: number, params: Params): { state: GameState; events: SettlementEvent[] } {
  const events: SettlementEvent[] = [];
  let ledger = state.ledger;
  let changed = false;
  const batches = state.settlement.batches.map((batch) => {
    if (batch.paidDay !== null || batch.payoutDay > day) return batch;
    changed = true;
    const merchants = batch.merchants.map((line) => {
      if (line.payout <= 0) return line;
      const merchant = state.merchants.find((m) => m.id === line.merchantId) as Merchant;
      const made = post(ledger, {
        day,
        minute: params.clock.openMinute,
        memo: `Payout to ${merchant.name} for ${batch.id}`,
        lines: [
          { account: merchantAccount(merchant.id, 'unsettled'), amount: line.payout },
          { account: 'cash', amount: -line.payout },
        ],
      });
      ledger = made.ledger;
      events.push({ type: 'payoutPaid', batchId: batch.id, merchantId: merchant.id, amount: line.payout, postingId: made.posting.id });
      return { ...line, payoutPostingId: made.posting.id };
    });
    return { ...batch, merchants, paidDay: day };
  });
  if (!changed) return { state, events };
  return { state: { ...state, ledger, settlement: { ...state.settlement, batches } }, events };
}

/**
 * At the cutoff of business day `day`: if settlement has not run that day, the captures waiting for
 * it slip to the next day's batch, so each merchant with one is paid a business day later and loses
 * satisfaction for it (R35).
 */
export function endSettlementDay(state: GameState, day: number, params: Params): { state: GameState; events: SettlementEvent[] } {
  if (state.settlement.lastRunDay === day) return { state, events: [] };
  const lines = settlementPreview(state, params);
  if (lines.length === 0) return { state, events: [] };
  const events: SettlementEvent[] = [];
  const delays = lines.map((l) => ({ merchantId: l.merchantId, payout: l.payout }));
  const missed: MissedCutoff = { day, merchants: delays, total: delays.reduce((sum, d) => sum + d.payout, 0) };
  events.push({ type: 'payoutsDelayed', day, earliestPayoutDay: day + 2, merchants: delays, total: missed.total });
  const delayed = new Set(delays.map((d) => d.merchantId));
  const merchants = state.merchants.map((merchant) => {
    if (!delayed.has(merchant.id)) return merchant;
    const changed = withSatisfaction(merchant, -params.merchants.latePayoutPenalty);
    if (changed !== merchant) {
      events.push({ type: 'merchantSatisfactionChanged', merchantId: merchant.id, from: merchant.satisfaction, to: changed.satisfaction, cause: 'latePayout', day });
    }
    return changed;
  });
  return { state: { ...state, merchants, settlement: { ...state.settlement, missed: [...state.settlement.missed, missed] } }, events };
}
