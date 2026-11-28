// The business-day clock (R15). A day runs from the open (09:00) to the settlement cutoff (17:00)
// in a fixed number of real milliseconds; reaching the cutoff ends the day and the next opens at
// 09:00. Time is held as whole milliseconds into the day, so it never drifts and it saves exactly.

import type { ClockParams } from '../params/params.ts';

export interface ClockState {
  /** Business day, from 1. */
  readonly day: number;
  /** Real milliseconds of play since this day opened, from 0 up to (not including) a full day. */
  readonly msIntoDay: number;
}

export type ClockEvent = { readonly type: 'dayEnded'; readonly day: number } | { readonly type: 'dayStarted'; readonly day: number };

export const START_CLOCK: ClockState = Object.freeze({ day: 1, msIntoDay: 0 });

/** The game minute after midnight: 540 (09:00) at the open, rising to just before 1020 (17:00). */
export function minuteOfDay(clock: ClockState, p: ClockParams): number {
  const span = p.cutoffMinute - p.openMinute;
  return p.openMinute + Math.floor((clock.msIntoDay * span) / p.realMsPerBusinessDay);
}

/** Real milliseconds left before this day's cutoff. */
export function msToCutoff(clock: ClockState, p: ClockParams): number {
  return p.realMsPerBusinessDay - clock.msIntoDay;
}

/**
 * The most business days one advance may cross. The loop sends at most a second per frame; a bigger
 * value is a bug or a crafted input, and an unbounded one would run (and emit events) for hours.
 */
export const MAX_DAYS_PER_ADVANCE = 30;

/** Moves the clock on by `ms` real milliseconds, ending and starting days on the way. */
export function advanceClock(clock: ClockState, ms: number, p: ClockParams): { clock: ClockState; events: ClockEvent[] } {
  if (!Number.isSafeInteger(ms) || ms < 0) throw new RangeError(`elapsed time must be whole milliseconds, 0 or more (got ${ms})`);
  if (ms > MAX_DAYS_PER_ADVANCE * p.realMsPerBusinessDay) {
    throw new RangeError(`elapsed time must be at most ${MAX_DAYS_PER_ADVANCE} business days (got ${ms} ms)`);
  }
  const events: ClockEvent[] = [];
  let { day, msIntoDay } = clock;
  let left = ms;
  while (left >= p.realMsPerBusinessDay - msIntoDay) {
    left -= p.realMsPerBusinessDay - msIntoDay;
    events.push({ type: 'dayEnded', day });
    day += 1;
    msIntoDay = 0;
    events.push({ type: 'dayStarted', day });
  }
  msIntoDay += left;
  if (events.length === 0 && ms === 0) return { clock, events };
  return { clock: { day, msIntoDay }, events };
}
