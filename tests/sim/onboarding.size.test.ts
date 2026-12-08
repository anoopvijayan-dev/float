// R73 with the merchants onboarding brings (hardener-53 probe; owner's decision of 2026-12-08). A save
// must stay under 512 KB for 180 business days of play. The R73 tests in tests/save/compact.test.ts play
// games whose two starting merchants are the whole book, as every game was before onboarding. Here the
// book grows to maxMerchants (8): the player takes on every application, or, with onboarding switched
// off, applications arrive pre-approved. Payments are approved below a risk score of 50 (or all of
// them, which draws the most chargebacks), chargebacks accepted and settlement run each day, with the
// compact.test RICH cash so the run reaches day 181.
//
// Compaction that kept one folded posting per merchant per day, every chargeback and every applied
// command id left these saves at 1.18 to 1.53 MB. The owner kept the cap and the budget and chose a
// coarser fold (src/save/compact.ts): postings fold per merchant per week, chargebacks settled for good
// fold into losses by reason, and only the latest command ids stay. The bound here is three quarters of
// the limit, so the margin is a quarter of it.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { balances } from '../../src/sim/ledger.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { onboardingOf, pendingApplications } from '../../src/sim/onboarding.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { lossesByReason } from '../../src/sim/story.ts';

const LIMIT = 512 * 1024;
const RICH: Params = { ...PARAMS, money: { ...PARAMS.money, startingCashPence: 50_000_000 } };

let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `sz${++ids}`, type, payload } as Command, RICH).state;

function growToDay(seed: number, last: number, approveAll: boolean, onboarding: boolean): { state: GameState; mostTrading: number } {
  let s = createInitialState(seed, RICH, { onboarding });
  let mostTrading = 0;
  while (s.clock.day <= last && s.bank.runEnd === null) {
    for (const a of pendingApplications(s)) s = run(s, 'approveApplication', { applicationId: a.id, reserve: RICH.reserves.starting[a.type] });
    for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, approveAll || p.signals.riskScore < 50 ? 'approvePayment' : 'declinePayment', { paymentId: p.id });
    for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id });
    if (s.clock.msIntoDay >= RICH.clock.realMsPerBusinessDay - 12_000 && s.settlement.lastRunDay !== s.clock.day) s = run(s, 'runSettlement', {});
    mostTrading = Math.max(mostTrading, s.merchants.filter((m) => m.status === 'active').length);
    s = tick(s, 6_000, RICH).state;
  }
  return { state: s, mostTrading };
}

const CASES = [
  [1, false, true],
  [2, false, true],
  [4, false, true],
  [1, true, true],
  [4, true, true],
  [1, false, false],
  [3, true, false],
] as const;

describe('R73 with a full book of merchants', () => {
  for (const [seed, approveAll, onboarding] of CASES) {
    it(`a 180-day save with every application taken on stays under three quarters of 512 KB (seed ${seed}, onboarding ${onboarding ? 'on' : 'off'}${approveAll ? ', approving every payment' : ''})`, () => {
      const { state, mostTrading } = growToDay(seed, 181, approveAll, onboarding);
      expect(state.bank.runEnd).toBeNull();
      expect(state.clock.day).toBe(182);
      expect(onboardingOf(state).enabled).toBe(onboarding);
      expect(mostTrading).toBe(PARAMS.onboarding.maxMerchants);
      const raw = serialiseSave(state, { build: 'b', generation: 1 }, RICH);
      const read = readSave(raw);
      expect(read.ok).toBe(true);
      if (!read.ok) return;
      // Every ledger balance survives compaction (P15), and so do the losses by reason the first-review report counts.
      expect(balances(read.state.ledger)).toEqual(balances(state.ledger));
      expect(lossesByReason(read.state, read.state.ledger.postings)).toEqual(lossesByReason(state, state.ledger.postings));
      // Old chargebacks did fold: the save keeps far fewer than the game has had.
      expect(read.state.disputes.items.length).toBeLessThan(state.disputes.items.length / 4);
      const bytes = new TextEncoder().encode(raw).length;
      expect(bytes, `${bytes} bytes, ${((bytes / LIMIT) * 100).toFixed(1)}% of the limit`).toBeLessThan((LIMIT * 3) / 4);
    }, 120_000);
  }
});
