// R73 with reconciliation breaks on, as the shipped build has them (hardener-59 probe). The R73
// tests in tests/sim/onboarding.size.test.ts and tests/save/compact.test.ts play with breaks off.
// Here a full book of merchants plays 180 business days at the shipped break rates, with a player who
// resolves every break the day it is found, and one who resolves only some, and the exact string the
// saver writes is measured against 512 KB, with the bound at three quarters of it.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { loadGame } from '../../src/save/load.ts';
import { BUILD_ID } from '../../src/save/serialise.ts';
import { createSaver } from '../../src/save/slots.ts';
import { META_KEY, SLOT_KEYS } from '../../src/save/storage.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { balances } from '../../src/sim/ledger.ts';
import { pendingApplications } from '../../src/sim/onboarding.ts';
import { openBreaks, reconOf } from '../../src/sim/recon.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { MemoryStorage } from '../save/memory-storage.ts';

const LIMIT = 512 * 1024;
const RICH: Params = { ...PARAMS, money: { ...PARAMS.money, startingCashPence: 50_000_000 } };
let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `rsz${++ids}`, type, payload } as Command, RICH).state;

/** `resolveEvery`: the player resolves a break whose number is a multiple of it; 1 resolves them all. */
function play(seed: number, resolveEvery: number): GameState {
  let s = createInitialState(seed, RICH, { onboarding: true, reconciliationBreaks: true });
  while (s.clock.day <= 181 && s.bank.runEnd === null) {
    for (const a of pendingApplications(s)) s = run(s, 'approveApplication', { applicationId: a.id, reserve: RICH.reserves.starting[a.type] });
    for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, p.signals.riskScore < 50 ? 'approvePayment' : 'declinePayment', { paymentId: p.id });
    for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id });
    for (const b of openBreaks(s)) if (Number(b.id.split('-')[1]) % resolveEvery === 0) s = run(s, 'resolveBreak', { breakId: b.id });
    if (s.clock.msIntoDay >= RICH.clock.realMsPerBusinessDay - 12_000 && s.settlement.lastRunDay !== s.clock.day) s = run(s, 'runSettlement', {});
    s = tick(s, 6_000, RICH).state;
  }
  return s;
}

describe('R73 with reconciliation breaks on', () => {
  for (const [seed, resolveEvery] of [
    [1, 1],
    [2, 1],
    [1, 2],
    [3, 3],
  ] as const) {
    it(`a 180-day save stays under three quarters of 512 KB (seed ${seed}, resolving ${resolveEvery === 1 ? 'every break' : `one break in ${resolveEvery}`})`, () => {
      const state = play(seed, resolveEvery);
      expect(state.bank.runEnd).toBeNull();
      expect(state.clock.day).toBe(182);
      expect(reconOf(state).breaks.length).toBeGreaterThan(50);
      const storage = new MemoryStorage();
      expect(createSaver(storage, BUILD_ID, null).save(state)).toBe(true);
      const slot = (JSON.parse(storage.items.get(META_KEY) as string) as { current: 'a' | 'b' }).current;
      const raw = storage.items.get(SLOT_KEYS[slot]) as string;
      const loaded = loadGame(storage);
      expect(loaded.kind).toBe('current');
      if (loaded.kind !== 'current') return;
      expect(balances(loaded.state.ledger)).toEqual(balances(state.ledger));
      const bytes = new TextEncoder().encode(raw).length;
      console.log(`R73 recon seed ${seed} resolve 1/${resolveEvery}: ${bytes} bytes (${((bytes / LIMIT) * 100).toFixed(1)}%), ${reconOf(state).breaks.length} breaks, ${openBreaks(state).length} open, ${reconOf(loaded.state).breaks.length} kept`);
      expect(bytes).toBeLessThan((LIMIT * 3) / 4);
    }, 180_000);
  }
});
