// Saved several times equals saved once (R73, P15), found by hardener-48's seeded sweep of mid-day
// save points (probe seed 482026, 200 cases: one failure). A batch an earlier save kept for one
// merchant's payment sits before the carried batch; when it folds on a later save, the carried line
// must name the latest payout posting by ledger seq, not by the batches' order, or the game continued
// from the save compacts differently from the uninterrupted game.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { compactState } from '../../src/save/compact.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { tick } from '../../src/sim/core.ts';
import { balances } from '../../src/sim/ledger.ts';
import { longRunner } from './compact.play.ts';

describe('a game continued from a mid-day save compacts as the uninterrupted game does', () => {
  it('seed 7493, approving every payment, saved on day 28 at +113651 ms, compared on day 31', () => {
    const style = { hire: false, approveAll: true };
    const whole = longRunner(7493, PARAMS, style);
    whole.until(28);
    whole.state = tick(whole.state, 113_651, PARAMS).state;
    const read = readSave(serialiseSave(whole.state, { build: 'b', generation: 1 }));
    if (!read.ok) throw new Error(read.reason);
    // The earlier save keeps an old batch for one merchant ahead of the carried batch.
    const saved = read.state.settlement.batches;
    const carriedAt = saved.findIndex((b) => b.paymentIds.length === 0);
    expect(carriedAt).toBeGreaterThan(0);
    const continued = longRunner(7493, PARAMS, style, read.state).until(31);
    const end = whole.until(31);
    expect(continued.clock).toEqual(end.clock);
    expect(balances(continued.ledger)).toEqual(balances(end.ledger));
    expect(compactState(continued, PARAMS)).toStrictEqual(compactState(end, PARAMS));
  });

  it('names the latest payout posting on a carried line, whatever the order of the batches folded', () => {
    const state = longRunner(7493, PARAMS, { hire: false, approveAll: true }).until(40);
    const c = compactState(state, PARAMS);
    const carried = c.settlement.batches.find((b) => b.paymentIds.length === 0);
    expect(carried).toBeDefined();
    if (carried === undefined) return;
    // Reverse the folding batches: the carried lines must name the same postings.
    const reversed = compactState(
      { ...state, settlement: { ...state.settlement, batches: [...state.settlement.batches.slice(0, -5)].reverse().concat(state.settlement.batches.slice(-5)) } },
      PARAMS,
    ).settlement.batches.find((b) => b.paymentIds.length === 0);
    const payouts = (b: typeof carried | undefined) => b?.merchants.map((l) => [l.merchantId, l.payoutPostingId]);
    expect(payouts(reversed)).toEqual(payouts(carried));
  });
});
