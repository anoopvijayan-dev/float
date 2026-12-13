// R73 with pre-arbitration on, as the shipped build has it (reviewer finding on T31). The R73 tests in
// tests/sim/onboarding.size.test.ts and tests/sim/recon.size.test.ts accept every chargeback, so no
// fight is won and no case ever opens; and compaction keeps a chargeback until its case is decided
// (chargebackDone). Here a full book of merchants plays 180 business days with every non-core system
// on (onboarding, reconciliation breaks, pre-arbitration), at the shipped contest rate and at a raised
// one. The player fights every chargeback it has evidence for, and accepts, fights or leaves each case
// in turn, so cases are decided all three ways. The exact string the saver writes is measured against
// 512 KB, with the bound at three quarters of it, as the other R73 tests have it.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { loadGame } from '../../src/save/load.ts';
import { BUILD_ID } from '../../src/save/serialise.ts';
import { createSaver } from '../../src/save/slots.ts';
import { META_KEY, SLOT_KEYS } from '../../src/save/storage.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { balances } from '../../src/sim/ledger.ts';
import { pendingApplications } from '../../src/sim/onboarding.ts';
import { openBreaks } from '../../src/sim/recon.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { MemoryStorage } from '../save/memory-storage.ts';

const LIMIT = 512 * 1024;
const RICH: Params = { ...PARAMS, money: { ...PARAMS.money, startingCashPence: 50_000_000 } };
let ids = 0;

function play(seed: number, params: Params): { state: GameState; cases: number } {
  const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `psz${++ids}`, type, payload } as Command, params).state;
  let s = createInitialState(seed, params, { onboarding: true, reconciliationBreaks: true, preArbitration: true });
  const opened = new Set<string>();
  let turn = 0;
  while (s.clock.day <= 181 && s.bank.runEnd === null) {
    for (const a of pendingApplications(s)) s = run(s, 'approveApplication', { applicationId: a.id, reserve: params.reserves.starting[a.type] });
    for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, p.signals.riskScore < 50 ? 'approvePayment' : 'declinePayment', { paymentId: p.id });
    for (const c of s.disputes.items.filter((x) => x.status === 'open')) {
      s = c.available.length > 0 ? run(s, 'fightChargeback', { chargebackId: c.id, evidence: [...c.available] }) : run(s, 'acceptChargeback', { chargebackId: c.id });
    }
    for (const c of s.disputes.items.filter((x) => x.prearb?.status === 'open')) {
      const id = c.prearb?.id as string;
      if (opened.has(id)) continue;
      opened.add(id);
      // In turn: accept, fight once more, or leave it to be lost by default.
      const pick = turn++ % 3;
      if (pick === 0) s = run(s, 'acceptPrearb', { caseId: id });
      else if (pick === 1 && c.available.length > 0) s = run(s, 'fightPrearb', { caseId: id, evidence: [...c.available] });
    }
    for (const b of openBreaks(s)) s = run(s, 'resolveBreak', { breakId: b.id });
    if (s.clock.msIntoDay >= params.clock.realMsPerBusinessDay - 12_000 && s.settlement.lastRunDay !== s.clock.day) s = run(s, 'runSettlement', {});
    s = tick(s, 6_000, params).state;
  }
  return { state: s, cases: opened.size };
}

describe('R73 with pre-arbitration on', () => {
  for (const [seed, contestBps] of [
    [1, PARAMS.prearb.contestBps],
    [2, PARAMS.prearb.contestBps],
    [3, 10_000],
  ] as const) {
    it(`a 180-day save stays under three quarters of 512 KB (seed ${seed}, issuer contests ${contestBps / 100}% of won fights)`, () => {
      const params: Params = { ...RICH, prearb: { ...RICH.prearb, contestBps } };
      const { state, cases } = play(seed, params);
      expect(state.bank.runEnd).toBeNull();
      expect(state.clock.day).toBe(182);
      // Cases did open, so the save holds what they add.
      expect(cases).toBeGreaterThan(contestBps === 10_000 ? 40 : 10);
      const storage = new MemoryStorage();
      expect(createSaver(storage, BUILD_ID, null).save(state)).toBe(true);
      const slot = (JSON.parse(storage.items.get(META_KEY) as string) as { current: 'a' | 'b' }).current;
      const raw = storage.items.get(SLOT_KEYS[slot]) as string;
      const loaded = loadGame(storage);
      expect(loaded.kind).toBe('current');
      if (loaded.kind !== 'current') return;
      expect(balances(loaded.state.ledger)).toEqual(balances(state.ledger));
      const bytes = new TextEncoder().encode(raw).length;
      console.log(`R73 prearb seed ${seed} contest ${contestBps}bps: ${bytes} bytes (${((bytes / LIMIT) * 100).toFixed(1)}%), ${cases} cases, ${state.disputes.items.length} chargebacks, ${loaded.state.disputes.items.length} kept`);
      expect(bytes).toBeLessThan((LIMIT * 3) / 4);
    }, 180_000);
  }
});
