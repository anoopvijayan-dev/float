// Seeded sweep over settlement and reserves (R33, R35, R36, P2, P5), checked against a small book
// kept from the commands sent and the events seen, never from the code under test: each batch line
// worked again from the captures with its own half-up rounding, each hold from its own reserve book,
// each payout and release expected on its own day, and cash and every reserve account reconciled.
import { describe, expect, it } from 'vitest';
import { PARAMS, type ReserveSetting } from '../../src/params/params.ts';
import { steady, withoutBank } from './steady.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import { balance, merchantAccount, trialBalance } from '../../src/sim/ledger.ts';
import type { Payment } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

// This book covers settlement and reserves alone: merchants never refund and no chargeback reaches
// its deadline inside a game, so nothing is recovered from a merchant. Refunds and the recovery
// waterfall are booked against settlement in tests/sim/recovery.sweep.test.ts.
const NO_REFUNDS = Object.fromEntries(Object.entries(PARAMS.merchants.types).map(([k, t]) => [k, { ...t, refundBps: { minBps: 0, maxBps: 0 } }])) as unknown as typeof PARAMS.merchants.types;
const P = withoutBank(steady({ ...PARAMS, merchants: { ...PARAMS.merchants, types: NO_REFUNDS }, disputes: { ...PARAMS.disputes, evidenceDays: 1_000 } }));
const R = P.reserves;
const SEED = 7_041_226;
const GAMES = 300;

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
const halfUp = (amount: number, bps: number) => Number((2n * BigInt(amount) * BigInt(bps) + 10_000n) / 20_000n);

interface BookHold {
  merchantId: string;
  amount: number;
  kind: ReserveSetting['kind'];
  takenDay: number;
  released: boolean;
  /** Kept past its day because its merchant had a chargeback unresolved at that open. */
  waited: boolean;
}

/** The book's own line for a merchant: gross, fees, hold and payout. */
function line(amounts: number[], mscBps: number, setting: ReserveSetting, held: number) {
  const gross = amounts.reduce((a, b) => a + b, 0);
  const msc = halfUp(gross, mscBps);
  const interchange = halfUp(gross, P.payments.interchangeAndSchemeBps);
  const before = gross - msc;
  let hold = 0;
  if (before > 0) hold = setting.kind === 'rolling' ? halfUp(before, setting.bps) : Math.min(halfUp(before, R.fixedHoldBps), Math.max(0, setting.targetPence - held));
  return { gross, msc, interchange, margin: msc - interchange, hold, payout: before - hold };
}

// Boundary amounts: a penny, just under and over a half-penny fee, round thousands ending in 500, and huge.
const BOUNDARY = [1, 2, 33, 34, 66, 67, 99, 100, 101, 500, 1_500, 10_500, 99_999, 1_000_500, 2 ** 31, 2 ** 40];

describe(`settlement and reserves against an independent book (seed ${SEED}, ${GAMES} games)`, () => {
  it('settles, holds, pays out, delays and releases exactly as the book says, to the penny', () => {
    const r = rand(SEED);
    const settings: ReserveSetting[] = [...R.choices, { kind: 'fixed', targetPence: 1 }, { kind: 'fixed', targetPence: R.maxFixedTargetPence }, { kind: 'rolling', bps: R.maxRollingBps }, { kind: 'rolling', bps: 1 }];
    const stats = { batches: 0, holds: 0, releases: 0, payouts: 0, missed: 0, waited: 0 };
    for (let g = 0; g < GAMES; g++) {
      let s = createInitialState(Math.floor(r() * 2 ** 32), P);
      const template = s.payments.scheduled[0];
      const setting = new Map(s.merchants.map((m) => [m.id, m.reserve]));
      const msc = new Map(s.merchants.map((m) => [m.id, P.merchants.types[m.type].mscBps]));
      const leftDay = new Map<string, number>();
      const pending = new Map<string, number[]>();
      const holds: BookHold[] = [];
      const due: { payoutDay: number; lines: { merchantId: string; payout: number }[]; paid: boolean }[] = [];
      let ranDay: number | null = null;
      let cashIn = 0;
      let cashOut = 0;
      const capturedAmount = new Map<string, number>();
      const chargedBack = new Map<string, number>();
      // Chargebacks arrived and not yet resolved, by id, to their merchant.
      const openCb = new Map<string, string>();
      const heldBy = (id: string) => holds.filter((h) => h.merchantId === id && !h.released).reduce((a, h) => a + h.amount, 0);
      const preview = () =>
        s.merchants.filter((m) => (pending.get(m.id) ?? []).length > 0).map((m) => ({ merchantId: m.id, ...line(pending.get(m.id)!, msc.get(m.id)!, setting.get(m.id)!, heldBy(m.id)) }));
      let c = 0;
      const days = int(r, 4, 30);
      while (s.clock.day <= days && s.bank.runEnd === null) {
        const roll = r();
        const queue = s.payments.items.filter((p) => p.status === 'pending' || p.status === 'held');
        let command: Command | null = null;
        let out: { state: GameState; events: readonly SimEvent[] };
        if (roll < 0.05) {
          // A payment with a boundary or huge amount, for a random active merchant.
          const active = s.merchants.filter((m) => m.status === 'active');
          if (active.length === 0) continue;
          const id = `pay-z${s.payments.nextSeq}`;
          const payment: Payment = { ...template, id, merchantId: active[int(r, 0, active.length - 1)].id, status: 'pending', decision: null, capturePostingId: null, signals: { ...template.signals, amount: BOUNDARY[int(r, 0, BOUNDARY.length - 1)] } };
          s = { ...s, payments: { ...s.payments, items: [...s.payments.items, payment], nextSeq: s.payments.nextSeq + 1 } };
          continue;
        } else if (roll < 0.45 && queue.length > 0) {
          const kind = r() < 0.75 ? 'approvePayment' : r() < 0.5 ? 'declinePayment' : 'holdPayment';
          command = { id: `c${c++}`, type: kind, payload: { paymentId: queue[int(r, 0, queue.length - 1)].id } };
        } else if (roll < 0.53) {
          command = { id: `c${c++}`, type: 'runSettlement', payload: {} };
        } else if (roll < 0.58) {
          const m = s.merchants[int(r, 0, s.merchants.length - 1)];
          command = { id: `c${c++}`, type: 'setReserve', payload: { merchantId: m.id, reserve: settings[int(r, 0, settings.length - 1)] } };
        } else if (roll < 0.585) {
          const m = s.merchants[int(r, 0, s.merchants.length - 1)];
          if (m.status === 'active') {
            s = { ...s, merchants: s.merchants.map((x) => (x.id === m.id ? { ...x, status: 'left' as const, leftDay: s.clock.day } : x)) };
            leftDay.set(m.id, s.clock.day);
          }
          continue;
        } else if (roll < 0.6 && s.appliedCommandIds.length > 0) {
          // A repeated id of an applied command changes nothing, whatever it now asks for.
          const again = applyCommand(s, { id: s.appliedCommandIds.at(-1)!, type: 'runSettlement', payload: {} }, P);
          expect(again.state).toBe(s);
          continue;
        }
        if (command !== null) out = applyCommand(s, command, P);
        else out = tick(s, int(r, 1, 70_000), P);
        // Walk the events through the book, in order.
        const expectedPaid: unknown[] = [];
        const expectedReleased: unknown[] = [];
        const expectedDelays: unknown[] = [];
        const expectedHeld: unknown[] = [];
        let ranExpect: unknown = null;
        for (const e of out.events) {
          if (e.type === 'paymentCaptured') pending.set(e.merchantId, [...(pending.get(e.merchantId) ?? []), e.amount]);
          if (e.type === 'paymentCaptured') capturedAmount.set(e.paymentId, e.amount);
          // A chargeback takes its payment's amount and the fee from cash at once; a win returns the amount only.
          if (e.type === 'chargebackArrived') {
            expect(e.amount).toBe(capturedAmount.get(e.paymentId));
            expect(e.fee).toBe(P.payments.chargebackFeePence);
            chargedBack.set(e.chargebackId, e.amount);
            openCb.set(e.chargebackId, e.merchantId);
            cashOut += e.amount + e.fee;
          }
          if (e.type === 'chargebackAccepted' || e.type === 'chargebackWon' || e.type === 'chargebackLost' || e.type === 'chargebackLostByDefault') openCb.delete(e.chargebackId);
          if (e.type === 'chargebackWon') {
            expect(e.amountReturned).toBe(chargedBack.get(e.chargebackId));
            cashIn += e.amountReturned;
          }
          if (e.type === 'commandApplied' && e.commandType === 'setReserve' && command?.type === 'setReserve') setting.set(command.payload.merchantId, command.payload.reserve);
          if (e.type === 'commandRejected' && command?.type === 'runSettlement') expect(ranDay).toBe(s.clock.day);
          if (e.type === 'commandApplied' && e.commandType === 'runSettlement') {
            expect(ranDay).not.toBe(s.clock.day);
            const day = s.clock.day;
            const lines = preview();
            for (const l of lines) {
              cashIn += l.gross - l.interchange;
              if (l.hold > 0) {
                expectedHeld.push({ merchantId: l.merchantId, amount: l.hold, releaseDay: setting.get(l.merchantId)!.kind === 'rolling' ? day + R.rollingHoldDays : null });
                holds.push({ merchantId: l.merchantId, amount: l.hold, kind: setting.get(l.merchantId)!.kind, takenDay: day, released: false, waited: false });
              }
            }
            ranExpect = { captures: lines.reduce((a, l) => a + pending.get(l.merchantId)!.length, 0), payout: lines.reduce((a, l) => a + l.payout, 0), margin: lines.reduce((a, l) => a + l.margin, 0), payoutDay: day + 1 };
            due.push({ payoutDay: day + 1, lines: lines.map((l) => ({ merchantId: l.merchantId, payout: l.payout })), paid: false });
            pending.clear();
            ranDay = day;
            stats.batches++;
          }
          if (e.type === 'dayEnded' && ranDay !== e.day) {
            const lines = preview();
            if (lines.length > 0) {
              expectedDelays.push({ day: e.day, earliestPayoutDay: e.day + 2, merchants: lines.map((l) => ({ merchantId: l.merchantId, payout: l.payout })), total: lines.reduce((a, l) => a + l.payout, 0) });
              stats.missed++;
            }
          }
          if (e.type === 'dayStarted') {
            for (const b of due) {
              if (b.paid || b.payoutDay > e.day) continue;
              b.paid = true;
              for (const l of b.lines) {
                if (l.payout <= 0) continue;
                expectedPaid.push({ merchantId: l.merchantId, amount: l.payout });
                cashOut += l.payout;
              }
            }
            for (const h of holds) {
              if (h.released) continue;
              // A fixed hold taken after its merchant's window closed (captures settled late, as
              // with seed 7041226 game 0: left day 13, held day 25) goes at the next open after it.
              const window = leftDay.has(h.merchantId) ? Math.max(leftDay.get(h.merchantId)! + R.fixedReleaseAfterDays, h.takenDay + 1) : null;
              const at = h.kind === 'rolling' ? h.takenDay + R.rollingHoldDays : window;
              if (at === null || at > e.day) continue;
              // A fixed hold of a merchant that has left waits while one of its chargebacks is unresolved (R43).
              if (h.kind === 'fixed' && [...openCb.values()].includes(h.merchantId)) {
                h.waited = true;
                stats.waited++;
                continue;
              }
              // Never before its day, and on it exactly unless it waited: every open is passed through.
              if (!h.waited) expect(at).toBe(e.day);
              h.released = true;
              cashOut += h.amount;
              expectedReleased.push({ merchantId: h.merchantId, amount: h.amount });
            }
          }
        }
        const pick = <T extends SimEvent['type']>(type: T) => out.events.filter((e) => e.type === type) as Extract<SimEvent, { type: T }>[];
        expect(pick('payoutPaid').map((e) => ({ merchantId: e.merchantId, amount: e.amount }))).toEqual(expectedPaid);
        expect(pick('reserveReleased').map((e) => ({ merchantId: e.merchantId, amount: e.amount }))).toEqual(expectedReleased);
        expect(pick('reserveHeld').map((e) => ({ merchantId: e.merchantId, amount: e.amount, releaseDay: e.releaseDay }))).toEqual(expectedHeld);
        expect(pick('payoutsDelayed').map((e) => ({ day: e.day, earliestPayoutDay: e.earliestPayoutDay, merchants: e.merchants, total: e.total }))).toEqual(expectedDelays);
        const ran = pick('settlementRan');
        if (ranExpect === null) expect(ran).toEqual([]);
        else expect(ran.map((e) => ({ captures: e.captures, payout: e.payout, margin: e.margin, payoutDay: e.payoutDay }))).toEqual([ranExpect]);
        stats.payouts += expectedPaid.length;
        stats.releases += expectedReleased.length;
        stats.holds += expectedHeld.length;
        s = out.state;
        expect(trialBalance(s.ledger)).toBe(0n);
      }
      // Cash moved only by settlement, won chargebacks and founder loans in (before the first hire, R41), payouts, releases and chargebacks out; each reserve account is the book's.
      expect(balance(s.ledger, 'cash')).toBe(P.money.startingCashPence + cashIn - cashOut - balance(s.ledger, 'founderLoan'));
      expect(balance(s.ledger, 'cash')).toBeGreaterThanOrEqual(0);
      for (const m of s.merchants) expect(0 - balance(s.ledger, merchantAccount(m.id, 'reserve'))).toBe(heldBy(m.id));
      expect(s.reserves.holds.filter((h) => h.releasedDay !== null)).toHaveLength(holds.filter((h) => h.released).length);
    }
    // The sweep reaches every outcome.
    expect(stats.batches).toBeGreaterThan(500);
    expect(stats.holds).toBeGreaterThan(300);
    expect(stats.releases).toBeGreaterThan(50);
    // Some fixed holds wait past their day on an unresolved chargeback.
    expect(stats.waited).toBeGreaterThan(0);
    expect(stats.payouts).toBeGreaterThan(500);
    expect(stats.missed).toBeGreaterThan(200);
    console.log(`settlement sweep seed ${SEED}: ${JSON.stringify(stats)}`);
  });
});
