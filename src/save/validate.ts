// Validating game state read from outside the game (R67): a stored save, which the player can edit,
// and a pasted save code, which someone else may have crafted. The text is parsed as JSON only (never
// run), any prototype key is refused while parsing, and the result must match the game state's
// schema in full. Nothing here throws: a failure is a value, and the caller leaves the current
// game as it is.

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
