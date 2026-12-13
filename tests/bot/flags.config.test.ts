// The build's flags as the game takes them (R81; src/app/flags.ts): the matrix of builds that must
// stay playable, a new game's options in each, a saved game played on with each, and a core path
// no flag reaches.
import { describe, expect, it } from 'vitest';
import { CORE_PATH, GAME_SYSTEMS, flagConfig, flagMatrix, newGameOptions, withBuildFlags, type GameFlags } from '../../src/app/flags.ts';
import { FLAG_NAMES, NON_CORE_SYSTEMS, envNameFor, resolveFlags, DEFAULT_FLAGS } from '../../src/params/flags.ts';
import { PARAMS } from '../../src/params/params.ts';
import { onboardingOf } from '../../src/sim/onboarding.ts';
import { prearbOf } from '../../src/sim/prearb.ts';
import { reconOf } from '../../src/sim/recon.ts';
import { officeOf } from '../../src/sim/staff/milestone.ts';
import { createInitialState } from '../../src/sim/state.ts';

const P = PARAMS;
const ALL_ON: GameFlags = { onboarding: true, reconciliationBreaks: true, preArbitration: true, officeMove: true };
const ALL_OFF: GameFlags = { onboarding: false, reconciliationBreaks: false, preArbitration: false, officeMove: false };

describe('the flag matrix (R81)', () => {
  it('is every non-core system on, each one off alone, and all off, in that order', () => {
    expect(flagMatrix()).toEqual([
      { name: 'all on', off: [], flags: { onboarding: true, reconciliationBreaks: true, preArbitration: true, officeMove: true, sound: true } },
      { name: 'onboarding off', off: ['onboarding'], flags: { onboarding: false, reconciliationBreaks: true, preArbitration: true, officeMove: true, sound: true } },
      { name: 'reconciliationBreaks off', off: ['reconciliationBreaks'], flags: { onboarding: true, reconciliationBreaks: false, preArbitration: true, officeMove: true, sound: true } },
      { name: 'preArbitration off', off: ['preArbitration'], flags: { onboarding: true, reconciliationBreaks: true, preArbitration: false, officeMove: true, sound: true } },
      { name: 'officeMove off', off: ['officeMove'], flags: { onboarding: true, reconciliationBreaks: true, preArbitration: true, officeMove: false, sound: true } },
      { name: 'sound off', off: ['sound'], flags: { onboarding: true, reconciliationBreaks: true, preArbitration: true, officeMove: true, sound: false } },
      {
        name: 'all off',
        off: ['onboarding', 'reconciliationBreaks', 'preArbitration', 'officeMove', 'sound'],
        flags: { onboarding: false, reconciliationBreaks: false, preArbitration: false, officeMove: false, sound: false },
      },
    ]);
  });

  it('names two systems off in the flag file’s order, whatever order they are given in', () => {
    expect(flagConfig(['officeMove', 'onboarding'])).toEqual({
      name: 'onboarding, officeMove off',
      off: ['onboarding', 'officeMove'],
      flags: { onboarding: false, reconciliationBreaks: true, preArbitration: true, officeMove: false, sound: true },
    });
    // Four of five off is not all off.
    expect(flagConfig(NON_CORE_SYSTEMS.slice(0, 4)).name).toBe('onboarding, reconciliationBreaks, preArbitration, officeMove off');
  });

  it('agrees with the build: each configuration is what FLOAT_FLAG_* variables resolve to', () => {
    for (const c of flagMatrix()) {
      const env = Object.fromEntries(NON_CORE_SYSTEMS.map((s) => [envNameFor(s), c.flags[s] ? 'on' : 'off']));
      expect(resolveFlags(env)).toEqual({ launch: DEFAULT_FLAGS.launch, ...c.flags });
    }
  });
});

describe('the core path cannot be switched off (R81)', () => {
  it('has no flag: no flag name is a core system, and the simulation’s systems are the non-core ones bar sound', () => {
    expect([...CORE_PATH]).toEqual(['paymentReview', 'chargebacks', 'reserves', 'settlement', 'hiringWithRules', 'staffMistakes', 'sponsorBankReview']);
    for (const core of CORE_PATH) expect(FLAG_NAMES as readonly string[]).not.toContain(core);
    expect([...GAME_SYSTEMS]).toEqual(NON_CORE_SYSTEMS.filter((s) => s !== 'sound'));
  });

  it.each(CORE_PATH)('a build that tries to switch %s off is refused', (core) => {
    const env = envNameFor(core as never);
    expect(() => resolveFlags({ [env]: 'off' })).toThrow(`Unknown flag ${env}.`);
    expect(() => resolveFlags({ [env]: 'off' })).toThrow('The core path has no flag.');
  });

  it('a new game’s options carry the tutorial and the four non-core systems, and nothing for the core', () => {
    for (const c of flagMatrix()) expect(Object.keys(newGameOptions(c.flags)).sort()).toEqual(['tutorial', ...GAME_SYSTEMS].sort());
  });
});

describe('newGameOptions', () => {
  it('starts the tutorial and passes each system’s flag through', () => {
    expect(newGameOptions(ALL_ON)).toEqual({ tutorial: true, onboarding: true, reconciliationBreaks: true, preArbitration: true, officeMove: true });
    expect(newGameOptions(ALL_OFF)).toEqual({ tutorial: true, onboarding: false, reconciliationBreaks: false, preArbitration: false, officeMove: false });
    for (const s of GAME_SYSTEMS) {
      const options = newGameOptions({ ...ALL_ON, [s]: false });
      for (const t of GAME_SYSTEMS) expect(options[t], `${s} off: ${t}`).toBe(t !== s);
    }
  });

  it('makes a new game with each system as its flag says', () => {
    for (const s of GAME_SYSTEMS) {
      const game = createInitialState(7, P, newGameOptions({ ...ALL_OFF, [s]: true }));
      expect(game.tutorial.prompt).not.toBeNull();
      expect([onboardingOf(game).enabled, reconOf(game).enabled, prearbOf(game).enabled, officeOf(game).enabled]).toEqual(GAME_SYSTEMS.map((t) => t === s));
    }
  });
});

describe('withBuildFlags', () => {
  it('switches each system of a saved game as the build says, and nothing else', () => {
    const saved = createInitialState(7, P, newGameOptions(ALL_ON));
    for (const s of GAME_SYSTEMS) {
      const played = withBuildFlags(saved, { ...ALL_ON, [s]: false }, P).state;
      expect([onboardingOf(played).enabled, reconOf(played).enabled, prearbOf(played).enabled, officeOf(played).enabled]).toEqual(GAME_SYSTEMS.map((t) => t !== s));
      expect(played.ledger).toBe(saved.ledger);
      expect(played.payments).toBe(saved.payments);
      expect(played.disputes).toBe(saved.disputes);
      expect(played.staff).toBe(saved.staff);
      expect(played.bank).toBe(saved.bank);
    }
    const off = withBuildFlags(saved, ALL_OFF, P).state;
    expect([onboardingOf(off).enabled, reconOf(off).enabled, prearbOf(off).enabled, officeOf(off).enabled]).toEqual([false, false, false, false]);
    // And back on.
    const on = withBuildFlags(off, ALL_ON, P).state;
    expect([onboardingOf(on).enabled, reconOf(on).enabled, prearbOf(on).enabled, officeOf(on).enabled]).toEqual([true, true, true, true]);
  });

  it('leaves a game whose flags already match untouched, with no events', () => {
    const saved = createInitialState(7, P, newGameOptions(ALL_OFF));
    expect(withBuildFlags(saved, ALL_OFF, P)).toEqual({ state: saved, events: [] });
    expect(withBuildFlags(saved, ALL_OFF, P).state).toBe(saved);
  });
});
