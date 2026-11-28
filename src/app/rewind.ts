// Rewind (R40). The shell keeps the state as each business day opened, so a run that has ended can
// go back to the start of the previous business day and be played again from there. A day's start
// is the state the clock reaches exactly at the open (09:00, no time into the day); the loop steps
// in whole steps that divide a business day, so every open is reached exactly. Only the last few
// opens are kept, in memory: they are not part of the save.

import type { GameState } from '../sim/state.ts';

/** How many day starts are kept: enough for the previous business day of a run ending on any day. */
export const KEPT_DAY_STARTS = 3;

/** The business day a run that ended on `endedDay` rewinds to: the one before it, and never before day 1. */
export function rewindDay(endedDay: number): number {
  return Math.max(1, endedDay - 1);
}

export interface DayStarts {
  /** Keeps `state` if it is the first state seen at a day's open while the run goes on. */
  record(state: GameState): void;
  /** The state to rewind an ended run to, or null when the run goes on or that day's start is not kept. */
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
      return starts.get(rewindDay(end.day)) ?? null;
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
