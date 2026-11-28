// The game's one parameter file (design: src/params/). Every balance and realism value lives here,
// so the simulation and the model notes page read the same numbers (P12). Bump PARAMS_VERSION
// whenever a value or the shape changes; saves record the version they were played under.

export const PARAMS_VERSION = 1;

export interface ClockParams {
  /** The business day opens at this minute after midnight (09:00). */
  readonly openMinute: number;
  /** The settlement cutoff, and the end of the business day, at this minute after midnight (17:00). */
  readonly cutoffMinute: number;
  /** Real milliseconds of play per business day (R15: 2 real minutes). */
  readonly realMsPerBusinessDay: number;
  /** One game day stands for this many real days in windows, deadlines, holds and monitoring (R15). */
  readonly compressionDaysPerGameDay: number;
}

export interface MoneyParams {
  /** Every amount is held in pence of this currency (R18). */
  readonly currency: 'GBP';
  /** The founder's own money paid into cash at the start of a game, in pence. */
  readonly startingCashPence: number;
}

export interface Params {
  readonly version: number;
  readonly clock: ClockParams;
  readonly money: MoneyParams;
}

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    for (const inner of Object.values(value)) deepFreeze(inner);
    Object.freeze(value);
  }
  return value;
}

export const PARAMS: Params = deepFreeze({
  version: PARAMS_VERSION,
  clock: {
    openMinute: 9 * 60,
    cutoffMinute: 17 * 60,
    realMsPerBusinessDay: 2 * 60 * 1000,
    compressionDaysPerGameDay: 10,
  },
  money: {
    currency: 'GBP',
    startingCashPence: 500_000,
  },
});
