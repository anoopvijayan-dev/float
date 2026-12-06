// A seeded sweep of random play with merchants failing and leaving often (R32, R43, P2, P4, P5),
// checked after every step against a book kept from the events alone:
// - a failed or departed merchant sends no payment after the day it stopped, and a failed one is
//   paid no payout and makes no refund after the day it failed;
// - chargebacks keep arriving on their past payments, never after their window has closed;
// - P4: a recovery takes from your cash only once the merchant's unsettled funds and reserve are both gone;
// - P2 for every merchant, to the penny;
// - P5: each hold is released once, never before its day, a failed merchant's not before its last
//   chargeback window has closed and a departed one's fixed reserve not before its window after it left,
//   and either only at the first open after that with none of its chargebacks still unresolved.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { balance, merchantAccount, trialBalance } from '../../src/sim/ledger.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { reserveHeld } from '../../src/sim/reserves.ts';
import { unsettledFunds } from '../../src/sim/settlement.ts';
import { createInitialState } from '../../src/sim/state.ts';

const SEED = 20261209;
const GAMES = 200;
// Merchants fail often, refund often, and leave after a few false declines or late payouts.
const TYPES = Object.fromEntries(
  Object.entries(PARAMS.merchants.types).map(([k, t]) => [
    k,
    { ...t, failureBps: { minBps: 300, maxBps: 1_500 }, refundBps: { minBps: 500, maxBps: 2_000 }, fraudBps: { minBps: 800, maxBps: 2_000 } },
  ]),
) as unknown as typeof PARAMS.merchants.types;
const P: Params = { ...PARAMS, merchants: { ...PARAMS.merchants, leaveBelowSatisfaction: 60, types: TYPES } };

function rand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

interface Book {
  captured: number;
  paidOut: number;
  refunded: number;
  returned: number;
  fromCash: number;
}

describe(`merchant failure and churn against an independent book (seed ${SEED}, ${GAMES} games)`, () => {
  it('stops a failed merchant’s payments, payouts and refunds, keeps its reserve, and keeps P2, P4 and P5', () => {
    const r = rand(SEED);
    const failures: string[] = [];
    const stats = { withdrawn: 0, failed: 0, left: 0, lateChargebacks: 0, fromWithheld: 0, fromReserveAfterFailure: 0, fromCashAfterFailure: 0, withheld: 0, failedReleases: 0, leftReleases: 0, waitedReleases: 0 };
    for (let g = 0; g < GAMES && failures.length < 5; g++) {
      const seed = int(r, 0, 2 ** 32 - 1);
      const fail = (what: string) => failures.push(`seed ${seed}: ${what}`);
      let s = createInitialState(seed, P);
      const book = new Map<string, Book>(s.merchants.map((m) => [m.id, { captured: 0, paidOut: 0, refunded: 0, returned: 0, fromCash: 0 }]));
      const stopped = new Map<string, { kind: 'failed' | 'left'; day: number }>();
      const released = new Map<string, number>();
      // Chargebacks unresolved, by id, to their merchant; and each merchant's opens at which one was.
      const openCb = new Map<string, string>();
      const blocked = new Map<string, Set<number>>();
      // A hold that waits for chargebacks goes at the first open from `from` with none unresolved.
      const firstClear = (merchantId: string, from: number) => {
        let d = from;
        while (blocked.get(merchantId)?.has(d) === true) d++;
        return d;
      };
      let c = 0;
      const days = int(r, 8, 26);
      while (s.clock.day <= days && failures.length < 5) {
        const roll = r();
        const queue = authorisationQueue(s);
        const disputes = disputesQueue(s);
        let command: Command | null = null;
        if (roll < 0.4 && queue.length > 0) {
          command = { id: `c${c++}`, type: r() < 0.7 ? 'approvePayment' : 'declinePayment', payload: { paymentId: queue[int(r, 0, queue.length - 1)].id } };
        } else if (roll < 0.5 && disputes.length > 0) {
          const target = disputes[int(r, 0, disputes.length - 1)];
          command =
            r() < 0.6 || target.available.length === 0
              ? { id: `c${c++}`, type: 'acceptChargeback', payload: { chargebackId: target.id } }
              : { id: `c${c++}`, type: 'fightChargeback', payload: { chargebackId: target.id, evidence: [target.available[0]] } };
        } else if (roll < 0.57) {
          command = { id: `c${c++}`, type: 'runSettlement', payload: {} };
        }
        const out = command === null ? tick(s, int(r, 1, 70_000), P) : applyCommand(s, command, P);
        s = out.state;
        const cashParts: string[] = [];
        for (const e of out.events) {
          if (e.type === 'dayStarted') for (const m of openCb.values()) blocked.set(m, (blocked.get(m) ?? new Set()).add(e.day));
          if (e.type === 'chargebackArrived') openCb.set(e.chargebackId, e.merchantId);
          if (e.type === 'chargebackAccepted' || e.type === 'chargebackWon' || e.type === 'chargebackLost' || e.type === 'chargebackLostByDefault') openCb.delete(e.chargebackId);
          if (e.type === 'merchantFailed' || e.type === 'merchantLeft') {
            if (stopped.has(e.merchantId)) fail(`${e.merchantId} stopped twice`);
            stopped.set(e.merchantId, { kind: e.type === 'merchantFailed' ? 'failed' : 'left', day: e.day });
            const m = s.merchants.find((x) => x.id === e.merchantId)!;
            if (e.type === 'merchantFailed') {
              stats.failed++;
              if (m.status !== 'failed' || m.failedDay !== e.day) fail(`${m.id} failed event without failed status`);
            } else {
              stats.left++;
              if (m.status !== 'left' || m.leftDay !== e.day || e.satisfaction >= P.merchants.leaveBelowSatisfaction) fail(`${m.id} left at ${e.satisfaction}`);
            }
          }
          if (e.type === 'paymentArrived' || e.type === 'paymentCaptured') {
            const payment = s.payments.items.find((p) => p.id === e.paymentId)!;
            const stop = stopped.get(payment.merchantId);
            if (stop !== undefined) fail(`${e.type} ${payment.id} for ${payment.merchantId} on day ${s.clock.day}, which stopped on day ${stop.day}`);
          }
          if (e.type === 'paymentDeclined' && e.reason === 'merchantStopped') {
            stats.withdrawn++;
            if (stopped.get(e.merchantId)?.day !== s.clock.day) fail(`${e.paymentId} withdrawn while ${e.merchantId} is trading`);
          }
          if (e.type === 'paymentCaptured') book.get(e.merchantId)!.captured += e.amount;
          if (e.type === 'payoutPaid') {
            book.get(e.merchantId)!.paidOut += e.amount;
            if (stopped.get(e.merchantId)?.kind === 'failed') fail(`${e.merchantId} paid ${e.amount} after it failed`);
          }
          if (e.type === 'payoutWithheld') {
            stats.withheld++;
            if (stopped.get(e.merchantId)?.kind !== 'failed') fail(`${e.merchantId} payout withheld while it has not failed`);
          }
          if (e.type === 'refundMade') {
            book.get(e.merchantId)!.refunded += e.amount;
            if (stopped.get(e.merchantId)?.kind === 'failed') fail(`${e.merchantId} refunded after it failed`);
          }
          if (e.type === 'chargebackArrived') {
            const cb = s.disputes.items.find((x) => x.id === e.chargebackId)!;
            const approved = s.payments.items.find((p) => p.id === e.paymentId)!.decision!.day;
            if (cb.arrivedDay > approved + P.disputes.windowDays || cb.arrivedDay <= approved) fail(`${e.chargebackId} arrived on day ${cb.arrivedDay} for a payment approved on day ${approved}`);
            if (stopped.has(e.merchantId)) stats.lateChargebacks++;
          }
          if (e.type === 'reserveReleased') {
            const b = book.get(e.merchantId)!;
            b.paidOut += e.amount;
            released.set(e.holdId, (released.get(e.holdId) ?? 0) + 1);
            const hold = s.reserves.holds.find((h) => h.id === e.holdId)!;
            const used = s.reserves.uses.filter((u) => u.holdId === e.holdId).reduce((a, u) => a + u.amount, 0);
            if (e.amount !== hold.amount - used) fail(`${e.holdId} released ${e.amount} of ${hold.amount} with ${used} used`);
            const stop = stopped.get(e.merchantId);
            const day = s.clock.day;
            if (stop?.kind === 'failed') {
              stats.failedReleases++;
              const at = firstClear(e.merchantId, stop.day + P.reserves.failedReleaseAfterDays);
              if (at > stop.day + P.reserves.failedReleaseAfterDays) stats.waitedReleases++;
              if (day !== at) fail(`${e.holdId} of failed ${e.merchantId} released on day ${day}, failed on ${stop.day}, due ${at}`);
            } else if (hold.kind === 'fixed') {
              const at = stop === undefined ? null : firstClear(e.merchantId, Math.max(stop.day + P.reserves.fixedReleaseAfterDays, hold.takenDay + 1));
              if (at !== null && stop !== undefined && at > Math.max(stop.day + P.reserves.fixedReleaseAfterDays, hold.takenDay + 1)) stats.waitedReleases++;
              if (day !== at) fail(`fixed ${e.holdId} released on day ${day}, due ${at}`);
              stats.leftReleases++;
            } else if (day !== hold.releaseDay) fail(`rolling ${e.holdId} released on day ${day}, due ${hold.releaseDay}`);
          }
          if (e.type === 'chargebackRecovered') {
            const b = book.get(e.merchantId)!;
            b.returned += e.total;
            b.fromCash += e.fromCash;
            if (e.fromCash > 0) cashParts.push(e.merchantId);
            if (stopped.get(e.merchantId)?.kind === 'failed') {
              stats.fromWithheld += e.fromUnsettled;
              stats.fromReserveAfterFailure += e.fromReserve;
              stats.fromCashAfterFailure += e.fromCash;
            }
          }
        }
        // P4: cash covered a part only if the merchant then had no unsettled funds and no reserve left.
        for (const m of cashParts) {
          const funds = unsettledFunds(s, m, P).total;
          const held = reserveHeld(s.ledger, m);
          if (funds !== 0 || held !== 0) fail(`a recovery for ${m} took cash with ${funds} unsettled and ${held} reserve left`);
        }
        if (trialBalance(s.ledger) !== 0n) fail('ledger does not balance');
        for (const m of s.merchants) {
          const b = book.get(m.id)!;
          let charges = 0;
          for (const batch of s.settlement.batches) for (const l of batch.merchants) if (l.merchantId === m.id) charges += l.margin + l.interchange;
          const unsettled = 0 - balance(s.ledger, merchantAccount(m.id, 'unsettled'));
          const reserve = reserveHeld(s.ledger, m.id);
          const left = b.captured + b.fromCash;
          const right = b.paidOut + unsettled + reserve + charges + b.refunded + b.returned;
          if (left !== right) fail(`day ${s.clock.day} ${m.id}: P2 ${left} != ${right}`);
          if (reserve < 0) fail(`${m.id} reserve below 0`);
          const stop = stopped.get(m.id);
          if ((stop?.kind ?? 'active') !== m.status) fail(`${m.id} is ${m.status}, book says ${stop?.kind ?? 'active'}`);
        }
      }
      for (const [holdId, n] of released) if (n !== 1) fail(`${holdId} released ${n} times`);
    }
    console.log(`merchant sweep seed ${SEED}: ${JSON.stringify(stats)}`);
    expect(failures).toEqual([]);
    // The sweep reaches failure, churn, withheld payouts, late chargebacks and every part of the waterfall after a failure.
    expect(stats.failed).toBeGreaterThan(30);
    expect(stats.left).toBeGreaterThan(30);
    expect(stats.withheld).toBeGreaterThan(5);
    expect(stats.lateChargebacks).toBeGreaterThan(20);
    expect(stats.fromWithheld).toBeGreaterThan(0);
    expect(stats.fromReserveAfterFailure).toBeGreaterThan(0);
    expect(stats.fromCashAfterFailure).toBeGreaterThan(0);
    expect(stats.failedReleases).toBeGreaterThan(0);
    expect(stats.withdrawn).toBeGreaterThan(0);
    expect(stats.leftReleases).toBeGreaterThan(0);
  });
});
