// The authorisation queue, as a payments analyst works it. Their queue is every pending payment,
// oldest first, shared with any other payments analyst; a payment the player or a rule held for
// review is the player's. An approval captures the payment just as the player's does, so its
// chargeback and refund fates are settled from its hidden truth (R25, R26). An escalation holds the
// payment for the player, who has until the end of the business day before it is declined as
// abandoned (R23, R54).

import type { Params } from '../../../params/params.ts';
import { scheduleChargeback } from '../../disputes.ts';
import { merchantType } from '../../merchants.ts';
import { decidePayment, findMerchant, type Payment } from '../../payments.ts';
import { scheduleRefund } from '../../refunds.ts';
import type { GameState } from '../../state.ts';
import type { StaffMember } from '../hiring.ts';
import type { SignalValues } from '../rules.ts';
import type { StationWork, WorkApplied } from '../work.ts';

function payment(state: GameState, id: string): Payment {
  const found = state.payments.items.find((p) => p.id === id);
  if (found === undefined) throw new RangeError(`no payment ${id}`);
  return found;
}

/** A payment's signals as the rules see them: the ones the authorisation panel shows (R22). */
export function authSignals(state: GameState, p: Payment, params: Params): SignalValues {
  const merchant = findMerchant(state, p.merchantId);
  const s = p.signals;
  return {
    amount: s.amount,
    riskScore: s.riskScore,
    crossBorder: s.cardCountry !== s.ipCountry ? 'yes' : 'no',
    threeDs: s.threeDs,
    cardAgeDays: s.cardAgeDays,
    velocity24h: s.velocity24h,
    merchantMonths: merchant.monthsTrading,
    merchantRisk: merchantType(params.merchants, merchant.type).riskCategory,
  };
}

export const AUTH_WORK: StationWork = {
  station: 'authorisation',
  queue: (state) => state.payments.items.filter((p) => p.status === 'pending').map((p) => p.id),
  queueSize: (state, _member, sharing) => Math.ceil(state.payments.items.filter((p) => p.status === 'pending').length / sharing),
  signals: (state, id, params) => authSignals(state, payment(state, id), params),
  // The right call is the truth the signals only hint at: decline fraud, approve the genuine.
  rightCall: (state, id) => (payment(state, id).truth.fraudulent ? 'decline' : 'approve'),
  // Approving fraud costs a chargeback; declining a genuine payment costs its margin and the merchant's goodwill.
  costly: (state, id, done) => {
    const p = payment(state, id);
    return (done === 'approve' && p.truth.fraudulent) || (done === 'decline' && !p.truth.fraudulent);
  },
  deadline: (state, _id, params) => ({ day: state.clock.day, minute: params.clock.cutoffMinute }),
  apply(state: GameState, id: string, done, member: StaffMember, params: Params): WorkApplied {
    const by = member.id as `staff-${number}`;
    if (done === 'escalate') return decidePayment(state, id, 'hold', params);
    if (done === 'decline') return decidePayment(state, id, 'decline', params, by);
    if (done !== 'approve') throw new RangeError(`a payments analyst cannot ${done} a payment`);
    const result = decidePayment(state, id, 'approve', params, by);
    const captured = payment(result.state, id);
    return { state: scheduleRefund(scheduleChargeback(result.state, captured, params), captured, params), events: result.events };
  },
};

