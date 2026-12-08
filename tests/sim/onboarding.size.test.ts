// R73 with the merchants onboarding brings (hardener-53 probe). A save must stay under 512 KB for 180
// business days of play. The R73 tests in tests/save/compact.test.ts play games whose two starting
// merchants are the whole book, as every game was before onboarding. Here the player takes on every
// application, so the book grows to maxMerchants (8), as it also does with onboarding switched off,
// when applications arrive pre-approved. Payments are approved below a risk score of 50, chargebacks
// accepted and settlement run each day, with the compact.test RICH cash so the run reaches day 181.
//
// Found by the probe at seed 1: about 1.24 MB (237% of the limit); seeds 2 and 4 gave 1,243,674
// and 1,178,490, and approving every payment 1,380,659 to 1,526,563. With the two starting merchants
// only, the same play is about 225 KB. The kept detail grows with the merchants: payments inside
// their window, chargebacks (kept whatever their age), one folded posting per merchant per day, and
// the applied command ids. This needs an owner decision (a lower merchant cap, a coarser fold, or a
// different budget), so this test states the requirement and fails until one is made.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { pendingApplications } from '../../src/sim/onboarding.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const LIMIT = 512 * 1024;
const RICH: Params = { ...PARAMS, money: { ...PARAMS.money, startingCashPence: 50_000_000 } };
const SEED = 1;

let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `sz${++ids}`, type, payload } as Command, RICH).state;

function growToDay(seed: number, last: number): { state: GameState; mostTrading: number } {
  let s = createInitialState(seed, RICH);
  let mostTrading = 0;
  while (s.clock.day <= last && s.bank.runEnd === null) {
    for (const a of pendingApplications(s)) s = run(s, 'approveApplication', { applicationId: a.id, reserve: RICH.reserves.starting[a.type] });
    for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, p.signals.riskScore < 50 ? 'approvePayment' : 'declinePayment', { paymentId: p.id });
    for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id });
    if (s.clock.msIntoDay >= RICH.clock.realMsPerBusinessDay - 12_000 && s.settlement.lastRunDay !== s.clock.day) s = run(s, 'runSettlement', {});
    mostTrading = Math.max(mostTrading, s.merchants.filter((m) => m.status === 'active').length);
    s = tick(s, 6_000, RICH).state;
  }
  return { state: s, mostTrading };
}

describe('R73 with a full book of merchants', () => {
  it(`a 180-day save of a game that took on every application stays under 512 KB (seed ${SEED})`, () => {
    const { state, mostTrading } = growToDay(SEED, 181);
    expect(state.bank.runEnd).toBeNull();
    expect(mostTrading).toBe(PARAMS.onboarding.maxMerchants);
    const raw = serialiseSave(state, { build: 'b', generation: 1 }, RICH);
    expect(readSave(raw).ok).toBe(true);
    const bytes = new TextEncoder().encode(raw).length;
    expect(bytes, `${bytes} bytes, ${((bytes / LIMIT) * 100).toFixed(1)}% of the limit`).toBeLessThan(LIMIT);
  }, 120_000);
});
