// Merchants and their hidden profiles (R24). Each merchant has a visible face (name, type, risk
// category, months trading) and a hidden profile of rates drawn once from its type's ranges: the
// chance a payment is fraud, that a genuine one is disputed or refunded, and that the merchant fails.
// Payments draw their truth from the profile; the player only ever sees signals that hint at it.
// Each merchant is signed up with a reserve setting (R36), which the player can change later.
//
// At each open a trading merchant may fail, at its hidden failure rate (R32): its payments and
// payouts stop, its reserve is kept until its last chargeback window has closed, and chargebacks on
// its past payments keep arriving, recovered from the funds it was not paid, then its reserve, and
// only then from your cash. A merchant whose satisfaction has fallen below the threshold leaves
// instead (R43): it is paid what it is owed, its reserve is released after the hold period, and
// chargebacks keep arriving while their windows are open. Failure is drawn first, from its own stream.

import {
  MERCHANT_TYPE_IDS,
  type MerchantParams,
  type MerchantTypeId,
  type MerchantTypeParams,
  type Params,
  type RateRange,
  type ReserveParams,
  type ReserveSetting,
} from '../params/params.ts';
import { balance, merchantAccount } from './ledger.ts';
import type { Pence } from './money.ts';
import { merchantName } from './names.ts';
import { reserveHeld } from './reserves.ts';
import { chanceBps, nextIntBetween, type RngState } from './rng.ts';
import type { GameState } from './state.ts';

export const SATISFACTION_MAX = 100;

export interface MerchantProfile {
  readonly fraudBps: number;
  readonly disputeBps: number;
  readonly refundBps: number;
  readonly failureBps: number;
}

export interface Merchant {
  readonly id: string;
  readonly name: string;
  readonly type: MerchantTypeId;
  readonly monthsTrading: number;
  /** The first business day the merchant sends payments. */
  readonly firstPaymentDay: number;
  /** From 0 to SATISFACTION_MAX. */
  readonly satisfaction: number;
  /**
   * `left`: it no longer takes payments; it is paid what it is owed and its reserve stays until its
   * release (R36, R43). `failed`: no more payments or payouts, and its reserve is kept (R32).
   */
  readonly status: 'active' | 'left' | 'failed';
  /** The business day it left, or null if it has not left. */
  readonly leftDay: number | null;
  /** The business day it failed, or null if it has not failed. */
  readonly failedDay: number | null;
  /** How its reserve is held from each payout from the next settlement batch on (R36). */
  readonly reserve: ReserveSetting;
  /** Hidden from the player: never shown in a panel. */
  readonly profile: MerchantProfile;
}

export function merchantType(params: MerchantParams, type: MerchantTypeId): MerchantTypeParams {
  return params.types[type];
}

function drawRate(rng: RngState, range: RateRange): { value: number; rng: RngState } {
  return nextIntBetween(rng, range.minBps, range.maxBps);
}

/** A new merchant of `type`, with its hidden profile drawn from the type's ranges. */
export function createMerchant(
  rng: RngState,
  params: MerchantParams,
  input: {
    readonly id: string;
    readonly type: MerchantTypeId;
    readonly firstPaymentDay: number;
    readonly takenNames: ReadonlySet<string>;
    readonly reserve: ReserveSetting;
  },
): { merchant: Merchant; rng: RngState } {
  const t = merchantType(params, input.type);
  let r = rng;
  const name = merchantName(r, input.type, input.takenNames);
  r = name.rng;
  const months = nextIntBetween(r, params.monthsTrading.min, params.monthsTrading.max);
  r = months.rng;
  const fraud = drawRate(r, t.fraudBps);
  r = fraud.rng;
  const dispute = drawRate(r, t.disputeBps);
  r = dispute.rng;
  const refund = drawRate(r, t.refundBps);
  r = refund.rng;
  const failure = drawRate(r, t.failureBps);
  r = failure.rng;
  return {
    merchant: {
      id: input.id,
      name: name.value,
      type: input.type,
      monthsTrading: months.value,
      firstPaymentDay: input.firstPaymentDay,
      satisfaction: params.satisfactionStart,
      status: 'active',
      leftDay: null,
      failedDay: null,
      reserve: input.reserve,
      profile: { fraudBps: fraud.value, disputeBps: dispute.value, refundBps: refund.value, failureBps: failure.value },
    },
    rng: r,
  };
}

/**
 * The merchants a new game starts with: `startingCount` of each type, sending payments from day 1,
 * each with its type's starting reserve.
 */
export function createStartingMerchants(rng: RngState, params: MerchantParams, reserves: ReserveParams): { merchants: Merchant[]; rng: RngState } {
  const merchants: Merchant[] = [];
  const taken = new Set<string>();
  let r = rng;
  for (const type of MERCHANT_TYPE_IDS) {
    for (let i = 0; i < params.types[type].startingCount; i++) {
      const made = createMerchant(r, params, { id: `m${merchants.length + 1}`, type, firstPaymentDay: 1, takenNames: taken, reserve: reserves.starting[type] });
      r = made.rng;
      taken.add(made.merchant.name);
      merchants.push(made.merchant);
    }
  }
  return { merchants, rng: r };
}

/** The merchant with its satisfaction moved by `delta`, kept from 0 to SATISFACTION_MAX. */
export function withSatisfaction(merchant: Merchant, delta: number): Merchant {
  const satisfaction = Math.min(SATISFACTION_MAX, Math.max(0, merchant.satisfaction + delta));
  return satisfaction === merchant.satisfaction ? merchant : { ...merchant, satisfaction };
}

export type MerchantEvent =
  | {
      readonly type: 'merchantFailed';
      readonly merchantId: string;
      readonly day: number;
      /** What it was owed when it failed, now withheld against its chargebacks. */
      readonly withheld: Pence;
      readonly reserveHeld: Pence;
      /** The business day what is left of its reserve is released. */
      readonly reserveReleaseDay: number;
    }
  | { readonly type: 'merchantLeft'; readonly merchantId: string; readonly day: number; readonly satisfaction: number; readonly threshold: number };

/**
 * At the open of business day `day`, before its payments are scheduled: each merchant trading by
 * then fails at its hidden failure rate, and each one still trading whose satisfaction is below the
 * threshold leaves.
 */
export function startMerchantsDay(state: GameState, day: number, params: Params): { state: GameState; events: MerchantEvent[] } {
  const events: MerchantEvent[] = [];
  let rng = state.merchantRng;
  const threshold = params.merchants.leaveBelowSatisfaction;
  const merchants = state.merchants.map((merchant): Merchant => {
    if (merchant.status !== 'active' || merchant.firstPaymentDay > day) return merchant;
    const draw = chanceBps(rng, merchant.profile.failureBps);
    rng = draw.rng;
    if (draw.value) {
      const owed = 0 - balance(state.ledger, merchantAccount(merchant.id, 'unsettled'));
      events.push({
        type: 'merchantFailed',
        merchantId: merchant.id,
        day,
        withheld: Math.max(0, owed),
        reserveHeld: reserveHeld(state.ledger, merchant.id),
        reserveReleaseDay: day + params.reserves.failedReleaseAfterDays,
      });
      return { ...merchant, status: 'failed', failedDay: day };
    }
    if (merchant.satisfaction < threshold) {
      events.push({ type: 'merchantLeft', merchantId: merchant.id, day, satisfaction: merchant.satisfaction, threshold });
      return { ...merchant, status: 'left', leftDay: day };
    }
    return merchant;
  });
  if (events.length === 0 && rng === state.merchantRng) return { state, events };
  return { state: { ...state, merchantRng: rng, merchants: events.length === 0 ? state.merchants : merchants }, events };
}
