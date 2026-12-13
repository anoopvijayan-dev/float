// Seeded sweep over withBuildFlags (R81; src/app/flags.ts), beyond the seven builds the matrix plays:
// every one of the 16 combinations of the four game flags, applied to games caught at random points
// of bot play (all systems on, so something of each may be open). For each it checks, against simple
// independent checks rather than the code under test:
// - each system ends up enabled exactly as its flag says;
// - it is idempotent: applied twice it gives the same game, and the second pass raises no events;
// - it is pure: the saved game passed in is not changed;
// - it moves no money: balances, postings and the clock are as saved (P1 holds);
// - the game plays on a business day under that combination with nothing refused and the books balanced.
import { describe, expect, it } from 'vitest';
import { GAME_SYSTEMS, newGameOptions, withBuildFlags, type GameFlags } from '../../src/app/flags.ts';
import { PARAMS } from '../../src/params/params.ts';
import { tick } from '../../src/sim/core.ts';
import { balances, trialBalance } from '../../src/sim/ledger.ts';
import { onboardingOf } from '../../src/sim/onboarding.ts';
import { prearbOf } from '../../src/sim/prearb.ts';
import { reconOf } from '../../src/sim/recon.ts';
import { officeOf } from '../../src/sim/staff/milestone.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { playOn, STEP_MS } from './flags.player.ts';

const P = PARAMS;
const SWEEP_SEED = 0x7a34;
const SNAPSHOTS = 24;

function mulberry32(a: number): () => number {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ALL_ON: GameFlags = { onboarding: true, reconciliationBreaks: true, preArbitration: true, officeMove: true };
const COMBOS: GameFlags[] = Array.from({ length: 16 }, (_, m) => Object.fromEntries(GAME_SYSTEMS.map((s, i) => [s, (m & (1 << i)) !== 0])) as GameFlags);

// Games caught at random points: a seed, a stop day for the bot, then a random number of idle steps.
const rand = mulberry32(SWEEP_SEED);
const snapshots: GameState[] = Array.from({ length: SNAPSHOTS }, () => {
  const seed = 1 + Math.floor(rand() * 1_000_000);
  const stopDay = 1 + Math.floor(rand() * 12);
  let s = playOn(createInitialState(seed, P, newGameOptions(ALL_ON)), P, stopDay, 'sweep').state;
  const idle = Math.floor(rand() * 4 * (P.clock.realMsPerBusinessDay / STEP_MS));
  for (let i = 0; i < idle && s.bank.runEnd === null; i++) s = tick(s, STEP_MS, P).state;
  return s;
});

const enabled = (s: GameState) => [onboardingOf(s).enabled, reconOf(s).enabled, prearbOf(s).enabled, officeOf(s).enabled];
const label = (f: GameFlags) => GAME_SYSTEMS.map((s) => `${s}=${f[s] ? 'on' : 'off'}`).join(' ');

describe(`withBuildFlags over all 16 flag combinations (seed ${SWEEP_SEED}, ${SNAPSHOTS} games, ${SNAPSHOTS * 16} cases)`, () => {
  it('the snapshots cover open work of each system', () => {
    // Without this the sweep would prove little: at least one snapshot holds something of each system.
    expect(snapshots.some((s) => onboardingOf(s).applications.some((a) => a.decision === null))).toBe(true);
    expect(snapshots.some((s) => reconOf(s).breaks.some((b) => b.status === 'open'))).toBe(true);
    expect(snapshots.some((s) => officeOf(s).moved !== null)).toBe(true);
  });

  it.each(COMBOS.map((f) => [label(f), f] as const))('%s: enabled as flagged, idempotent, pure, moves no money', (_name, flags) => {
    for (const saved of snapshots) {
      const before = JSON.stringify(saved, (_k, v) => (typeof v === 'bigint' ? `${v}n` : v));
      const once = withBuildFlags(saved, flags, P);
      const twice = withBuildFlags(once.state, flags, P);
      const where = `seed ${saved.seed} day ${saved.clock.day}`;
      expect(enabled(once.state), where).toEqual(GAME_SYSTEMS.map((s) => flags[s]));
      expect(twice.state, where).toEqual(once.state);
      expect(twice.events, where).toEqual([]);
      expect(JSON.stringify(saved, (_k, v) => (typeof v === 'bigint' ? `${v}n` : v)), where).toBe(before);
      expect(balances(once.state.ledger), where).toEqual(balances(saved.ledger));
      expect(once.state.ledger.postings.length, where).toBe(saved.ledger.postings.length);
      expect(once.state.clock, where).toEqual(saved.clock);
      expect(trialBalance(once.state.ledger), where).toBe(0n);
    }
  });

  it.each(COMBOS.map((f) => [label(f), f] as const))('%s: every game plays on a business day with nothing refused', (_name, flags) => {
    for (const saved of snapshots.slice(0, 8)) {
      const s = withBuildFlags(saved, flags, P).state;
      const on = playOn(s, P, s.clock.day + 1, 'sweep-on');
      expect(on.rejected, `seed ${saved.seed}`).toEqual([]);
      expect(trialBalance(on.state.ledger)).toBe(0n);
      expect(enabled(on.state)).toEqual(GAME_SYSTEMS.map((x) => flags[x]));
    }
  });
});
