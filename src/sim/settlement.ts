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
//
// Refunds (R26) and chargeback recoveries (R31) have already left the merchant's unsettled funds
// when they happen; the batch nets them from the payout, and the network nets the refunds from what
// it pays. A recovery made after a batch has run and before its payout is paid comes out of that
// payout. A merchant whose refunds and recoveries come to more than its captures is paid nothing,
// and what it owes stays in its unsettled funds for the next batch.
//
// A merchant that has failed (R32) is paid nothing more: its batch lines hold no reserve and pay
// nothing, and a payout due to it is withheld, so all it is owed stays in its unsettled funds, the
// first place its chargebacks are recovered from.
//
// When the batch runs, the network's settlement report is compared with the ledger (R34, recon.ts).
// A merchant's payout from a batch with an open break on one of its captures is held at its payout
// day: it stays in the merchant's unsettled funds, the merchant loses satisfaction at each open it
// stays held, and it is paid at the first open after the break is closed.

import type { Params } from '../params/params.ts';
import { minuteOfDay } from './clock.ts';
import { balance, merchantAccount, post, type PostingLine } from './ledger.ts';
import { merchantType, withSatisfaction, type Merchant } from './merchants.ts';
import { applyBps, type Pence } from './money.ts';
import type { Chargeback, Holder } from './disputes.ts';
import type { Payment } from './payments.ts';
import { pendingRefunds } from './refunds.ts';
import { findBreaks, openBreaks, payoutHeld, type ReconEvent } from './recon.ts';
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
  /** Refunds the merchant made since the last batch, returned to cardholders through this one. */
  readonly refunds: Pence;
  /** Chargeback recoveries taken from the merchant's unsettled funds since the last batch. */
  readonly recoveries: Pence;
  /** What the merchant's unsettled funds held before this batch's captures, refunds and recoveries: below 0 when it owed. */
  readonly carried: Pence;
  /** What the merchant's reserve holds from this batch. */
  readonly reserveHold: Pence;
  /** `carried` plus `gross`, minus `refunds`, `recoveries`, `msc` and `reserveHold`, and never below 0: paid on the payout day. */
  readonly payout: Pence;
}

export interface SettledMerchant extends MerchantSettlement {
  /** Taken from `payout` to recover chargebacks after the batch ran and before the payout was paid (R31). */
  readonly recovered: Pence;
  /** Null when the line moves no money: a failed merchant with only recoveries from its withheld funds to net. */
  readonly postingId: string | null;
  readonly holdId: string | null;
  readonly payoutPostingId: string | null;
  /**
   * Set when an open reconciliation break held the payout at its payout day (R34): the day it was
   * first held, and the day it was released, or null while it is still held. Absent when never held.
   */
  readonly held?: PayoutHold;
}

export interface PayoutHold {
  readonly day: number;
  readonly releasedDay: number | null;
}

/** Whether the line's payout is held now by a reconciliation break. */
export const isHeld = (line: SettledMerchant): boolean => line.held !== undefined && line.held.releasedDay === null;

/** Whether the line's payout is still to pay: its batch's payout day has not come, or a break holds it. */
const unpaid = (batch: SettlementBatch, line: SettledMerchant): boolean => batch.paidDay === null || isHeld(line);

export interface SettlementBatch {
  readonly id: string;
  readonly day: number;
  readonly minute: number;
  /** The player, or the settlement analyst who ran it. */
  readonly by: Holder;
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
  | ReconEvent
  /** A payout held at the open by an open reconciliation break (R34); `breakIds` are the breaks holding it. */
  | { readonly type: 'payoutHeld'; readonly batchId: string; readonly merchantId: string; readonly amount: Pence; readonly breakIds: readonly string[] }
  | { readonly type: 'settlementRan'; readonly batchId: string; readonly day: number; readonly payoutDay: number; readonly captures: number; readonly payout: Pence; readonly margin: Pence }
  | { readonly type: 'payoutPaid'; readonly batchId: string; readonly merchantId: string; readonly amount: Pence; readonly postingId: string }
  /** A payout due to a failed merchant, kept in its unsettled funds against its chargebacks (R32). */
  | { readonly type: 'payoutWithheld'; readonly batchId: string; readonly merchantId: string; readonly amount: Pence }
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
      readonly cause: 'latePayout' | 'heldPayout';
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

/** What a batch nets from a merchant's payout besides its fees and reserve hold. */
export interface BatchDeductions {
  readonly refunds: Pence;
  readonly recoveries: Pence;
  readonly carried: Pence;
}

const NO_DEDUCTIONS: BatchDeductions = { refunds: 0, recoveries: 0, carried: 0 };

/** One merchant's batch line for these captures, given the reserve it already holds. */
export function merchantSettlement(merchant: Merchant, captures: readonly Payment[], held: Pence, params: Params, deductions: BatchDeductions = NO_DEDUCTIONS): MerchantSettlement {
  const gross = captures.reduce((sum, p) => sum + p.signals.amount, 0);
  const msc = applyBps(gross, merchantType(params.merchants, merchant.type).mscBps);
  const interchange = applyBps(gross, params.payments.interchangeAndSchemeBps);
  const { refunds, recoveries, carried } = deductions;
  const beforeReserve = carried + gross - refunds - recoveries - msc;
  const failed = merchant.status === 'failed';
  const reserveHold = failed ? 0 : holdbackFor(merchant.reserve, beforeReserve, held, params.reserves);
  return {
    merchantId: merchant.id,
    captures: captures.length,
    gross,
    msc,
    interchange,
    margin: msc - interchange,
    refunds,
    recoveries,
    carried,
    reserveHold,
    payout: failed ? 0 : Math.max(0, beforeReserve - reserveHold),
  };
}

/** What is owed to the merchant from batches that have run and are not yet paid, oldest first. */
export function pendingPayouts(state: GameState, merchantId: string): { readonly batchId: string; readonly amount: Pence }[] {
  const pending: { batchId: string; amount: Pence }[] = [];
  for (const batch of state.settlement.batches) {
    for (const line of batch.merchants) {
      if (unpaid(batch, line) && line.merchantId === merchantId && line.payout - line.recovered > 0) pending.push({ batchId: batch.id, amount: line.payout - line.recovered });
    }
  }
  return pending;
}

/** Chargeback recoveries taken from the merchant's unsettled funds that the next batch nets. */
export function pendingRecoveries(state: GameState, merchantId: string): Chargeback[] {
  return state.disputes.items.filter((c) => c.merchantId === merchantId && c.recovery !== null && c.recovery.fromNextBatch > 0 && c.recovery.batchId === null);
}

/**
 * The merchant's unsettled funds a chargeback can be recovered from (R31): its payouts not yet paid,
 * and what the next batch would pay it before its reserve hold. Never below 0.
 */
export function unsettledFunds(state: GameState, merchantId: string, params: Params): { readonly payouts: Pence; readonly nextBatch: Pence; readonly total: Pence } {
  const merchant = state.merchants.find((m) => m.id === merchantId);
  if (merchant === undefined) throw new RangeError(`no merchant ${merchantId}`);
  const owed = 0 - balance(state.ledger, merchantAccount(merchantId, 'unsettled'));
  const payouts = pendingPayouts(state, merchantId).reduce((sum, p) => sum + p.amount, 0);
  const gross = unsettledCaptures(state)
    .filter((p) => p.merchantId === merchantId)
    .reduce((sum, p) => sum + p.signals.amount, 0);
  const mscDue = applyBps(gross, merchantType(params.merchants, merchant.type).mscBps);
  const nextBatch = Math.max(0, owed - payouts - mscDue);
  return { payouts, nextBatch, total: payouts + nextBatch };
}

/**
 * Takes `amount` of the merchant's unsettled funds for a recovery: from its unpaid payouts oldest
 * first, then from what the next batch would pay. Only records where it came from; the caller posts
 * the money. Throws if the funds do not cover it.
 */
export function takeFromUnsettled(state: GameState, merchantId: string, amount: Pence, params: Params): { state: GameState; fromPayouts: Pence; fromNextBatch: Pence } {
  const funds = unsettledFunds(state, merchantId, params);
  if (!(amount >= 0) || amount > funds.total) throw new RangeError(`${merchantId}'s unsettled funds cannot cover ${amount}`);
  let left = Math.min(amount, funds.payouts);
  const fromPayouts = left;
  if (left === 0) return { state, fromPayouts: 0, fromNextBatch: amount };
  const batches = state.settlement.batches.map((batch) => {
    if (left === 0) return batch;
    let changed = false;
    const merchants = batch.merchants.map((line) => {
      if (!unpaid(batch, line) || line.merchantId !== merchantId || left === 0) return line;
      const take = Math.min(left, line.payout - line.recovered);
      if (take <= 0) return line;
      left -= take;
      changed = true;
      return { ...line, recovered: line.recovered + take };
    });
    return changed ? { ...batch, merchants } : batch;
  });
  return { state: { ...state, settlement: { ...state.settlement, batches } }, fromPayouts, fromNextBatch: amount - fromPayouts };
}

/** What a run now would settle: one line per merchant with captures, refunds or recoveries waiting, in merchant order. */
export function settlementPreview(state: GameState, params: Params): MerchantSettlement[] {
  const captures = unsettledCaptures(state);
  const lines: MerchantSettlement[] = [];
  for (const merchant of state.merchants) {
    const own = captures.filter((p) => p.merchantId === merchant.id);
    const refunds = pendingRefunds(state, merchant.id).reduce((sum, r) => sum + r.amount, 0);
    const recoveries = pendingRecoveries(state, merchant.id).reduce((sum, c) => sum + (c.recovery?.fromNextBatch ?? 0), 0);
    if (own.length === 0 && refunds === 0 && recoveries === 0) continue;
    const gross = own.reduce((sum, p) => sum + p.signals.amount, 0);
    const owed = 0 - balance(state.ledger, merchantAccount(merchant.id, 'unsettled'));
    const payouts = pendingPayouts(state, merchant.id).reduce((sum, p) => sum + p.amount, 0);
    const carried = owed - payouts - gross + refunds + recoveries;
    lines.push(merchantSettlement(merchant, own, reserveHeld(state.ledger, merchant.id), params, { refunds, recoveries, carried }));
  }
  return lines;
}

/** Why settlement cannot run now, or null when it can. */
export function settlementError(state: GameState): string | null {
  if (state.settlement.lastRunDay === state.clock.day) return `settlement already ran on day ${state.clock.day}; later captures go in the next business day's batch`;
  return null;
}

const nonZero = (lines: PostingLine[]) => lines.filter((l) => l.amount !== 0);

/** Runs today's settlement batch for `by`. Check `settlementError` first. */
export function runSettlement(state: GameState, params: Params, by: Holder = 'player'): { state: GameState; events: SettlementEvent[] } {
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
    const moves = nonZero([
      // The network nets the merchant's refunds from what it pays for its captures.
      { account: 'networkSettlement', amount: line.refunds - line.gross },
      { account: 'cash', amount: line.gross - line.interchange - line.refunds },
      { account: unsettled, amount: line.msc },
      { account: 'margin', amount: -line.margin },
    ]);
    let postingId: string | null = null;
    if (moves.length > 0) {
      const made = post(next.ledger, {
        day,
        minute,
        memo: `Settlement ${batchId}: ${merchant.name}, ${line.captures} capture${line.captures === 1 ? '' : 's'}${line.refunds > 0 ? `, ${formatCount(pendingRefunds(next, merchant.id).length, 'refund')} netted` : ''}`,
        lines: moves,
      });
      next = { ...next, ledger: made.ledger };
      postingId = made.posting.id;
    }
    let holdId: string | null = null;
    if (line.reserveHold > 0) {
      next = takeHold(next, merchant, line.reserveHold, { batchId, day, minute }, params, reserveEvents);
      holdId = next.reserves.holds[next.reserves.holds.length - 1].id;
    }
    settled.push({ ...line, recovered: 0, postingId, holdId, payoutPostingId: null });
  }
  next = markBatched(next, new Set(lines.map((l) => l.merchantId)), batchId);
  // The network's report for the batch is compared with the ledger (R34).
  const breaks = findBreaks(next, batchId, captures, params);
  next = breaks.state;
  const batch: SettlementBatch = { id: batchId, day, minute, by, paymentIds: captures.map((p) => p.id), merchants: settled, payoutDay: day + 1, paidDay: null };
  events.push({
    type: 'settlementRan',
    batchId,
    day,
    payoutDay: batch.payoutDay,
    captures: captures.length,
    payout: settled.reduce((sum, m) => sum + m.payout, 0),
    margin: settled.reduce((sum, m) => sum + m.margin, 0),
  });
  events.push(...reserveEvents, ...breaks.events);
  next = { ...next, settlement: { ...next.settlement, batches: [...next.settlement.batches, batch], lastRunDay: day, nextBatchSeq: next.settlement.nextBatchSeq + 1 } };
  return { state: next, events };
}

const formatCount = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;

// The refunds and recoveries a batch netted are marked with it, so the next batch does not net them again.
function markBatched(state: GameState, merchantIds: ReadonlySet<string>, batchId: string): GameState {
  const refunds = state.refunds.items.map((r) => (r.batchId === null && merchantIds.has(r.merchantId) ? { ...r, batchId } : r));
  const items = state.disputes.items.map((c) =>
    c.recovery !== null && c.recovery.fromNextBatch > 0 && c.recovery.batchId === null && merchantIds.has(c.merchantId) ? { ...c, recovery: { ...c.recovery, batchId } } : c,
  );
  return { ...state, refunds: { ...state.refunds, items: refunds }, disputes: { ...state.disputes, items } };
}

/**
 * At the open of business day `day`, pays every batch's merchants whose payout day has come, less
 * what was recovered from it. A failed merchant's payout is withheld. A payout an open
 * reconciliation break holds is not paid, and its merchant loses satisfaction, once an open however
 * many of its payouts are held (R34, R43); it is paid at the first open after its breaks close.
 */
export function payDuePayouts(state: GameState, day: number, params: Params): { state: GameState; events: SettlementEvent[] } {
  const events: SettlementEvent[] = [];
  const heldEvents: SettlementEvent[] = [];
  const heldMerchants = new Set<string>();
  let ledger = state.ledger;
  let changed = false;
  const batches = state.settlement.batches.map((batch) => {
    const due = batch.paidDay === null ? batch.payoutDay <= day : batch.merchants.some(isHeld);
    if (!due) return batch;
    changed = true;
    const merchants = batch.merchants.map((line): SettledMerchant => {
      if (!unpaid(batch, line)) return line;
      const amount = line.payout - line.recovered;
      const merchant = state.merchants.find((m) => m.id === line.merchantId) as Merchant;
      if (amount > 0 && merchant.status !== 'failed' && payoutHeld(state, batch.id, merchant.id)) {
        const breakIds = openBreaks(state).filter((b) => b.batchId === batch.id && b.merchantId === merchant.id).map((b) => b.id);
        heldEvents.push({ type: 'payoutHeld', batchId: batch.id, merchantId: merchant.id, amount, breakIds });
        heldMerchants.add(merchant.id);
        return line.held === undefined ? { ...line, held: { day, releasedDay: null } } : line;
      }
      const released: SettledMerchant = line.held === undefined ? line : { ...line, held: { ...line.held, releasedDay: day } };
      if (amount <= 0) return released;
      if (merchant.status === 'failed') {
        events.push({ type: 'payoutWithheld', batchId: batch.id, merchantId: merchant.id, amount });
        return released;
      }
      const made = post(ledger, {
        day,
        minute: params.clock.openMinute,
        memo: `Payout to ${merchant.name} for ${batch.id}${line.recovered > 0 ? ', less chargeback recoveries' : ''}${line.held === undefined ? '' : ', released after reconciliation'}`,
        lines: [
          { account: merchantAccount(merchant.id, 'unsettled'), amount },
          { account: 'cash', amount: -amount },
        ],
      });
      ledger = made.ledger;
      events.push({ type: 'payoutPaid', batchId: batch.id, merchantId: merchant.id, amount, postingId: made.posting.id });
      return { ...released, payoutPostingId: made.posting.id };
    });
    return { ...batch, merchants, paidDay: batch.paidDay ?? day };
  });
  if (!changed) return { state, events };
  events.push(...heldEvents);
  const merchants = state.merchants.map((merchant) => {
    if (!heldMerchants.has(merchant.id)) return merchant;
    const lower = withSatisfaction(merchant, -params.recon.heldPayoutPenalty);
    if (lower !== merchant) events.push({ type: 'merchantSatisfactionChanged', merchantId: merchant.id, from: merchant.satisfaction, to: lower.satisfaction, cause: 'heldPayout', day });
    return lower;
  });
  return { state: { ...state, ledger, merchants: heldMerchants.size === 0 ? state.merchants : merchants, settlement: { ...state.settlement, batches } }, events };
}

/**
 * At the cutoff of business day `day`: if settlement has not run that day, the captures waiting for
 * it slip to the next day's batch, so each merchant with one is paid a business day later and loses
 * satisfaction for it (R35). A failed merchant, whose payouts are withheld, is not delayed.
 */
export function endSettlementDay(state: GameState, day: number, params: Params): { state: GameState; events: SettlementEvent[] } {
  if (state.settlement.lastRunDay === day) return { state, events: [] };
  // A failed merchant is paid nothing, so no payout of its is delayed.
  const failed = new Set(state.merchants.filter((m) => m.status === 'failed').map((m) => m.id));
  const lines = settlementPreview(state, params).filter((l) => l.captures > 0 && !failed.has(l.merchantId));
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
