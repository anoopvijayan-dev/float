// R73 with the merchants onboarding brings (hardener-53 probe; owner's decisions of 2026-12-08 and
// 2026-12-10, D40). A save must stay under 512 KB for 180 business days of play. The R73 tests in
// tests/save/compact.test.ts play games whose two starting merchants are the whole book, as every game
// was before onboarding. Here the book grows to maxMerchants (8): the player takes on every
// application, or, with onboarding switched off, applications arrive pre-approved. Payments are
// approved below a risk score of 50 (or all of them, which draws the most chargebacks), chargebacks
// accepted and settlement run each day, with the compact.test RICH cash so the run reaches day 181.
//
// Compaction alone, even the coarser fold of 2026-12-08 (postings per week, old chargebacks and
// command ids folded), left these saves at 600 to 640 KB: the in-window detail P15 keeps is most of
// it. So from format 3 the stored body is packed (src/save/pack.ts), and what is measured here is
// the exact string the game's saver writes to storage. The bound is three quarters of the limit, so
// the margin is a quarter of it; the packed saves come to under a fifth.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { loadGame } from '../../src/save/load.ts';
import { BUILD_ID, serialiseSave } from '../../src/save/serialise.ts';
import { createSaver } from '../../src/save/slots.ts';
import { META_KEY, SLOT_KEYS } from '../../src/save/storage.ts';
import { MemoryStorage } from '../save/memory-storage.ts';
import { compactState } from '../../src/save/compact.ts';
import { MAX_CHAIN_LINKS } from '../../src/sim/bank.ts';
import { balances } from '../../src/sim/ledger.ts';
import { holdRemaining } from '../../src/sim/reserves.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { onboardingOf, pendingApplications } from '../../src/sim/onboarding.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { lossesByReason } from '../../src/sim/story.ts';

const LIMIT = 512 * 1024;
const RICH: Params = { ...PARAMS, money: { ...PARAMS.money, startingCashPence: 50_000_000 } };

let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `sz${++ids}`, type, payload } as Command, RICH).state;

function growToDay(seed: number, last: number, approveAll: boolean, onboarding: boolean): { state: GameState; mostTrading: number; midway: GameState } {
  let s = createInitialState(seed, RICH, { onboarding });
  let mostTrading = 0;
  let midway = s;
  while (s.clock.day <= last && s.bank.runEnd === null) {
    for (const a of pendingApplications(s)) s = run(s, 'approveApplication', { applicationId: a.id, reserve: RICH.reserves.starting[a.type] });
    for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, approveAll || p.signals.riskScore < 50 ? 'approvePayment' : 'declinePayment', { paymentId: p.id });
    for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id });
    if (s.clock.msIntoDay >= RICH.clock.realMsPerBusinessDay - 12_000 && s.settlement.lastRunDay !== s.clock.day) s = run(s, 'runSettlement', {});
    mostTrading = Math.max(mostTrading, s.merchants.filter((m) => m.status === 'active').length);
    s = tick(s, 6_000, RICH).state;
    if (s.clock.day <= MIDWAY) midway = s;
  }
  return { state: s, mostTrading, midway };
}

/** The day the save is also looked at, to see what it keeps does not grow with the days played. */
const MIDWAY = 91;

/** The unreleased fixed-reserve holds a compacted save keeps, by merchant: how many and what is left of them. */
function fixedHolds(state: GameState): Map<string, { count: number; left: number }> {
  const c = compactState(state, PARAMS);
  const by = new Map<string, { count: number; left: number }>();
  for (const h of c.reserves.holds) {
    if (h.kind !== 'fixed' || h.releasedDay !== null) continue;
    const sum = by.get(h.merchantId) ?? { count: 0, left: 0 };
    by.set(h.merchantId, { count: sum.count + 1, left: sum.left + holdRemaining(c.reserves, h) });
  }
  return by;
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
      const { state, mostTrading, midway } = growToDay(seed, 181, approveAll, onboarding);
      expect(state.bank.runEnd).toBeNull();
      expect(state.clock.day).toBe(182);
      expect(onboardingOf(state).enabled).toBe(onboarding);
      expect(mostTrading).toBe(PARAMS.onboarding.maxMerchants);
      // Saved as the game saves, and the string it wrote to storage measured.
      const storage = new MemoryStorage();
      expect(createSaver(storage, BUILD_ID, null).save(state)).toBe(true);
      const slot = (JSON.parse(storage.items.get(META_KEY) as string) as { current: 'a' | 'b' }).current;
      const raw = storage.items.get(SLOT_KEYS[slot]) as string;
      const loaded = loadGame(storage);
      expect(loaded.kind).toBe('current');
      if (loaded.kind !== 'current') return;
      const read = { state: loaded.state };
      // Every ledger balance survives compaction (P15), and so do the losses by reason the first-review report counts.
      expect(balances(read.state.ledger)).toEqual(balances(state.ledger));
      expect(lossesByReason(read.state, read.state.ledger.postings)).toEqual(lossesByReason(state, state.ledger.postings));
      // Old chargebacks did fold: the save keeps far fewer than the game has had.
      expect(read.state.disputes.items.length).toBeLessThan(state.disputes.items.length / 4);
      // Nothing kept grows with the days played. Sponsor bank reviews fold past the horizon: the save
      // keeps the latest and at most the chain that could end the run, whatever the 60 the game has had.
      expect(state.bank.reviews.length).toBe(60);
      expect(read.state.bank.reviews.length).toBeLessThanOrEqual(MAX_CHAIN_LINKS + 1);
      // A fixed reserve's unreleased holds stay (the core still uses and releases each one, so folding
      // them would change a continued game, P7), but what is left of them never passes the merchant's
      // target. And the save written at day 181 is no more than a quarter larger than at day 91.
      const holds = fixedHolds(state);
      let checked = 0;
      for (const [merchantId, { left }] of holds) {
        const m = state.merchants.find((x) => x.id === merchantId);
        if (m?.reserve.kind !== 'fixed' || state.reserves.changes.some((c) => c.merchantId === merchantId)) continue;
        expect(left).toBeLessThanOrEqual(m.reserve.targetPence);
        checked += 1;
      }
      expect(checked).toBeGreaterThan(0);
      const bytes = new TextEncoder().encode(raw).length;
      const midBytes = new TextEncoder().encode(serialiseSave(midway, { build: BUILD_ID, generation: 1 })).length;
      expect(midway.clock.day).toBe(MIDWAY);
      expect(bytes, `${bytes} bytes at day 181, ${midBytes} at day ${MIDWAY}`).toBeLessThanOrEqual(midBytes * 1.25);
      expect(bytes, `${bytes} bytes, ${((bytes / LIMIT) * 100).toFixed(1)}% of the limit`).toBeLessThan((LIMIT * 3) / 4);
      console.log(`R73 seed ${seed}, onboarding ${onboarding ? 'on' : 'off'}${approveAll ? ', approve all' : ''}: ${bytes} bytes stored (${((bytes / LIMIT) * 100).toFixed(1)}% of 512 KB); day ${MIDWAY}: ${midBytes}`);
    }, 120_000);
  }
});
