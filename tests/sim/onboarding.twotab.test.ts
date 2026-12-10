// Two tabs deciding the same merchant application differently (R42, R72). Each tab is a saver and a
// tab saver over one shared storage, as two browser tabs share localStorage. Tab A approves app-1
// with a reserve; tab B, opened on the same save, declines it. Whatever order their saves land in,
// the game a later visit continues is one tab's whole game: app-1 approved with its merchant on the
// books, or declined with no merchant, never a decision without its merchant or a merchant without
// its decision. The race in real browsers is tests/e2e/tabs.spec.ts:345.
import { describe, expect, it } from 'vitest';
import { PARAMS, type ReserveSetting } from '../../src/params/params.ts';
import { loadGame } from '../../src/save/load.ts';
import { createSaver } from '../../src/save/slots.ts';
import { createTabSaver } from '../../src/save/tabs.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { findApplication } from '../../src/sim/onboarding.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { MemoryStorage } from '../save/memory-storage.ts';

const BUILD = 'test-build';
const DAY = PARAMS.clock.realMsPerBusinessDay;
const ROLLING_10: ReserveSetting = { kind: 'rolling', bps: 1_000 };

function tab(s: MemoryStorage) {
  const found = loadGame(s);
  const saver = createSaver(s, BUILD, found.kind === 'current' || found.kind === 'backup' ? found.position : null);
  return { tabSaver: createTabSaver(s, saver), state: found.kind === 'current' ? found.state : null };
}

const command = (id: string, type: Command['type'], payload: unknown) => ({ id, type, payload }) as Command;

function consistent(state: GameState): string {
  const a = findApplication(state, 'app-1')!;
  const made = state.merchants.filter((m) => m.name === a.name);
  if (a.status === 'approved') {
    expect(made).toHaveLength(1);
    expect(made[0]).toMatchObject({ id: a.decision!.merchantId, reserve: ROLLING_10 });
  } else {
    // Declined, or still waiting when neither tab's decision was saved.
    expect(['declined', 'pending']).toContain(a.status);
    expect(made).toEqual([]);
  }
  return a.status;
}

describe('two tabs deciding one application (R42, R72)', () => {
  // Every order of: A claims, B claims, A saves its approval, B saves its decline, and a storage
  // event telling A about B's claim (or none).
  const steps = ['aClaim', 'bClaim', 'aSave', 'bSave'] as const;
  const orders: (typeof steps)[number][][] = [];
  const permute = (left: (typeof steps)[number][], done: (typeof steps)[number][]) => {
    if (left.length === 0) orders.push(done);
    for (const x of left) permute(left.filter((y) => y !== x), [...done, x]);
  };
  permute([...steps], []);

  it(`leaves one tab's whole game whatever order ${orders.length} interleavings land in`, () => {
    const seen = new Set<string>();
    for (const order of orders) {
      const s = new MemoryStorage();
      // A game at day 2's open, with app-1 waiting, saved once.
      const base = tick(createInitialState(31, PARAMS), DAY, PARAMS).state;
      expect(findApplication(base, 'app-1')?.status).toBe('pending');
      const first = tab(s);
      expect(first.tabSaver.claim(base)).toBe(true);
      const a = tab(s);
      const b = tab(s);
      const aGame = applyCommand(a.state!, command('a1', 'approveApplication', { applicationId: 'app-1', reserve: ROLLING_10 }), PARAMS).state;
      const bGame = applyCommand(b.state!, command('b1', 'declineApplication', { applicationId: 'app-1' }), PARAMS).state;
      for (const step of order) {
        if (step === 'aClaim') a.tabSaver.claim(a.state!);
        if (step === 'bClaim') b.tabSaver.claim(b.state!);
        if (step === 'aSave') a.tabSaver.save(aGame);
        if (step === 'bSave') b.tabSaver.save(bGame);
      }
      const found = loadGame(s);
      if (found.kind !== 'current') throw new Error(`${order.join(',')}: ${found.kind}`);
      const status = consistent(found.state);
      seen.add(status);
      // And the game continued is exactly one tab's (or the shared starting one).
      const candidates = [aGame, bGame, base].map((g) => JSON.stringify(g.onboarding));
      expect(candidates, order.join(',')).toContain(JSON.stringify(found.state.onboarding));
    }
    // Every outcome occurs across the orders: the last tab to write wins, and a claim after a save writes the game as the tab had it then.
    expect([...seen].sort()).toEqual(['approved', 'declined', 'pending']);
    console.log(`two-tab onboarding: ${orders.length} orders, outcomes ${[...seen].sort().join(', ')}`);
  });
});
