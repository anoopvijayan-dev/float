// Save codes and compaction (P10 with R73). A save code wraps the same body as a stored save (design:
// Interfaces and contracts), so it is compacted too: an uncompacted long game is several times the
// 512 KB a save may take. Before the fold horizon nothing folds, and importing a code gives exactly the
// state exported. Past it, importing gives the compacted state: every ledger balance, the clock, the
// merchants, staff and rules, every chargeback and every payment whose window is open are the same,
// exporting again gives the same code's state, and the imported game plays on as the original does.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { exportCode, importCode } from '../../src/save/code.ts';
import { chargebackDone, compactState, foldThroughDay, KEEP_COMMAND_IDS } from '../../src/save/compact.ts';
import { balances } from '../../src/sim/ledger.ts';
import type { GameState } from '../../src/sim/state.ts';
import { longRunner, type LongPlay } from './compact.play.ts';

const W = PARAMS.disputes.windowDays;

async function roundTrip(state: GameState, method: 'z' | 'p'): Promise<GameState> {
  const result = await importCode(await exportCode(state, method));
  if (!result.ok) throw new Error(`import failed: ${result.reason}`);
  return result.state;
}

describe('P10 with compaction: exporting a save code and importing it', () => {
  it('gives exactly the state exported while nothing is past the fold horizon', async () => {
    const state = longRunner(4, PARAMS, { hire: false }).until(13);
    expect(foldThroughDay(state, PARAMS)).toBe(0);
    for (const method of ['z', 'p'] as const) expect(await roundTrip(state, method)).toStrictEqual(state);
  });

  for (const [seed, day, style] of [
    [4, 40, { hire: false }],
    [9, 30, { hire: true, rules: true }],
    [2, 90, { hire: false, approveAll: true }],
  ] as readonly [number, number, LongPlay][]) {
    it(`gives the compacted state past it, the same game in all that the game reads, and plays on the same (seed ${seed}, day ${day})`, async () => {
      const runner = longRunner(seed, PARAMS, style);
      const state = runner.until(day);
      expect(state.bank.runEnd).toBeNull();
      expect(foldThroughDay(state, PARAMS)).toBeGreaterThan(0);
      for (const method of ['z', 'p'] as const) {
        const imported = await roundTrip(state, method);
        expect(imported).toStrictEqual(compactState(state, PARAMS));
        expect(imported.payments.items.length).toBeLessThan(state.payments.items.length);
        expect(balances(imported.ledger)).toEqual(balances(state.ledger));
        for (const key of ['seed', 'rng', 'clock', 'merchants', 'merchantRng', 'staff', 'incidents', 'story', 'companyName'] as const) {
          expect(imported[key], key).toStrictEqual(state[key]);
        }
        expect(imported.appliedCommandIds).toStrictEqual(state.appliedCommandIds.slice(-KEEP_COMMAND_IDS));
        // Every chargeback something can still happen to is as it was; those settled for good may have folded.
        expect({ ...imported.disputes, items: null }).toStrictEqual({ ...state.disputes, items: null });
        const old = (d: number) => d <= foldThroughDay(state, PARAMS);
        for (const x of state.disputes.items) if (!chargebackDone(x, old)) expect(imported.disputes.items, x.id).toContainEqual(x);
        expect(imported.work.rules).toStrictEqual(state.work.rules);
        const kept = new Map(imported.payments.items.map((p) => [p.id, p]));
        for (const p of state.payments.items) if (p.decision === null || p.decision.day + W >= state.clock.day) expect(kept.get(p.id), p.id).toStrictEqual(p);
        // A code of the imported game imports to the same state.
        expect(await roundTrip(imported, method)).toStrictEqual(imported);
      }
      const imported = await roundTrip(state, 'p');
      const continued = longRunner(seed, PARAMS, style, imported).until(day + 5);
      const whole = runner.until(day + 5);
      expect(continued.clock).toEqual(whole.clock);
      expect(balances(continued.ledger)).toEqual(balances(whole.ledger));
      expect(compactState(continued, PARAMS)).toStrictEqual(compactState(whole, PARAMS));
    }, 60_000);
  }
});
