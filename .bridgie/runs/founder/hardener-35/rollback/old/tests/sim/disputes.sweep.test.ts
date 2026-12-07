// Seeded sweep over chargebacks (P3, R25, R27, R28, R30): random play with approvals, declines,
// holds, settlement runs, accepts and fights with random evidence, and random ticks. After every
// step, no chargeback is on a declined or uncaptured payment, on its day of approval or after its
// window, no fraud chargeback is on a genuine payment, the ledger balances, and the chargeback
// accounts equal a book kept from the events. At the end, every payment that should have been
// charged back and whose window has closed was charged back exactly once.
import { describe, expect, it } from 'vitest';
import { EVIDENCE_KINDS, PARAMS } from '../../src/params/params.ts';
import { steady } from './steady.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { balance, trialBalance } from '../../src/sim/ledger.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const P = steady(PARAMS);
const D = P.disputes;
const SEED = 20_261_207;
const GAMES = 300;
const DAYS = 18;

function rand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
const int = (r: () => number, min: number, max: number) => min + Math.floor(r() * (max - min + 1));

describe(`chargebacks against the rules of P3 (seed ${SEED}, ${GAMES} games of ${DAYS} days)`, () => {
  it('raises chargebacks only where and when they may arrive, debits them at once, and resolves every one', () => {
    const r = rand(SEED);
    const stats = { arrived: 0, fraud: 0, nonFraud: 0, accepted: 0, fought: 0, won: 0, lost: 0, lostByDefault: 0, threeDsWins: 0 };
    const failures: string[] = [];
    for (let g = 0; g < GAMES && failures.length < 5; g++) {
      const seed = Math.floor(r() * 2 ** 32);
      const fail = (what: string) => failures.push(`seed ${seed}: ${what}`);
      let s = createInitialState(seed, P);
      // The book, kept from the events only.
      const capturedDay = new Map<string, number>();
      const amount = new Map<string, number>();
      const chargedBack = new Map<string, string>();
      let fees = 0;
      let losses = 0;
      let c = 0;
      const check = (events: readonly SimEvent[]) => {
        for (const e of events) {
          if (e.type === 'paymentCaptured') {
            capturedDay.set(e.paymentId, s.clock.day);
            amount.set(e.paymentId, e.amount);
          }
          if (e.type === 'chargebackArrived') {
            stats.arrived++;
            const payment = s.payments.items.find((p) => p.id === e.paymentId)!;
            const approved = capturedDay.get(e.paymentId);
            if (approved === undefined || payment.status !== 'captured') fail(`${e.chargebackId} on a payment never captured`);
            else {
              if (s.clock.day <= approved) fail(`${e.chargebackId} arrived on day ${s.clock.day}, approved day ${approved}`);
              if (s.clock.day > approved + D.windowDays) fail(`${e.chargebackId} arrived after the window`);
            }
            if (chargedBack.has(e.paymentId)) fail(`${e.paymentId} charged back twice`);
            chargedBack.set(e.paymentId, e.chargebackId);
            if ((e.reason === 'fraud') !== payment.truth.fraudulent) fail(`${e.chargebackId}: reason ${e.reason}, fraudulent ${payment.truth.fraudulent}`);
            if (!payment.truth.fraudulent && !payment.truth.disputed) fail(`${e.chargebackId} on an undisputed genuine payment`);
            if (e.reason === 'fraud') stats.fraud++;
            else stats.nonFraud++;
            if (e.amount !== amount.get(e.paymentId) || e.fee !== P.payments.chargebackFeePence) fail(`${e.chargebackId} debited ${e.amount} + ${e.fee}`);
            if (e.deadlineDay !== s.clock.day + D.evidenceDays) fail(`${e.chargebackId} deadline ${e.deadlineDay}`);
            fees += e.fee;
            losses += e.amount;
          }
          if (e.type === 'chargebackWon') {
            const cb = s.disputes.items.find((x) => x.id === e.chargebackId)!;
            if (e.amountReturned !== cb.amount) fail(`${e.chargebackId} returned ${e.amountReturned}`);
            losses -= e.amountReturned;
            stats.won++;
            if (cb.reason === 'fraud' && cb.response!.evidence.includes('threeDsResult')) stats.threeDsWins++;
          }
          if (e.type === 'chargebackLost') {
            const cb = s.disputes.items.find((x) => x.id === e.chargebackId)!;
            if (cb.reason === 'fraud' && cb.response!.evidence.includes('threeDsResult')) fail(`${e.chargebackId} lost with the 3-D Secure result`);
            stats.lost++;
          }
          // Ticks are under a business day, so a deadline's cutoff passed in this step was yesterday's.
          if (e.type === 'chargebackLostByDefault') {
            if (e.deadlineDay !== s.clock.day - 1) fail(`${e.chargebackId} lost by default before day ${s.clock.day}, deadline ${e.deadlineDay}`);
            stats.lostByDefault++;
          }
          // A lost chargeback's merchant part comes off the loss first, then the fee (R31); the cash part stays.
          if (e.type === 'chargebackRecovered') {
            const cb = s.disputes.items.find((x) => x.id === e.chargebackId)!;
            const merchantPart = e.fromUnsettled + e.fromReserve;
            if (e.total !== cb.amount + cb.fee || merchantPart + e.fromCash !== e.total) fail(`${e.chargebackId} recovery split ${JSON.stringify(e)}`);
            losses -= Math.min(cb.amount, merchantPart);
            fees -= merchantPart - Math.min(cb.amount, merchantPart);
          }
          if (e.type === 'chargebackAccepted') stats.accepted++;
          if (e.type === 'chargebackFought') stats.fought++;
        }
        if (trialBalance(s.ledger) !== 0n) fail('ledger does not balance');
        if (balance(s.ledger, 'chargebackFees') !== fees) fail(`chargeback fees ${balance(s.ledger, 'chargebackFees')} != ${fees}`);
        if (balance(s.ledger, 'chargebackLosses') !== losses) fail(`chargeback losses ${balance(s.ledger, 'chargebackLosses')} != ${losses}`);
        for (const cb of disputesQueue(s)) if (cb.deadlineDay < s.clock.day) fail(`${cb.id} still open after its deadline`);
      };
      while (s.clock.day <= DAYS && failures.length < 5) {
        const roll = r();
        let out: { state: GameState; events: readonly SimEvent[] };
        const queue = authorisationQueue(s);
        const disputes = disputesQueue(s);
        let command: Command | null = null;
        if (roll < 0.35 && queue.length > 0) {
          const pick = r();
          const type = pick < 0.7 ? 'approvePayment' : pick < 0.85 ? 'declinePayment' : 'holdPayment';
          command = { id: `c${c++}`, type, payload: { paymentId: queue[int(r, 0, queue.length - 1)].id } };
        } else if (roll < 0.45 && disputes.length > 0) {
          const cb = disputes[int(r, 0, disputes.length - 1)];
          // Some are left alone to be lost by default; the rest are accepted or fought.
          if (r() < 0.3) command = { id: `c${c++}`, type: 'acceptChargeback', payload: { chargebackId: cb.id } };
          else {
            const evidence = cb.available.filter(() => r() < 0.6);
            // Now and then evidence the merchant cannot supply, which is refused.
            if (r() < 0.1) evidence.push(EVIDENCE_KINDS[int(r, 0, EVIDENCE_KINDS.length - 1)]);
            command = { id: `c${c++}`, type: 'fightChargeback', payload: { chargebackId: cb.id, evidence } };
          }
        } else if (roll < 0.48) {
          command = { id: `c${c++}`, type: 'runSettlement', payload: {} };
        }
        if (command !== null) {
          out = applyCommand(s, command, P);
          if (command.type === 'fightChargeback' && out.events.some((e) => e.type === 'commandRejected')) {
            const cb = s.disputes.items.find((x) => x.id === command.payload.chargebackId)!;
            const fine = command.payload.evidence.length > 0 && command.payload.evidence.every((k) => cb.available.includes(k)) && new Set(command.payload.evidence).size === command.payload.evidence.length;
            if (fine) fail(`a fight with suppliable evidence was refused: ${JSON.stringify(out.events)}`);
          }
        } else out = tick(s, int(r, 1, 70_000), P);
        s = out.state;
        check(out.events);
      }
      // Every payment due a chargeback whose window has closed was charged back exactly once; no other payment was.
      for (const p of s.payments.items) {
        const due = p.status === 'captured' && (p.truth.fraudulent || p.truth.disputed);
        const closed = due && capturedDay.get(p.id)! + D.windowDays < s.clock.day;
        if (!due && chargedBack.has(p.id)) fail(`${p.id} charged back but not due`);
        if (closed && !chargedBack.has(p.id)) fail(`${p.id} never charged back`);
      }
      for (const cb of s.disputes.items) {
        if (cb.status === 'lostByDefault' && (cb.outcome?.day !== cb.deadlineDay || cb.response !== null)) fail(`${cb.id} lost by default off its deadline`);
        if (cb.status === 'won' && cb.outcome?.returnPostingId === null) fail(`${cb.id} won with nothing returned`);
      }
    }
    console.log(`disputes sweep seed ${SEED}: ${JSON.stringify(stats)}`);
    expect(failures).toEqual([]);
    // The sweep reaches every outcome.
    expect(stats.fraud).toBeGreaterThan(100);
    expect(stats.nonFraud).toBeGreaterThan(15);
    expect(stats.accepted).toBeGreaterThan(20);
    expect(stats.fought).toBeGreaterThan(50);
    expect(stats.won).toBeGreaterThan(10);
    expect(stats.lost).toBeGreaterThan(10);
    expect(stats.lostByDefault).toBeGreaterThan(20);
    expect(stats.threeDsWins).toBeGreaterThan(0);
  });
});
