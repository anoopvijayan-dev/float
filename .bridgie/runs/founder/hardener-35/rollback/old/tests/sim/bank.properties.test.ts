// Seeded sweep of the sponsor bank against an independent book kept from the events alone
// (R37, R38, R39, R40, P11). A bot plays real games, some under hot merchant profiles so the
// thresholds, fines and terminations are reached. After every step:
// - the ratio shown is the chargebacks received over the payments settled in the period, counted
//   by the book, and refunds never move it nor carry a chargeback fee (P11);
// - every top-up is the requirement less the collateral held, sized as the book says (R37);
// - every review's figures and outcome are the book's (R39);
// - cash is never below zero while the run goes on, and an ended run never moves again (R40).
import { describe, expect, it } from 'vitest';
import { PARAMS, RATIO_BANDS, type MerchantTypeId, type MerchantTypeParams, type Params, type RatioBand } from '../../src/params/params.ts';
import { currentRatio, periodOfDay } from '../../src/sim/bank.ts';
import { applyCommand, tick, type SimEvent } from '../../src/sim/core.ts';
import { balance, trialBalance } from '../../src/sim/ledger.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
// The run can end only after the first hire (R41); these tests are about how it ends.
import { hired } from './bank.fixtures.ts';
import { hudModel, ratioText } from '../../src/ui/hud.ts';

const SEED = 20261128;
const GAMES = 150;

const HOT_TYPES = Object.fromEntries(
  Object.entries(PARAMS.merchants.types).map(([k, t]) => [k, { ...t, paymentsPerDay: t.paymentsPerDay * 3, fraudBps: { minBps: 1_000, maxBps: 3_000 }, refundBps: { minBps: 500, maxBps: 1_500 } }]),
) as unknown as { [T in MerchantTypeId]: MerchantTypeParams };
const HOT: Params = { ...PARAMS, merchants: { ...PARAMS.merchants, types: HOT_TYPES } };
// Hot merchants against wide thresholds, so periods land in early warning as well.
const WIDE: Params = { ...HOT, bank: { ...HOT.bank, earlyWarningBps: 300, excessiveBps: 2_500, minChargebacks: 2 } };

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

// Independent oracles: whole-number arithmetic written out here, not the core's helpers.
const halfUp = (num: number, den: number) => Math.floor((2 * num + den) / (2 * den));
function band(cb: number, settled: number, p: Params): RatioBand {
  if (cb < p.bank.minChargebacks) return 'standard';
  if (cb * 10_000 >= p.bank.excessiveBps * settled) return 'excessive';
  if (cb * 10_000 >= p.bank.earlyWarningBps * settled) return 'earlyWarning';
  return 'standard';
}
const higher = (a: RatioBand, b: RatioBand) => (RATIO_BANDS.indexOf(a) >= RATIO_BANDS.indexOf(b) ? a : b);

describe(`sponsor bank against an independent book (seed ${SEED}, ${GAMES} games)`, () => {
  it('shows the ratio, tops up collateral, reviews and ends the run exactly as the book says', () => {
    const r = rand(SEED);
    const stats = { steps: 0, topUps: 0, volumeTopUps: 0, bandTopUps: 0, refunds: 0, pass: 0, warning: 0, fine: 0, termination: 0, shortfalls: 0, applied: 0, notApplied: 0 };
    for (let g = 0; g < GAMES; g++) {
      const p = [PARAMS, HOT, WIDE][g % 3];
      let s: GameState = hired(createInitialState(int(r, 1, 0xffff_ffff), p));
      const approveShare = 0.5 + r() / 2;
      const days = int(r, 4, 12);
      // The book.
      let day = 1;
      const cbByDay = new Map<number, number>();
      const settledByDay = new Map<number, number>();
      const grossByDay = new Map<number, number>();
      let unsettledGross = 0;
      const reviews: { band: RatioBand; inARow: number }[] = [];
      let c = 0;
      const count = (m: Map<number, number>, from: number, to: number) => {
        let n = 0;
        for (const [d, v] of m) if (d >= from && d <= to) n += v;
        return n;
      };
      while (s.clock.day <= days && s.bank.runEnd === null) {
        const roll = r();
        const pending = s.payments.items.filter((x) => x.status === 'pending');
        const open = s.disputes.items.filter((x) => x.status === 'open');
        const before = s;
        let out: { state: GameState; events: readonly SimEvent[] };
        if (roll < 0.4 && pending.length > 0) {
          // Decides every payment waiting, one command each, then checks the book once.
          const events: SimEvent[] = [];
          let next = s;
          for (const pay of pending) {
            if (next.bank.runEnd !== null) break;
            const one = applyCommand(next, { id: `c${c++}`, type: r() < approveShare ? 'approvePayment' : 'declinePayment', payload: { paymentId: pay.id } }, p);
            next = one.state;
            events.push(...one.events);
          }
          out = { state: next, events };
        } else if (roll < 0.5 && s.settlement.lastRunDay !== s.clock.day) {
          out = applyCommand(s, { id: `c${c++}`, type: 'runSettlement', payload: {} }, p);
        } else if (roll < 0.58 && open.length > 0) {
          out = applyCommand(s, { id: `c${c++}`, type: 'acceptChargeback', payload: { chargebackId: open[0].id } }, p);
        } else {
          out = tick(s, int(r, 1, 30_000), p);
        }
        stats.steps++;
        for (const e of out.events) {
          if (e.type === 'dayStarted') day = e.day;
          if (e.type === 'paymentCaptured') unsettledGross += e.amount;
          if (e.type === 'chargebackArrived') cbByDay.set(day, (cbByDay.get(day) ?? 0) + 1);
          if (e.type === 'refundMade') {
            stats.refunds++;
            const posting = out.state.ledger.postings.find((x) => x.id === e.postingId)!;
            expect(posting.lines.some((l) => l.account === 'chargebackFees' || l.account === 'chargebackLosses')).toBe(false);
          }
          if (e.type === 'settlementRan') {
            expect(e.day).toBe(day);
            settledByDay.set(day, (settledByDay.get(day) ?? 0) + e.captures);
            grossByDay.set(day, (grossByDay.get(day) ?? 0) + unsettledGross);
            unsettledGross = 0;
          }
          if (e.type === 'collateralToppedUp') {
            stats.topUps++;
            if (e.reasons.some((x) => x.kind === 'volume')) stats.volumeTopUps++;
            if (e.reasons.some((x) => x.kind === 'band')) stats.bandTopUps++;
            const fromDay = Math.max(1, day - p.bank.collateralVolumeDays + 1);
            const volume = count(grossByDay, fromDay, day);
            const period = periodOfDay(day, p.bank);
            const live = band(count(cbByDay, period.fromDay, period.toDay), count(settledByDay, period.fromDay, period.toDay), p);
            const b = higher(live, reviews.at(-1)?.band ?? 'standard');
            const required = Math.max(p.bank.collateralMinPence, halfUp(volume * p.bank.collateralBps[b], 10_000));
            expect(e.required).toBe(required);
            expect(e.heldBefore).toBe(balance(before.ledger, 'collateral'));
            expect(e.amount).toBe(required - e.heldBefore);
            expect(balance(out.state.ledger, 'collateral')).toBe(required);
          }
          if (e.type === 'bankReviewed') {
            const period = periodOfDay(day, p.bank);
            expect(period.toDay).toBe(day);
            const cb = count(cbByDay, period.fromDay, period.toDay);
            const settled = count(settledByDay, period.fromDay, period.toDay);
            const b = band(cb, settled, p);
            const inARow = b === 'excessive' ? (reviews.at(-1)?.inARow ?? 0) + 1 : 0;
            const outcome = b === 'standard' ? 'pass' : b === 'earlyWarning' ? 'warning' : inARow >= p.bank.terminateAfterExcessive ? 'termination' : 'fine';
            expect(e).toMatchObject({ period: period.period, chargebacks: cb, settled, band: b, outcome, ratioBps: settled === 0 ? null : halfUp(cb * 10_000, settled) });
            expect(e.fine).toBe(outcome === 'fine' ? p.bank.finePence : 0);
            reviews.push({ band: b, inARow });
            stats[outcome]++;
            if (cb >= p.bank.minChargebacks) stats.applied++;
            else stats.notApplied++;
          }
          if (e.type === 'runEnded' && e.cause === 'cashShortfall') stats.shortfalls++;
        }
        s = out.state;
        // P11: the ratio shown is the book's count for the period the game is in.
        const period = periodOfDay(s.clock.day, p.bank);
        const cb = count(cbByDay, period.fromDay, period.toDay);
        const settled = count(settledByDay, period.fromDay, period.toDay);
        const ratio = currentRatio(s, p);
        expect(ratio).toEqual({ ...period, chargebacks: cb, settled, ratioBps: settled === 0 ? null : halfUp(cb * 10_000, settled), applies: cb >= p.bank.minChargebacks, band: band(cb, settled, p) });
        expect(hudModel(s, p).ratio).toBe(ratioText(ratio));
        expect(trialBalance(s.ledger)).toBe(0n);
        if (s.bank.runEnd === null) {
          expect(balance(s.ledger, 'cash')).toBeGreaterThanOrEqual(0);
          // Not just at the end of the step: after every movement of cash the step made (R40). A
          // settlement batch's merchant lines are one movement, their net, as the network settles it.
          const batchOf = new Map<string, string>();
          for (const b of s.settlement.batches) for (const m of b.merchants) if (m.postingId !== null) batchOf.set(m.postingId, b.id);
          // One entry per movement: its cash change, whether the step made it, and a label.
          const moves: { batch: string | undefined; change: number; isNew: boolean; memo: string }[] = [];
          for (const posting of s.ledger.postings) {
            let change = 0;
            for (const l of posting.lines) if (l.account === 'cash') change += l.amount;
            const batch = batchOf.get(posting.id);
            if (batch === undefined && change === 0) continue;
            const isNew = posting.seq >= before.ledger.nextSeq;
            const last = moves.at(-1);
            if (batch !== undefined && last !== undefined && last.batch === batch) {
              last.change += change;
              last.isNew ||= isNew;
            } else moves.push({ batch, change, isNew, memo: posting.memo });
          }
          let running = 0;
          for (const m of moves) {
            running += m.change;
            if (m.isNew) expect(running, m.memo).toBeGreaterThanOrEqual(0);
          }
        }
        else {
          expect(tick(s, 1_000, p).state).toBe(s);
          expect(applyCommand(s, { id: `c${c++}`, type: 'runSettlement', payload: {} }, p).state).toBe(s);
        }
      }
      if (s.bank.runEnd?.cause === 'terminated') expect(reviews.at(-1)).toMatchObject({ band: 'excessive', inARow: p.bank.terminateAfterExcessive });
    }
    // The sweep reaches every outcome.
    expect(stats.topUps).toBeGreaterThan(20);
    expect(stats.volumeTopUps).toBeGreaterThan(50);
    expect(stats.bandTopUps).toBeGreaterThan(20);
    expect(stats.refunds).toBeGreaterThan(20);
    for (const k of ['pass', 'warning', 'fine', 'termination', 'shortfalls', 'applied', 'notApplied'] as const) expect(stats[k], k).toBeGreaterThan(5);
  });
});
