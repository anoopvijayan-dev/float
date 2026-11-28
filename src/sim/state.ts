// The game state: plain, serialisable data that the core owns. Later systems add their own fields.

import type { Params } from '../params/params.ts';
import { START_CLOCK, minuteOfDay, type ClockState } from './clock.ts';
import { EMPTY_LEDGER, post, type LedgerState } from './ledger.ts';
import { createRng, type RngState } from './rng.ts';

/** The shape version of GameState, for the save format's migrations. */
export const STATE_VERSION = 1;

export interface GameState {
  readonly stateVersion: number;
  readonly paramsVersion: number;
  readonly seed: number;
  readonly rng: RngState;
  readonly clock: ClockState;
  readonly ledger: LedgerState;
  /** Ids of every command already applied, oldest first (R21). */
  readonly appliedCommandIds: readonly string[];
  /** The optional company name the player typed; the only text a player types (R75). */
  readonly companyName: string;
}

/** A new game: day 1 at 09:00, the founder's starting cash paid in through the ledger. */
export function createInitialState(seed: number, params: Params): GameState {
  const rng = createRng(seed);
  const amount = params.money.startingCashPence;
  const { ledger } = post(EMPTY_LEDGER, {
    day: START_CLOCK.day,
    minute: minuteOfDay(START_CLOCK, params.clock),
    memo: 'Founder pays in starting capital',
    lines: [
      { account: 'cash', amount },
      { account: 'founderCapital', amount: -amount },
    ],
  });
  return {
    stateVersion: STATE_VERSION,
    paramsVersion: params.version,
    seed,
    rng,
    clock: START_CLOCK,
    ledger,
    appliedCommandIds: [],
    companyName: '',
  };
}
