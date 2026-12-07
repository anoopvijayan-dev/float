import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { advanceClock, MAX_DAYS_PER_ADVANCE, minuteOfDay, msToCutoff, START_CLOCK } from '../../src/sim/clock.ts';

const P = PARAMS.clock;

describe('business-day clock (R15)', () => {
  it('opens day 1 at 09:00', () => {
    expect(START_CLOCK).toEqual({ day: 1, msIntoDay: 0 });
    expect(minuteOfDay(START_CLOCK, P)).toBe(540);
    expect(msToCutoff(START_CLOCK, P)).toBe(120_000);
  });

  it('runs 8 game hours in 2 real minutes: one game minute per 250 ms', () => {
    expect(minuteOfDay({ day: 1, msIntoDay: 249 }, P)).toBe(540);
    expect(minuteOfDay({ day: 1, msIntoDay: 250 }, P)).toBe(541);
    expect(minuteOfDay({ day: 1, msIntoDay: 60_000 }, P)).toBe(780);
    expect(minuteOfDay({ day: 1, msIntoDay: 119_999 }, P)).toBe(1019);
    expect(msToCutoff({ day: 3, msIntoDay: 1000 }, P)).toBe(119_000);
  });

  it('stays in the day until the cutoff, then ends it and opens the next at 09:00', () => {
    expect(advanceClock(START_CLOCK, 119_999, P)).toEqual({ clock: { day: 1, msIntoDay: 119_999 }, events: [] });
    expect(advanceClock(START_CLOCK, 120_000, P)).toEqual({
      clock: { day: 2, msIntoDay: 0 },
      events: [
        { type: 'dayEnded', day: 1 },
        { type: 'dayStarted', day: 2 },
      ],
    });
    expect(advanceClock(START_CLOCK, 120_001, P).clock).toEqual({ day: 2, msIntoDay: 1 });
    expect(advanceClock({ day: 1, msIntoDay: 119_999 }, 1, P).clock).toEqual({ day: 2, msIntoDay: 0 });
    expect(advanceClock({ day: 1, msIntoDay: 119_998 }, 1, P)).toEqual({ clock: { day: 1, msIntoDay: 119_999 }, events: [] });
  });

  it('ends every day a long step crosses, in order', () => {
    const { clock, events } = advanceClock({ day: 4, msIntoDay: 100_000 }, 160_000, P);
    expect(clock).toEqual({ day: 6, msIntoDay: 20_000 });
    expect(events).toEqual([
      { type: 'dayEnded', day: 4 },
      { type: 'dayStarted', day: 5 },
      { type: 'dayEnded', day: 5 },
      { type: 'dayStarted', day: 6 },
    ]);
    expect(advanceClock(START_CLOCK, 240_000, P).clock).toEqual({ day: 3, msIntoDay: 0 });
  });

  it('gives the same time whether advanced in one step or many', () => {
    let clock = START_CLOCK;
    for (let i = 0; i < 997; i++) clock = advanceClock(clock, 331, P).clock;
    expect(clock).toEqual(advanceClock(START_CLOCK, 997 * 331, P).clock);
    expect(clock).toEqual({ day: 3, msIntoDay: 997 * 331 - 240_000 });
  });

  it('returns the same clock for no time, and refuses bad time', () => {
    const result = advanceClock(START_CLOCK, 0, P);
    expect(result.clock).toBe(START_CLOCK);
    expect(result.events).toEqual([]);
    expect(() => advanceClock(START_CLOCK, -1, P)).toThrow(RangeError);
    expect(() => advanceClock(START_CLOCK, 1.5, P)).toThrow(RangeError);
    expect(() => advanceClock(START_CLOCK, Number.NaN, P)).toThrow(RangeError);
  });

  // Hardener probe: one tick of 1,000,000 days took 306 ms and made 2,000,000 events; at the
  // safe-integer limit it would not finish. One advance is capped at 30 business days.
  it('refuses to cross more than 30 business days in one advance', () => {
    expect(MAX_DAYS_PER_ADVANCE).toBe(30);
    const max = 30 * 120_000;
    expect(advanceClock(START_CLOCK, max, P).clock).toEqual({ day: 31, msIntoDay: 0 });
    expect(advanceClock(START_CLOCK, max, P).events).toHaveLength(60);
    expect(() => advanceClock(START_CLOCK, max + 1, P)).toThrow('at most 30 business days');
    expect(() => advanceClock(START_CLOCK, Number.MAX_SAFE_INTEGER, P)).toThrow(RangeError);
  });
});

