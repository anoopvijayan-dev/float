// A seeded sweep of random play with refunds and lost chargebacks (R26, R31, P2, P4, P5, P11),
// checked after every step against a book kept from the events alone:
// - P2 for every merchant: captured plus what your cash covered equals what was paid to it, its
//   unsettled funds, its reserve still held, its service charges (margin plus interchange), and what
//   went back to its cardholders (refunds, and lost chargebacks with their fees);
// - P4: a recovery takes from your cash only once the merchant's unsettled funds and reserve are both gone;
// - P5: each hold is released at most once, never before its day, and only what recoveries left of it;
// - refunds carry no fee, raise no chargeback and never touch the chargeback accounts.
import { describe, expect, it } from 'vitest';
import { PARAMS, type ReserveSetting } from '../../src/params/params.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { balance, merchantAccount, trialBalance } from '../../src/sim/ledger.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { holdReleaseDay, reserveHeld } from '../../src/sim/reserves.ts';
import { unsettledFunds } from '../../src/sim/settlement.ts';
import { createInitialState } from '../../src/sim/state.ts';

const SEED = 20261208;
const GAMES = 150;
// Merchants refund often and chargebacks resolve quickly, so the sweep reaches every branch.
const TYPES = Object.fromEntries(
  Object.entries(PARAMS.merchants.types).map(([k, t]) => [k, { ...t, refundBps: { minBps: 1_000, maxBps: 3_000 }, fraudBps: { minBps: 800, maxBps: 2_000 } }]),
) as unknown as typeof PARAMS.merchants.types;
const P = { ...PARAMS, merchants: { ...PARAMS.merchants, types: TYPES } };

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

describe(`recovery and refunds against an independent book (seed ${SEED}, ${GAMES} games)`, () => {
  it('keeps P2 and P4 after every step, releases holds by P5, and never charges a fee for a refund', () => {
    const r = rand(SEED);
    const failures: string[] = [];
    const stats = { refunds: 0, recoveries: 0, fromUnsettled: 0, fromReserve: 0, fromCash: 0, cashOnly: 0, releases: 0, partial: 0 };
    const settings: ReserveSetting[] = [...P.reserves.choices];
    for (let g = 0; g < GAMES && failures.length < 5; g++) {
      const seed = int(r, 0, 2 ** 32 - 1);
      const fail = (what: string) => failures.push(`seed ${seed}: ${what}`);
      let s = createInitialState(seed, P);
      const book = new Map<string, Book>(s.merchants.map((m) => [m.id, { captured: 0, paidOut: 0, refunded: 0, returned: 0, fromCash: 0 }]));
      const released = new Map<string, number>();
      const refundedPayments = new Set<string>();
      let feesCharged = 0;
      let feesRecovered = 0;
      let c = 0;
      const days = int(r, 6, 22);
      while (s.clock.day <= days && failures.length < 5) {
        const roll = r();
        const queue = authorisationQueue(s);
        const disputes = disputesQueue(s);
        let command: Command | null = null;
        if (roll < 0.4 && queue.length > 0) {
          command = { id: `c${c++}`, type: r() < 0.85 ? 'approvePayment' : 'declinePayment', payload: { paymentId: queue[int(r, 0, queue.length - 1)].id } };
        } else if (roll < 0.5 && disputes.length > 0) {
          const target = disputes[int(r, 0, disputes.length - 1)];
          command =
            r() < 0.5 || target.available.length === 0
              ? { id: `c${c++}`, type: 'acceptChargeback', payload: { chargebackId: target.id } }
              : { id: `c${c++}`, type: 'fightChargeback', payload: { chargebackId: target.id, evidence: [target.available[0]] } };
        } else if (roll < 0.58) {
          command = { id: `c${c++}`, type: 'runSettlement', payload: {} };
        } else if (roll < 0.61) {
          const m = s.merchants[int(r, 0, s.merchants.length - 1)];
          command = { id: `c${c++}`, type: 'setReserve', payload: { merchantId: m.id, reserve: settings[int(r, 0, settings.length - 1)] } };
        }
        const before = s;
        const out = command === null ? tick(s, int(r, 1, 70_000), P) : applyCommand(s, command, P);
        s = out.state;
        const feeAccount = balance(s.ledger, 'chargebackFees');
        const cashParts: { merchantId: string; chargebackId: string }[] = [];
        for (const e of out.events) {
          if (e.type === 'paymentCaptured') book.get(e.merchantId)!.captured += e.amount;
          if (e.type === 'payoutPaid') book.get(e.merchantId)!.paidOut += e.amount;
          if (e.type === 'reserveReleased') {
            book.get(e.merchantId)!.paidOut += e.amount;
            released.set(e.holdId, (released.get(e.holdId) ?? 0) + 1);
            const hold = s.reserves.holds.find((h) => h.id === e.holdId)!;
            const used = s.reserves.uses.filter((u) => u.holdId === e.holdId).reduce((a, u) => a + u.amount, 0);
            if (e.amount !== hold.amount - used || e.amount <= 0) fail(`${e.holdId} released ${e.amount} of ${hold.amount} with ${used} used`);
            const due = holdReleaseDay(hold, s.merchants.find((m) => m.id === hold.merchantId)!, P.reserves);
            if (due === null || s.clock.day < due) fail(`${e.holdId} released on day ${s.clock.day} before its day ${due}`);
            if (used > 0) stats.partial++;
            stats.releases++;
          }
          if (e.type === 'refundMade') {
            book.get(e.merchantId)!.refunded += e.amount;
            if (refundedPayments.has(e.paymentId)) fail(`${e.paymentId} refunded twice`);
            refundedPayments.add(e.paymentId);
            const posting = s.ledger.postings.find((p) => p.id === e.postingId)!;
            if (posting.lines.some((l) => l.account === 'chargebackFees' || l.account === 'chargebackLosses' || l.account === 'cash')) fail(`${e.refundId} touched a chargeback account or cash`);
            stats.refunds++;
          }
          if (e.type === 'chargebackArrived') {
            if (refundedPayments.has(e.paymentId)) fail(`${e.paymentId} was refunded and then charged back`);
            feesCharged += e.fee;
          }
          if (e.type === 'chargebackRecovered') {
            const b = book.get(e.merchantId)!;
            const cb = s.disputes.items.find((x) => x.id === e.chargebackId)!;
            if (e.total !== cb.amount + cb.fee || e.fromUnsettled + e.fromReserve + e.fromCash !== e.total) fail(`${e.chargebackId} split does not add up`);
            if ([e.fromUnsettled, e.fromReserve, e.fromCash].some((n) => !Number.isSafeInteger(n) || n < 0)) fail(`${e.chargebackId} split has a part below 0`);
            b.returned += e.total;
            b.fromCash += e.fromCash;
            feesRecovered += e.fromUnsettled + e.fromReserve - Math.min(cb.amount, e.fromUnsettled + e.fromReserve);
            if (e.fromCash > 0) cashParts.push({ merchantId: e.merchantId, chargebackId: e.chargebackId });
            stats.recoveries++;
            stats.fromUnsettled += e.fromUnsettled;
            stats.fromReserve += e.fromReserve;
            stats.fromCash += e.fromCash;
            if (e.fromCash === e.total) stats.cashOnly++;
          }
        }
        // P4: cash covered a part only if, once this step's recoveries were taken, the merchant had nothing left
        // (within a step, no capture or hold can add to its funds after a recovery).
        for (const part of cashParts) {
          const funds = unsettledFunds(s, part.merchantId, P).total;
          const held = reserveHeld(s.ledger, part.merchantId);
          if (funds !== 0 || held !== 0) fail(`${part.chargebackId} took cash with ${funds} unsettled and ${held} reserve left`);
        }
        // An accept makes exactly one recovery: its split is worked again from the funds just before it,
        // unsettled first, then the reserve, then cash.
        if (command?.type === 'acceptChargeback') {
          const e = out.events.find((x) => x.type === 'chargebackRecovered');
          if (e === undefined || e.type !== 'chargebackRecovered') fail(`${command.payload.chargebackId} accepted without a recovery`);
          else {
            const unsettled = unsettledFunds(before, e.merchantId, P).total;
            const reserve = reserveHeld(before.ledger, e.merchantId);
            const fromUnsettled = Math.min(e.total, unsettled);
            const fromReserve = Math.min(e.total - fromUnsettled, reserve);
            const want = { fromUnsettled, fromReserve, fromCash: e.total - fromUnsettled - fromReserve };
            const got = { fromUnsettled: e.fromUnsettled, fromReserve: e.fromReserve, fromCash: e.fromCash };
            if (JSON.stringify(got) !== JSON.stringify(want)) fail(`${e.chargebackId} split ${JSON.stringify(got)}, book says ${JSON.stringify(want)}`);
          }
        }
        if (trialBalance(s.ledger) !== 0n) fail('ledger does not balance');
        if (feeAccount !== feesCharged - feesRecovered) fail(`chargeback fees ${feeAccount} != ${feesCharged - feesRecovered}`);
        // P2 for every merchant, against the book and the ledger.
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
        }
      }
      for (const [holdId, n] of released) if (n !== 1) fail(`${holdId} released ${n} times`);
      // A hold used up by recoveries is never released.
      for (const hold of s.reserves.holds) {
        const used = s.reserves.uses.filter((u) => u.holdId === hold.id).reduce((a, u) => a + u.amount, 0);
        if (used > hold.amount) fail(`${hold.id} used ${used} of ${hold.amount}`);
        if (used === hold.amount && hold.releasedDay !== null) fail(`${hold.id} released after being used up`);
      }
    }
    console.log(`recovery sweep seed ${SEED}: ${JSON.stringify(stats)}`);
    expect(failures).toEqual([]);
    // The sweep reaches every branch of the waterfall and of the releases.
    expect(stats.refunds).toBeGreaterThan(100);
    expect(stats.recoveries).toBeGreaterThan(100);
    expect(stats.fromUnsettled).toBeGreaterThan(0);
    expect(stats.fromReserve).toBeGreaterThan(0);
    expect(stats.fromCash).toBeGreaterThan(0);
    expect(stats.cashOnly).toBeGreaterThan(0);
    expect(stats.releases).toBeGreaterThan(20);
    expect(stats.partial).toBeGreaterThan(0);
  });
});
