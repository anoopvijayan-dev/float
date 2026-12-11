// Rewind (R40). The shell keeps the state as each business day opened, so a run that has ended can
// go back to the start of the previous business day and be played again from there. A day's start
// is the state the clock reaches exactly at the open (09:00, no time into the day); the loop steps
// in whole steps that divide a business day, so every open is reached exactly. Only the last few
// opens are kept, in memory: they are not part of the save. The company name the player typed is
// theirs, not part of the day's play, so a rewind and a new game both keep it.

import type { Params } from '../params/params.ts';
import { applyCommand, type Command, type CommandPayloads, type CommandType } from '../sim/core.ts';
import { setOnboardingEnabled } from '../sim/onboarding.ts';
import { setPrearbEnabled } from '../sim/prearb.ts';
import { setOfficeEnabled } from '../sim/staff/milestone.ts';
import { setReconEnabled } from '../sim/recon.ts';
import { createInitialState, type GameState } from '../sim/state.ts';
import type { Store } from './dispatch.ts';

/** How many day starts are kept: enough for the previous business day of a run ending on any day. */
export const KEPT_DAY_STARTS = 3;

/** The business day a run that ended on `endedDay` rewinds to: the one before it, and never before day 1. */
export function rewindDay(endedDay: number): number {
  return Math.max(1, endedDay - 1);
}

export interface DayStarts {
  /** Keeps `state` if it is the first state seen at a day's open while the run goes on. */
  record(state: GameState): void;
  /**
   * The state to rewind an ended run to, with the ended run's company name, or null when the run
   * goes on or that day's start is not kept.
   */
  target(state: GameState): GameState | null;
  /** Forgets every day start after `state`'s day, after a rewind to it. */
  rewound(state: GameState): void;
  /** Starts again from a new game's first state. */
  reset(initial: GameState): void;
  /** The days whose starts are kept, oldest first. */
  readonly days: readonly number[];
}

export function createDayStarts(initial: GameState): DayStarts {
  const starts = new Map<number, GameState>();
  const record = (state: GameState) => {
    if (state.clock.msIntoDay !== 0 || state.bank.runEnd !== null || starts.has(state.clock.day)) return;
    starts.set(state.clock.day, state);
    const days = [...starts.keys()].sort((a, b) => a - b);
    for (const day of days.slice(0, Math.max(0, days.length - KEPT_DAY_STARTS))) starts.delete(day);
  };
  record(initial);
  return {
    record,
    target(state) {
      const end = state.bank.runEnd;
      if (end === null) return null;
      const kept = starts.get(rewindDay(end.day));
      if (kept === undefined) return null;
      // The name may have been typed at the open of day 1, after that start was kept.
      return kept.companyName === state.companyName ? kept : { ...kept, companyName: state.companyName };
    },
    rewound(state) {
      for (const day of [...starts.keys()]) if (day > state.clock.day) starts.delete(day);
      record(state);
    },
    reset(next) {
      starts.clear();
      record(next);
    },
    get days() {
      return [...starts.keys()].sort((a, b) => a - b);
    },
  };
}

export interface RunEndDeps {
  /** A seed for a new game; the shell takes it from the browser. */
  readonly newSeed: () => number;
  readonly command: <T extends CommandType>(type: T, payload: CommandPayloads[T]) => Command;
  /** Whether this build has onboarding on (R81); on unless said. A continued game takes it too. */
  readonly onboarding?: boolean;
  /** Whether this build has reconciliation breaks on (R34, R81); off unless said. A continued game takes it too. */
  readonly reconciliationBreaks?: boolean;
  /** Whether this build has pre-arbitration on (R29, R81); off unless said. A continued game takes it too. */
  readonly preArbitration?: boolean;
  /** Whether this build has the office move on (R56, R81); off unless said. A continued game takes it too. */
  readonly officeMove?: boolean;
}

export interface RunEndControls {
  /** Rewinds an ended run to the start of the previous business day, when that start is kept. */
  onRewind(): void;
  /** Starts a new game with the same company name. */
  onNewGame(): void;
  /** Plays on from `state` (a continued saved game), forgetting the day starts of the game before. */
  restart(state: GameState): void;
  /** The day a rewind goes back to, or null while the run goes on or when it cannot rewind. */
  rewindDay(): number | null;
}

/**
 * The way on from the end of a run (R40), wired to the store: keeps each day's start as the store
 * reaches it, and puts the rewound or new game in the store. Make it before other listeners that
 * draw the end of the run, so they see the day start of the state they draw.
 */
export function createRunEnd(store: Store, params: Params, deps: RunEndDeps): RunEndControls {
  const starts = createDayStarts(store.state);
  store.subscribe((state) => starts.record(state));
  return {
    onRewind() {
      const target = starts.target(store.state);
      if (target === null) return;
      starts.rewound(target);
      store.replace(target);
    },
    onNewGame() {
      const name = store.state.companyName;
      let next = createInitialState(deps.newSeed(), params, { tutorial: true, onboarding: deps.onboarding !== false, reconciliationBreaks: deps.reconciliationBreaks === true, preArbitration: deps.preArbitration === true, officeMove: deps.officeMove === true });
      // The name was accepted once, so it is accepted again.
      if (name !== '') next = applyCommand(next, deps.command('setCompanyName', { name }), params).state;
      starts.reset(next);
      store.replace(next);
    },
    restart(given) {
      // A saved game plays on with this build's onboarding flag: switched off, its applications are pre-approved.
      // And with its reconciliation flag: switched off, its open breaks are resolved so no payout stays held.
      const onboarded = setOnboardingEnabled(given, deps.onboarding !== false, params).state;
      const reconciled = setReconEnabled(onboarded, deps.reconciliationBreaks === true, params).state;
      // And with its pre-arbitration flag: switched off, its open cases are withdrawn and the first wins stand.
      const contested = setPrearbEnabled(reconciled, deps.preArbitration === true, params).state;
      // And with its office flag: switched off, a game in the office plays on in the garage (R81).
      const next = setOfficeEnabled(contested, deps.officeMove === true, params).state;
      starts.reset(next);
      store.replace(next);
    },
    rewindDay() {
      const end = store.state.bank.runEnd;
      return end !== null && starts.target(store.state) !== null ? rewindDay(end.day) : null;
    },
  };
}
