// No settled merchant line is lost when every foldable batch keeps a payment or refund (R73, P15),
// found by reviewer-46: with nothing to carry forward into, the lines of the merchants with nothing
// kept were dropped from the save. On the first day anything folds (the start of day 14 in a default
// game), the tutorial's day-1 payment is still kept for its day-2 chargeback, so the only foldable
// batch keeps one merchant's line; the other merchant's line must stay on record.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { compactState, foldThroughDay } from '../../src/save/compact.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { balances } from '../../src/sim/ledger.ts';
import type { SettlementBatch } from '../../src/sim/settlement.ts';
import type { GameState } from '../../src/sim/state.ts';
import { longRunner, playUntil } from './compact.play.ts';

const merchantTotals = (batches: readonly SettlementBatch[]) => {
  const totals = new Map<string, number[]>();
  for (const b of batches) {
    for (const l of b.merchants) {
      const t = totals.get(l.merchantId) ?? Array(11).fill(0);
      [l.captures, l.gross, l.msc, l.interchange, l.margin, l.refunds, l.recoveries, l.carried, l.reserveHold, l.payout, l.recovered].forEach((v, i) => (t[i] += v));
      totals.set(l.merchantId, t);
    }
  }
  return totals;
};

const payoutPostings = (batches: readonly SettlementBatch[]) => new Set(batches.flatMap((b) => b.merchants.flatMap((l) => (l.payoutPostingId === null ? [] : [l.payoutPostingId]))));

const save = (state: GameState): GameState => {
  const read = readSave(serialiseSave(state, { build: 'b', generation: 1 }));
  if (!read.ok) throw new Error(read.reason);
  return read.state;
};

describe('compacting when every foldable batch keeps a payment or refund', () => {
  for (const seed of [1, 2, 4, 6, 9, 10]) {
    it(`seed ${seed}, saved at the start of the first day anything folds, keeps every merchant's settled totals`, () => {
      const day = 2 + Math.max(PARAMS.disputes.windowDays, PARAMS.bank.collateralVolumeDays, PARAMS.bank.monitoringPeriodDays);
      const state = playUntil(seed, PARAMS, day);
      expect(foldThroughDay(state, PARAMS)).toBe(1);
      const c = compactState(state, PARAMS);
      expect(merchantTotals(c.settlement.batches)).toEqual(merchantTotals(state.settlement.batches));
      expect(balances(c.ledger)).toEqual(balances(state.ledger));
      expect(compactState(c, PARAMS)).toStrictEqual(c);
    });
  }

  it('the reviewer’s case is real: the only foldable batch keeps one merchant’s payment and has a line for another', () => {
    const day = 2 + Math.max(PARAMS.disputes.windowDays, PARAMS.bank.collateralVolumeDays, PARAMS.bank.monitoringPeriodDays);
    const state = playUntil(1, PARAMS, day);
    const c = compactState(state, PARAMS);
    const first = state.settlement.batches.find((b) => b.day === 1) as SettlementBatch;
    expect(first.merchants.length).toBeGreaterThan(1);
    const kept = new Set(c.payments.items.map((p) => p.id));
    const keptMerchants = new Set(state.payments.items.filter((p) => first.paymentIds.includes(p.id) && kept.has(p.id)).map((p) => p.merchantId));
    expect(keptMerchants.size).toBeGreaterThan(0);
    expect(keptMerchants.size).toBeLessThan(first.merchants.length);
    // Every line of that batch, kept merchant or not, stays on record with its payout posting.
    const now = c.settlement.batches.find((b) => b.id === first.id) as SettlementBatch;
    expect(now.merchants.map((l) => l.merchantId).sort()).toEqual(first.merchants.map((l) => l.merchantId).sort());
    for (const id of payoutPostings(state.settlement.batches)) expect(payoutPostings(c.settlement.batches).has(id)).toBe(true);
  });

  it('on a crafted 40-day game where every foldable batch keeps a payment, no line is lost and a later fold carries them', () => {
    const state = playUntil(4, PARAMS, 40);
    const H = foldThroughDay(state, PARAMS);
    const foldable = state.settlement.batches.slice(0, -5).filter((b) => b.day <= H && b.paidDay !== null && b.merchants.length > 1);
    expect(foldable.length).toBeGreaterThan(1);
    // An escalation names one payment of each, so every one keeps a merchant's line.
    const stay = foldable.map((b) => b.paymentIds[0]);
    const named: GameState = {
      ...state,
      settlement: { ...state.settlement, batches: state.settlement.batches.filter((b) => b.day > H || foldable.includes(b)) },
      work: {
        ...state.work,
        escalations: stay.map((id, i) => ({ id: `esc-${i}`, decisionId: `dec-${i}`, staffId: 'staff-1', station: 'authorisation' as const, itemId: id, day: H, minute: 600, deadlineDay: H, deadlineMinute: 1020 })),
      },
    };
    const c = compactState(named, PARAMS);
    expect(merchantTotals(c.settlement.batches)).toEqual(merchantTotals(named.settlement.batches));
    for (const id of payoutPostings(named.settlement.batches)) expect(payoutPostings(c.settlement.batches).has(id)).toBe(true);
    expect(balances(c.ledger)).toEqual(balances(named.ledger));
    expect(compactState(c, PARAMS)).toStrictEqual(c);
    expect(save(c)).toEqual(c);
    // Once one of them keeps nothing, the others' lines carry forward into it, as from the whole game.
    const freed: GameState = { ...named, work: { ...named.work, escalations: named.work.escalations.slice(1) } };
    const fromSave: GameState = { ...c, work: { ...c.work, escalations: c.work.escalations.slice(1) } };
    expect(merchantTotals(compactState(freed, PARAMS).settlement.batches)).toEqual(merchantTotals(named.settlement.batches));
    expect(compactState(fromSave, PARAMS).settlement).toStrictEqual(compactState(freed, PARAMS).settlement);
  });

  it('a game continued from a save on the first day anything folds compacts as the uninterrupted game does', () => {
    const day = 2 + Math.max(PARAMS.disputes.windowDays, PARAMS.bank.collateralVolumeDays, PARAMS.bank.monitoringPeriodDays);
    const style = { hire: false };
    const whole = longRunner(4, PARAMS, style);
    const saved = save(whole.until(day));
    const continued = longRunner(4, PARAMS, style, saved).until(day + 4);
    const end = whole.until(day + 4);
    expect(merchantTotals(continued.settlement.batches)).toEqual(merchantTotals(end.settlement.batches));
    expect(balances(continued.ledger)).toEqual(balances(end.ledger));
    expect(compactState(continued, PARAMS)).toStrictEqual(compactState(end, PARAMS));
  });
});
