// Merchant reserves (R36, P5). A reserve is the merchant's money, held by you against its future
// chargebacks. Each settlement batch takes a hold from the merchant's payout by its reserve setting:
// rolling holds a share of each payout and releases each hold once its hold period has passed;
// fixed holds a share of each payout until the reserve reaches its target, and releases it all once
// the merchant has left and its window has closed. Every hold is its own record, released exactly
// once, never before its day. A change of setting applies from the next batch; money already held
// keeps the terms it was held under.

import type { Params, ReserveParams, ReserveSetting } from '../params/params.ts';
import { minuteOfDay } from './clock.ts';
import { balance, merchantAccount, post, type LedgerState } from './ledger.ts';
import type { Merchant } from './merchants.ts';
import { applyBps, type Pence } from './money.ts';
import type { GameState } from './state.ts';

export interface ReserveHold {
  readonly id: string;
  readonly merchantId: string;
  /** The setting's kind when the hold was taken: it keeps those terms. */
  readonly kind: ReserveSetting['kind'];
  readonly amount: Pence;
  readonly batchId: string;
  readonly takenDay: number;
  readonly postingId: string;
  /** Rolling: the business day it is released. Fixed: null, as it waits for the merchant to leave. */
  readonly releaseDay: number | null;
  readonly releasedDay: number | null;
  readonly releasePostingId: string | null;
}

export interface ReserveChange {
  readonly merchantId: string;
  readonly day: number;
  readonly minute: number;
  readonly from: ReserveSetting;
  readonly to: ReserveSetting;
}

export interface ReservesState {
  /** Every hold ever taken, oldest first. */
  readonly holds: readonly ReserveHold[];
  /** Every change of a merchant's reserve setting, oldest first. */
  readonly changes: readonly ReserveChange[];
  readonly nextHoldSeq: number;
}

export const EMPTY_RESERVES: ReservesState = Object.freeze({ holds: Object.freeze([]), changes: Object.freeze([]), nextHoldSeq: 1 });

export type ReserveEvent =
  | {
      readonly type: 'reserveHeld';
      readonly holdId: string;
      readonly merchantId: string;
      readonly amount: Pence;
      readonly batchId: string;
      readonly releaseDay: number | null;
      readonly postingId: string;
    }
  | { readonly type: 'reserveReleased'; readonly holdId: string; readonly merchantId: string; readonly amount: Pence; readonly postingId: string }
  | { readonly type: 'reserveChanged'; readonly merchantId: string; readonly from: ReserveSetting; readonly to: ReserveSetting };

/** The reserve held from a merchant, from the ledger (a credit balance, so shown with its sign turned). */
export function reserveHeld(ledger: LedgerState, merchantId: string): Pence {
  // 0 − balance, not −balance, so an empty reserve is 0 and never −0.
  return 0 - balance(ledger, merchantAccount(merchantId, 'reserve'));
}

/**
 * What the reserve holds from a payout of `payout` (before the reserve) when `held` is already held.
 * Nothing is held from a payout of zero or less.
 */
export function holdbackFor(setting: ReserveSetting, payout: Pence, held: Pence, params: ReserveParams): Pence {
  if (payout <= 0) return 0;
  if (setting.kind === 'rolling') return applyBps(payout, setting.bps);
  return Math.min(applyBps(payout, params.fixedHoldBps), Math.max(0, setting.targetPence - held));
}

/** The business day a hold is released on, or null while that day is not yet known. */
export function holdReleaseDay(hold: ReserveHold, merchant: Merchant, params: ReserveParams): number | null {
  if (hold.releaseDay !== null) return hold.releaseDay;
  return merchant.leftDay === null ? null : merchant.leftDay + params.fixedReleaseAfterDays;
}

/** Posts a hold of `amount` from the merchant's unsettled funds into its reserve. `amount` must be above 0. */
export function takeHold(
  state: GameState,
  merchant: Merchant,
  amount: Pence,
  at: { readonly batchId: string; readonly day: number; readonly minute: number },
  params: Params,
  events: ReserveEvent[],
): GameState {
  if (!(amount > 0)) throw new RangeError(`a reserve hold must be above zero (got ${amount})`);
  const { ledger, posting } = post(state.ledger, {
    day: at.day,
    minute: at.minute,
    memo: `Reserve hold from ${merchant.name}'s payout, batch ${at.batchId}`,
    lines: [
      { account: merchantAccount(merchant.id, 'unsettled'), amount },
      { account: merchantAccount(merchant.id, 'reserve'), amount: -amount },
    ],
  });
  const kind = merchant.reserve.kind;
  const hold: ReserveHold = {
    id: `hold-${state.reserves.nextHoldSeq}`,
    merchantId: merchant.id,
    kind,
    amount,
    batchId: at.batchId,
    takenDay: at.day,
    postingId: posting.id,
    releaseDay: kind === 'rolling' ? at.day + params.reserves.rollingHoldDays : null,
    releasedDay: null,
    releasePostingId: null,
  };
  events.push({ type: 'reserveHeld', holdId: hold.id, merchantId: merchant.id, amount, batchId: at.batchId, releaseDay: hold.releaseDay, postingId: posting.id });
  return { ...state, ledger, reserves: { ...state.reserves, holds: [...state.reserves.holds, hold], nextHoldSeq: state.reserves.nextHoldSeq + 1 } };
}

/** At the open of business day `day`, pays every hold whose release day has come back to its merchant. */
export function releaseDueHolds(state: GameState, day: number, params: Params): { state: GameState; events: ReserveEvent[] } {
  const events: ReserveEvent[] = [];
  const byId = new Map(state.merchants.map((m) => [m.id, m]));
  let ledger = state.ledger;
  let changed = false;
  const holds = state.reserves.holds.map((hold) => {
    if (hold.releasedDay !== null) return hold;
    const merchant = byId.get(hold.merchantId);
    if (merchant === undefined) throw new RangeError(`hold ${hold.id} is for unknown merchant ${hold.merchantId}`);
    const due = holdReleaseDay(hold, merchant, params.reserves);
    if (due === null || due > day) return hold;
    const made = post(ledger, {
      day,
      minute: params.clock.openMinute,
      memo: `Reserve release to ${merchant.name}: hold ${hold.id} from day ${hold.takenDay}`,
      lines: [
        { account: merchantAccount(merchant.id, 'reserve'), amount: hold.amount },
        { account: 'cash', amount: -hold.amount },
      ],
    });
    ledger = made.ledger;
    changed = true;
    events.push({ type: 'reserveReleased', holdId: hold.id, merchantId: merchant.id, amount: hold.amount, postingId: made.posting.id });
    return { ...hold, releasedDay: day, releasePostingId: made.posting.id };
  });
  if (!changed) return { state, events };
  return { state: { ...state, ledger, reserves: { ...state.reserves, holds } }, events };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** The setting as given, checked and copied, or the reason it is refused. */
export function parseReserveSetting(value: unknown, params: ReserveParams): ReserveSetting | string {
  if (!isPlainObject(value)) return 'reserve must be a setting';
  if (value.kind === 'rolling') {
    const keys = Object.keys(value);
    if (keys.length !== 2 || !Object.hasOwn(value, 'bps')) return 'a rolling reserve takes only a share in basis points';
    const bps = value.bps;
    if (!Number.isSafeInteger(bps) || (bps as number) < 0 || (bps as number) > params.maxRollingBps) {
      return `a rolling reserve's share must be a whole number of basis points from 0 to ${params.maxRollingBps}`;
    }
    return { kind: 'rolling', bps: bps as number };
  }
  if (value.kind === 'fixed') {
    const keys = Object.keys(value);
    if (keys.length !== 2 || !Object.hasOwn(value, 'targetPence')) return 'a fixed reserve takes only a target in pence';
    const target = value.targetPence;
    if (!Number.isSafeInteger(target) || (target as number) <= 0 || (target as number) > params.maxFixedTargetPence) {
      return `a fixed reserve's target must be a whole number of pence from 1 to ${params.maxFixedTargetPence}`;
    }
    return { kind: 'fixed', targetPence: target as number };
  }
  return 'reserve kind must be rolling or fixed';
}

export function sameSetting(a: ReserveSetting, b: ReserveSetting): boolean {
  return a.kind === 'rolling' ? b.kind === 'rolling' && a.bps === b.bps : b.kind === 'fixed' && a.targetPence === b.targetPence;
}

/** Why the merchant's reserve cannot be set to `setting` now, or null when it can. */
export function reserveChangeError(state: GameState, merchantId: unknown, setting: ReserveSetting): string | null {
  if (typeof merchantId !== 'string' || merchantId.length === 0 || merchantId.length > 32) return 'merchant id must be 1 to 32 characters';
  const merchant = state.merchants.find((m) => m.id === merchantId);
  if (merchant === undefined) return `no merchant ${merchantId}`;
  if (merchant.status !== 'active') return `${merchant.name} has left`;
  if (sameSetting(merchant.reserve, setting)) return `${merchant.name}'s reserve is already set so`;
  return null;
}

/** Sets a merchant's reserve from the next settlement batch on. Check `reserveChangeError` first. */
export function changeReserve(state: GameState, merchantId: string, setting: ReserveSetting, params: Params): { state: GameState; events: ReserveEvent[] } {
  const error = reserveChangeError(state, merchantId, setting);
  if (error !== null) throw new RangeError(error);
  const merchant = state.merchants.find((m) => m.id === merchantId) as Merchant;
  const change: ReserveChange = { merchantId, day: state.clock.day, minute: minuteOfDay(state.clock, params.clock), from: merchant.reserve, to: setting };
  return {
    state: {
      ...state,
      merchants: state.merchants.map((m) => (m.id === merchantId ? { ...m, reserve: setting } : m)),
      reserves: { ...state.reserves, changes: [...state.reserves.changes, change] },
    },
    events: [{ type: 'reserveChanged', merchantId, from: merchant.reserve, to: setting }],
  };
}

/** How many times the merchant's reserve setting has been changed. */
export function reserveChangeCount(state: GameState, merchantId: string): number {
  return state.reserves.changes.filter((c) => c.merchantId === merchantId).length;
}
