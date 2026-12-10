// P7: for any seed and command sequence, two runs give identical state, and a run that is saved,
// reloaded and continued reaches the same state as one never interrupted (R20, R65). The commands
// come from a seeded random player that reads only what the screens show, so the sequences cover
// tutorial prompts, payment decisions, chargebacks, settlement, hiring, rules and the report. Each
// interruption goes through the real slots: save with the saver, load with loadGame, and carry on
// from the loaded state, as Continue does. A save is compacted (R73, compact.ts): detail past the
// chargeback windows folds into totals, so a reloaded run reaches the uninterrupted run compacted,
// with every balance the same.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { compactState } from '../../src/save/compact.ts';
import { loadGame } from '../../src/save/load.ts';
import { BUILD_ID } from '../../src/save/serialise.ts';
import { createSaver } from '../../src/save/slots.ts';
import { step, type Command, type Input } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { balances } from '../../src/sim/ledger.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { firstReviewOpen } from '../../src/sim/story.ts';
import { MemoryStorage } from './memory-storage.ts';

/** A number from 0 to 2^32 - 1 fixed by the seed and the step. */
function noise(seed: number, i: number): number {
  let x = (Math.imul(seed, 0x9e3779b1) ^ Math.imul(i + 1, 0x85ebca6b)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}

/** The input a random player gives at step `i`, from what the state shows. */
function nextInput(state: GameState, seed: number, i: number): Input {
  const r = noise(seed, i);
  const id = `p7-${i}`;
  const command = (c: Omit<Command, 'id'>): Input => ({ kind: 'command', command: { id, ...c } as Command });
  const prompt = state.tutorial.prompt;
  if (prompt !== null) return r % 4 === 0 ? command({ type: 'skipTutorial', payload: {} }) : command({ type: 'dismissTutorialPrompt', payload: { step: prompt } });
  if (firstReviewOpen(state)) return command({ type: 'keepPlaying', payload: {} });
  if (state.staff.prompt && state.staff.candidates.length > 0 && r % 3 === 0) return command({ type: 'hire', payload: { candidateId: state.staff.candidates[r % state.staff.candidates.length].id } });
  const queue = authorisationQueue(state);
  const disputes = disputesQueue(state).filter((c) => c.heldBy === 'player');
  switch (r % 12) {
    case 0:
    case 1:
      if (queue.length > 0) return command({ type: 'approvePayment', payload: { paymentId: queue[0].id } });
      break;
    case 2:
      if (queue.length > 0) return command({ type: 'declinePayment', payload: { paymentId: queue[queue.length - 1].id } });
      break;
    case 3:
      if (queue.length > 0) return command({ type: 'holdPayment', payload: { paymentId: queue[0].id } });
      break;
    case 4:
      if (disputes.length > 0) {
        const c = disputes[0];
        return c.available.length > 0 && r % 2 === 0
          ? command({ type: 'fightChargeback', payload: { chargebackId: c.id, evidence: [...c.available] } })
          : command({ type: 'acceptChargeback', payload: { chargebackId: c.id } });
      }
      break;
    case 5:
      return command({ type: 'runSettlement', payload: {} });
    case 6:
      // A repeat of the last command's id: applied once only (R21).
      return { kind: 'command', command: { id: `p7-${i - 1}`, type: 'runSettlement', payload: {} } };
    default:
      break;
  }
  return { kind: 'tick', ms: 1 + (r % 6000) };
}

function run(seed: number, steps: number, from?: { state: GameState; at: number }): GameState {
  let state = from?.state ?? createInitialState(seed, PARAMS, { tutorial: true });
  for (let i = from?.at ?? 0; i < steps && state.bank.runEnd === null; i++) state = step(state, nextInput(state, seed, i), PARAMS).state;
  return state;
}

/** Saves `state` through the slots, after `earlier` saves, and loads it back as Continue would. */
function saveAndReload(state: GameState, earlier: readonly GameState[]): GameState {
  const storage = new MemoryStorage();
  const saver = createSaver(storage, BUILD_ID, null);
  for (const e of earlier) saver.save(e);
  expect(saver.save(state)).toBe(true);
  const loaded = loadGame(storage);
  if (loaded.kind !== 'current') throw new Error(`expected the current save, got ${loaded.kind}`);
  return loaded.state;
}

const SEEDS = [1, 2, 3, 42, 777, 9001, 123456, 0xdeadbeef];
const STEPS = 1500;

describe('P7: determinism and save, reload, continue', () => {
  it('the random player reaches the interesting parts of a run', () => {
    const ends = SEEDS.map((seed) => run(seed, STEPS));
    expect(Math.max(...ends.map((s) => s.clock.day))).toBeGreaterThanOrEqual(8);
    expect(ends.some((s) => s.staff.members.length > 0)).toBe(true);
    expect(ends.some((s) => s.disputes.items.length > 0)).toBe(true);
    expect(ends.some((s) => s.settlement.batches.length > 0)).toBe(true);
  });

  it('two runs of the same seed and commands give identical state', () => {
    for (const seed of SEEDS) expect(run(seed, STEPS)).toStrictEqual(run(seed, STEPS));
  });

  it('a run saved, reloaded and continued at any point reaches the uninterrupted state', () => {
    for (const seed of SEEDS) {
      const whole = run(seed, STEPS);
      // Several interruptions in one run, each through the real slots.
      const stops = [0, 1, 7, ...[0.1, 0.33, 0.5, 0.77, 0.95].map((f) => Math.floor(STEPS * f))];
      let state = createInitialState(seed, PARAMS, { tutorial: true });
      let at = 0;
      const saved: GameState[] = [];
      for (const stop of stops) {
        state = run(seed, stop, { state, at });
        at = Math.max(at, stop);
        state = saveAndReload(state, saved);
        saved.push(state);
      }
      const end = run(seed, STEPS, { state, at });
      expect(balances(end.ledger)).toEqual(balances(whole.ledger));
      expect(compactState(end, PARAMS)).toStrictEqual(compactState(whole, PARAMS));
    }
  });

  it('a run continued from the backup reaches the state the uninterrupted run had at that save, and plays on the same', () => {
    const seed = 31337;
    const half = run(seed, STEPS / 2);
    const storage = new MemoryStorage();
    const saver = createSaver(storage, BUILD_ID, null);
    saver.save(half);
    saver.save(run(seed, STEPS));
    // The current save is damaged: the backup is the game at half way.
    const current = storage.items.get('float.founder.save.b') as string;
    storage.items.set('float.founder.save.b', `${current.slice(0, -1)}${current.endsWith('A') ? 'B' : 'A'}`);
    const loaded = loadGame(storage);
    expect(loaded.kind).toBe('backup');
    if (loaded.kind !== 'backup') return;
    expect(loaded.state).toStrictEqual(compactState(half, PARAMS));
    expect(compactState(run(seed, STEPS, { state: loaded.state, at: STEPS / 2 }), PARAMS)).toStrictEqual(compactState(run(seed, STEPS), PARAMS));
  });
});
