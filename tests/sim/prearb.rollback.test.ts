// From hardening (R21, R29, R69, R81, P8): a repeated fight command draws nothing more; and the
// rollback path for pre-arbitration, switching its build flag off, run on a saved game as the shell
// runs it (createRunEnd's restart), withdraws open and fought cases with no money moved, keeps
// decided ones as they were, and saves again. A format 4 game read by this build migrates with no case.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { createRunEnd } from '../../src/app/rewind.ts';
import { readStoredSave } from '../../src/save/migrate.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { balances, trialBalance } from '../../src/sim/ledger.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { prearbOf, prearbQueue, type PrearbCase } from '../../src/sim/prearb.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const P: Params = { ...PARAMS, prearb: { ...PARAMS.prearb, contestBps: 10_000 } };
let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `prb${++ids}`, type, payload } as Command, P).state;

/** Plays until at least `cases` cases have opened (seeded), fighting every chargeback it can. */
function contested(seed: number, cases: number): GameState {
  let s = createInitialState(seed, P, { preArbitration: true });
  while (s.disputes.items.filter((c) => c.prearb !== undefined).length < cases) {
    if (s.clock.day > 80 || s.bank.runEnd !== null) throw new Error(`seed ${seed}: too few cases by day ${s.clock.day}, run end ${JSON.stringify(s.bank.runEnd)}`);
    for (const q of authorisationQueue(s)) s = run(s, q.signals.riskScore >= 60 ? 'declinePayment' : 'approvePayment', { paymentId: q.id });
    for (const c of s.disputes.items.filter((x) => x.status === 'open' && x.available.length > 0)) s = run(s, 'fightChargeback', { chargebackId: c.id, evidence: c.available });
    if (s.clock.msIntoDay >= P.clock.realMsPerBusinessDay - 10_000 && s.settlement.lastRunDay !== s.clock.day) s = run(s, 'runSettlement', {});
    s = tick(s, 1_000, P).state;
  }
  return s;
}

/** A store and the shell's run-end controls, as main.ts makes them, with pre-arbitration as `flag` says. */
function shell(state: GameState, flag: boolean) {
  let current = state;
  const store = { get state() { return current; }, replace(s: GameState) { current = s; }, subscribe: () => () => undefined } as unknown as Parameters<typeof createRunEnd>[0];
  const controls = createRunEnd(store, P, { newSeed: () => 1, command: (type, payload) => ({ id: `sh${++ids}`, type, payload }) as Command, onboarding: true, reconciliationBreaks: true, preArbitration: flag });
  return { controls, get state() { return current; } };
}

describe('pre-arbitration hardening', () => {
  it('a fight command sent twice with one id fights once and draws once (P8)', () => {
    const s = contested(13, 1);
    const caseId = (prearbQueue(s)[0].prearb as PrearbCase).id;
    const c = prearbQueue(s)[0];
    const cmd = { id: 'dup-fight', type: 'fightPrearb', payload: { caseId, evidence: c.available } } as Command;
    const once = applyCommand(s, cmd, P).state;
    const twice = applyCommand(once, cmd, P);
    expect(twice.state).toBe(once);
    expect(twice.events).toEqual([{ type: 'commandIgnored', id: 'dup-fight', reason: 'already applied' }]);
    expect(prearbOf(once).rng).not.toEqual(prearbOf(s).rng);
  });

  it('switching the flag off on a continued save withdraws live cases, moves no money, keeps decided ones, and saves again (R81 rollback)', () => {
    const seen = { withdrawn: 0, keptDecided: 0 };
    for (const seed of [13, 21, 34, 55, 89, 144, 233]) {
      let s = contested(seed, 2);
      // The first open case is fought once more (live at the switch); any other is accepted (decided).
      const [first, ...rest] = prearbQueue(s);
      if (first !== undefined && first.available.length > 0) s = run(s, 'fightPrearb', { caseId: (first.prearb as PrearbCase).id, evidence: first.available });
      for (const c of rest) s = run(s, 'acceptPrearb', { caseId: (c.prearb as PrearbCase).id });
      const raw = serialiseSave(s, { build: 'newer', generation: 1 }, P);
      const read = readSave(raw);
      if (!read.ok) throw new Error(read.reason);
      const before = read.state;
      const sh = shell(before, false);
      // createRunEnd's restart is what main.ts runs for a continued or loaded game (src/app/rewind.ts).
      sh.controls.restart(before);
      const after = sh.state;
      expect(prearbOf(after).enabled, `seed ${seed}`).toBe(false);
      expect(balances(after.ledger), `seed ${seed}`).toEqual(balances(before.ledger));
      for (const c of before.disputes.items) {
        const pa = c.prearb;
        if (pa === undefined) continue;
        const now = after.disputes.items.find((x) => x.id === c.id)?.prearb as PrearbCase;
        if (pa.status === 'open' || pa.status === 'fighting') {
          expect(now, `seed ${seed} ${pa.id}`).toMatchObject({ status: 'withdrawn', outcome: { charged: 0, postingId: null } });
          seen.withdrawn++;
        } else {
          expect(now, `seed ${seed} ${pa.id}`).toEqual(pa);
          seen.keptDecided++;
        }
      }
      // Played on with the flag off: no case opens or is charged, and the books balance.
      let later = after;
      for (let i = 0; i < 6; i++) later = tick(later, P.clock.realMsPerBusinessDay, P).state;
      expect(later.disputes.items.filter((c) => c.prearb !== undefined).length, `seed ${seed}`).toBe(after.disputes.items.filter((c) => c.prearb !== undefined).length);
      expect(later.disputes.items.every((c) => c.prearb === undefined || c.prearb.status !== 'open'), `seed ${seed}`).toBe(true);
      expect(trialBalance(later.ledger)).toBe(0n);
      const again = readSave(serialiseSave(later, { build: 'older-flag', generation: 2 }, P));
      expect(again.ok, `seed ${seed}`).toBe(true);
    }
    expect(seen.withdrawn).toBeGreaterThan(0);
    expect(seen.keptDecided).toBeGreaterThan(0);
  });

  it('a format 4 fixture loads in this build with no case and pre-arbitration off until the flag says', () => {
    for (const name of ['v4-new-game.save', 'v4-hired-with-rules.save', 'v4-diligent-first-review.save']) {
      const read = readStoredSave(readFileSync(join(import.meta.dirname, '..', 'save', 'fixtures', name), 'utf8'));
      if (!read.ok) throw new Error(`${name}: ${read.reason}`);
      expect(read.migratedFrom, name).toBe(4);
      expect(read.state.prearb, name).toBeUndefined();
      expect(prearbOf(read.state).enabled, name).toBe(false);
      expect(read.state.disputes.items.some((c) => c.prearb !== undefined), name).toBe(false);
    }
  });
});
