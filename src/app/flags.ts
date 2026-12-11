// The build's flags as the game takes them (R81). The flag file (src/params/flags.ts) names one flag
// per non-core system; this is the one place the shell turns them into a new game's options and
// plays a saved game on with them, so a new game, a rewind's new game, a continued save and a loaded
// save code all take the same flags the same way. Sound is played by the shell only: the simulation
// never reads it, so a game is the same with sound on or off.
//
// The core path has no flag: nothing here, in the flag file or in the build can switch it off.

import { NON_CORE_SYSTEMS, type NonCoreSystem } from '../params/flags.ts';
import type { Params } from '../params/params.ts';
import type { SimEvent } from '../sim/core.ts';
import { setOnboardingEnabled } from '../sim/onboarding.ts';
import { setPrearbEnabled } from '../sim/prearb.ts';
import { setReconEnabled } from '../sim/recon.ts';
import { setOfficeEnabled } from '../sim/staff/milestone.ts';
import type { GameState, NewGameOptions } from '../sim/state.ts';

/** The core path (R81): always on, in every build. */
export const CORE_PATH = ['paymentReview', 'chargebacks', 'reserves', 'settlement', 'hiringWithRules', 'staffMistakes', 'sponsorBankReview'] as const;

/** The non-core systems the simulation plays; sound is the shell's alone. */
export const GAME_SYSTEMS = ['onboarding', 'reconciliationBreaks', 'preArbitration', 'officeMove'] as const satisfies readonly NonCoreSystem[];

export type GameSystem = (typeof GAME_SYSTEMS)[number];

/** Whether each non-core system the simulation plays is on. */
export type GameFlags = { readonly [K in GameSystem]: boolean };

/** A new game's options in a build with these flags: the tutorial on, each system as its flag says. */
export function newGameOptions(flags: GameFlags): NewGameOptions {
  return { tutorial: true, onboarding: flags.onboarding, reconciliationBreaks: flags.reconciliationBreaks, preArbitration: flags.preArbitration, officeMove: flags.officeMove };
}

/**
 * A saved game, played on in a build with these flags. Each system switched off lets go of what it
 * holds: pending applications are pre-approved and an underwriter moves to the authorisation queue,
 * open breaks are resolved so no payout stays held, open pre-arbitration cases are withdrawn so the
 * first wins stand, and a game in the office plays on in the garage. Switched on, each picks up where
 * the save left it. Nothing in the core path changes.
 */
export function withBuildFlags(state: GameState, flags: GameFlags, params: Params): { state: GameState; events: SimEvent[] } {
  const onboarded = setOnboardingEnabled(state, flags.onboarding, params);
  const reconciled = setReconEnabled(onboarded.state, flags.reconciliationBreaks, params);
  const contested = setPrearbEnabled(reconciled.state, flags.preArbitration, params);
  const office = setOfficeEnabled(contested.state, flags.officeMove, params);
  return { state: office.state, events: [...onboarded.events, ...reconciled.events, ...contested.events, ...office.events] };
}

/** One build configuration of the non-core systems. */
export interface FlagConfig {
  /** `all on`, `<system> off` or `all off`. */
  readonly name: string;
  /** The systems switched off, in the flag file's order. */
  readonly off: readonly NonCoreSystem[];
  readonly flags: { readonly [K in NonCoreSystem]: boolean };
}

/** The configuration with `off` switched off and every other non-core system on. */
export function flagConfig(off: readonly NonCoreSystem[]): FlagConfig {
  const ordered = NON_CORE_SYSTEMS.filter((s) => off.includes(s));
  const name = ordered.length === 0 ? 'all on' : ordered.length === NON_CORE_SYSTEMS.length ? 'all off' : `${ordered.join(', ')} off`;
  const flags = Object.fromEntries(NON_CORE_SYSTEMS.map((s) => [s, !ordered.includes(s)])) as FlagConfig['flags'];
  return { name, off: ordered, flags };
}

/** The builds R81 must keep playable: every non-core system on, each one off alone, and all off. */
export function flagMatrix(): FlagConfig[] {
  return [flagConfig([]), ...NON_CORE_SYSTEMS.map((s) => flagConfig([s])), flagConfig(NON_CORE_SYSTEMS)];
}
