// Validating game state read from outside the game (R67): a stored save, which the player can edit,
// and a pasted save code, which someone else may have crafted. The text is parsed as JSON only (never
// run), any prototype key is refused while parsing, and the result must match the game state's
// schema in full. Nothing here throws: a failure is a value, and the caller leaves the current
// game as it is.

import type { Params } from '../params/params.ts';
import { tick } from '../sim/core.ts';
import type { GameState } from '../sim/state.ts';
import { PROTOTYPE_KEYS } from './schema/kit.ts';
import { gameStateSchema } from './schema/state.ts';

export type Validation = { readonly ok: true; readonly state: GameState } | { readonly ok: false; readonly problem: string };

/** Checks a parsed value against the game state's schema. */
export function validateState(value: unknown): Validation {
  const problem = gameStateSchema.check(value, 'state');
  return problem === null ? { ok: true, state: value as GameState } : { ok: false, problem };
}

export type ParsedBody = { readonly ok: true; readonly value: unknown } | { readonly ok: false; readonly problem: string };

/** Parses JSON text, refusing it as soon as a prototype key appears anywhere in it. */
export function parseBody(text: string): ParsedBody {
  try {
    const value: unknown = JSON.parse(text, (key, v: unknown) => {
      if (PROTOTYPE_KEYS.has(key)) throw new SyntaxError(`prototype key ${key}`);
      return v;
    });
    return { ok: true, value };
  } catch (error) {
    return { ok: false, problem: error instanceof Error ? error.message : 'not JSON' };
  }
}

/** Business days of play a pasted game is run through, on a copy, before it is accepted. */
export const TRIAL_DAYS = 3;

/**
 * Plays a copy of `state` on for TRIAL_DAYS business days, with no player and no tutorial, and says
 * what went wrong if the game refuses to go on (null when it plays). The schema checks each value on
 * its own; it cannot see that a payment names a merchant the save does not hold, or that one payment
 * is listed twice, and the core refuses such a state by throwing as soon as it meets it. Without this
 * a crafted save code that passed the schema would replace the game, be saved, and then stop play on
 * every visit. Every state the game makes plays on; the copy is thrown away. A game whose run has
 * ended plays no further, and is accepted as it is.
 */
export function trialRun(state: GameState, params: Params, days = TRIAL_DAYS): string | null {
  let current: GameState = { ...state, tutorial: { ...state.tutorial, active: false, prompt: null } };
  const step = Math.floor(params.clock.realMsPerBusinessDay / 2);
  try {
    for (let i = 0; i < days * 2; i++) current = tick(current, step, params).state;
    return null;
  } catch (error) {
    return error instanceof Error ? `${error.name}: ${error.message}` : 'the game could not go on';
  }
}
