// Merchants and their hidden profiles (R24). Each merchant has a visible face (name, type, risk
// category, months trading) and a hidden profile of rates drawn once from its type's ranges: the
// chance a payment is fraud, that a genuine one is disputed or refunded, and that the merchant fails.
// Payments draw their truth from the profile; the player only ever sees signals that hint at it.
// Each merchant is signed up with a reserve setting (R36), which the player can change later.

import { MERCHANT_TYPE_IDS, type MerchantParams, type MerchantTypeId, type MerchantTypeParams, type RateRange, type ReserveParams, type ReserveSetting } from '../params/params.ts';
import { merchantName } from './names.ts';
import { nextIntBetween, type RngState } from './rng.ts';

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
  /** `left`: it no longer takes payments; its reserve stays until its release (R36, R43). */
  readonly status: 'active' | 'left';
  /** The business day it left, or null while it is active. */
  readonly leftDay: number | null;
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
