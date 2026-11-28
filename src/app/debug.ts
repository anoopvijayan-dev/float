// Debug hooks for development only (R78): a seed override from ?seed= and a time skip, under one
// global for the browser console. main.ts imports this module only inside an
// `import.meta.env.MODE === 'development'` branch, so a production build drops the branch and
// never emits this code; tests/build/no-debug.test.ts checks the built files. Never import it
// from anywhere else.

import type { Store } from './dispatch.ts';
import type { Params } from '../params/params.ts';
import type { GameState } from '../sim/state.ts';

export const DEBUG_GLOBAL = '__floatDebug';

/** A seed override from the page's query string, or null. Only whole numbers 0 to 2^32 − 1. */
export function debugSeed(search: string): number | null {
  const raw = new URLSearchParams(search).get('seed');
  if (raw === null || !/^\d{1,10}$/.test(raw)) return null;
  const seed = Number(raw);
  return seed <= 0xffff_ffff ? seed : null;
}

export interface DebugHooks {
  state(): GameState;
  /** Moves game time on by `ms` real milliseconds of play. */
  skip(ms: number): void;
  skipDays(days: number): void;
}

export function installDebug(target: Record<string, unknown>, store: Store, params: Params): DebugHooks {
  const day = params.clock.realMsPerBusinessDay;
  const skip = (ms: number) => {
    if (!Number.isSafeInteger(ms) || ms < 0) throw new RangeError('skip whole milliseconds, 0 or more');
    // The core takes at most a few days per advance, so a long skip goes a day at a time.
    for (let left = ms; left > 0; left -= Math.min(left, day)) store.advance(Math.min(left, day));
  };
  const hooks: DebugHooks = {
    state: () => store.state,
    skip,
    skipDays(days) {
      if (!Number.isSafeInteger(days) || days < 0) throw new RangeError('skip whole days, 0 or more');
      skip(days * day);
    },
  };
  target[DEBUG_GLOBAL] = hooks;
  console.info(`float debug hooks: window.${DEBUG_GLOBAL}`);
  return hooks;
}
