// Autosave (R65). While a game is being played, it is saved when a business day ends, when the page
// becomes hidden (phones kill background tabs without an unload event, so hiding is the last sure
// moment), and once 60 s of play have passed since the last save. Play is game time, which stops
// with the pause rules (R16), so a paused game is not saved again and again for nothing. Game time
// is read from the clock, so the same play saves at the same moments however the frames fall.

import type { Params } from '../params/params.ts';
import type { GameState } from '../sim/state.ts';
import type { Store } from './dispatch.ts';

/** Play between saves when nothing else saves sooner, in real milliseconds of game time. */
export const AUTOSAVE_EVERY_MS = 60_000;

/** Game time played in `state` since the start of the game, in real milliseconds. */
export function playedMs(state: GameState, params: Params): number {
  return (state.clock.day - 1) * params.clock.realMsPerBusinessDay + state.clock.msIntoDay;
}

/** Why a save is made; 'start' is the save made as play starts, which takes the save over for this tab (R72). */
export type SaveReason = 'start' | 'day end' | 'hidden' | 'interval';

export interface Autosave {
  /** Starts saving the store's game (when play starts or a game is continued). Does not save at once. */
  start(): void;
  /**
   * Saves now, if a game is being played; the page calls this when it becomes hidden. Returns whether
   * the game as it is now is saved (true without writing when nothing changed since the last save).
   */
  saveNow(reason: SaveReason): boolean;
  readonly active: boolean;
}

export function createAutosave(store: Store, params: Params, save: (state: GameState, reason: SaveReason) => boolean): Autosave {
  let active = false;
  // Game time at the last save, or at the start.
  let lastAt = 0;
  // The state last saved. Leaving a page fires both visibilitychange and pagehide: the second finds
  // nothing changed and writes nothing, so the backup stays the save before, not a copy of it.
  let lastSaved: GameState | null = null;
  const saveNow = (reason: SaveReason): boolean => {
    if (!active) return false;
    const state = store.state;
    // A save that fails waits for the next one too, so a full storage is not hit every frame.
    lastAt = playedMs(state, params);
    if (state === lastSaved) return true;
    const saved = save(state, reason);
    if (saved) lastSaved = state;
    return saved;
  };
  store.subscribe((state, events) => {
    if (!active) return;
    if (events.some((e) => e.type === 'dayEnded')) {
      saveNow('day end');
      return;
    }
    const now = playedMs(state, params);
    // A rewind or a new game puts the clock back: count the 60 s from there.
    if (now < lastAt) lastAt = now;
    else if (now - lastAt >= AUTOSAVE_EVERY_MS) saveNow('interval');
  });
  return {
    start() {
      active = true;
      lastSaved = null;
      lastAt = playedMs(store.state, params);
    },
    saveNow,
    get active() {
      return active;
    },
  };
}
