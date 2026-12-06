// Autosave (R65): while a game is played, it saves when a business day ends, when the page is
// hidden, and once 60 s of play have passed since the last save; never before play starts.
import { describe, expect, it } from 'vitest';
import { AUTOSAVE_EVERY_MS, createAutosave, playedMs, type SaveReason } from '../../src/app/autosave.ts';
import { createStore } from '../../src/app/dispatch.ts';
import { PARAMS } from '../../src/params/params.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const DAY = PARAMS.clock.realMsPerBusinessDay;

function setup(result = true) {
  const store = createStore(createInitialState(5, PARAMS), PARAMS);
  const saves: { reason: SaveReason; day: number; ms: number }[] = [];
  const autosave = createAutosave(store, PARAMS, (state: GameState, reason) => {
    saves.push({ reason, day: state.clock.day, ms: state.clock.msIntoDay });
    return result;
  });
  return { store, saves, autosave };
}

describe('playedMs', () => {
  it('counts whole business days and the part of today', () => {
    const s = createInitialState(1, PARAMS);
    expect(playedMs(s, PARAMS)).toBe(0);
    expect(playedMs({ ...s, clock: { day: 3, msIntoDay: 7 } }, PARAMS)).toBe(2 * DAY + 7);
  });
});

describe('createAutosave', () => {
  it('the interval is 60 s and parameters keep a day longer than it', () => {
    expect(AUTOSAVE_EVERY_MS).toBe(60_000);
    expect(DAY).toBeGreaterThan(AUTOSAVE_EVERY_MS);
  });

  it('saves nothing before play starts', () => {
    const { store, saves, autosave } = setup();
    store.advance(DAY + 1);
    expect(autosave.saveNow('hidden')).toBe(false);
    expect(saves).toEqual([]);
    expect(autosave.active).toBe(false);
  });

  it('saves once 60 s of play have passed since the last save, not a millisecond before', () => {
    const { store, saves, autosave } = setup();
    autosave.start();
    expect(autosave.active).toBe(true);
    expect(saves).toEqual([]);
    store.advance(AUTOSAVE_EVERY_MS - 1);
    expect(saves).toEqual([]);
    store.advance(1);
    expect(saves).toEqual([{ reason: 'interval', day: 1, ms: 60_000 }]);
    // The next 60 s count from that save.
    store.advance(AUTOSAVE_EVERY_MS - 2);
    expect(saves).toHaveLength(1);
  });

  it('saves when a business day ends, and counts the next 60 s from there', () => {
    const { store, saves, autosave } = setup();
    store.advance(DAY - 30_000);
    autosave.start();
    store.advance(29_999);
    expect(saves).toEqual([]);
    store.advance(1);
    expect(saves).toEqual([{ reason: 'day end', day: 2, ms: 0 }]);
    store.advance(AUTOSAVE_EVERY_MS - 1);
    expect(saves).toHaveLength(1);
    store.advance(1);
    expect(saves[1]).toEqual({ reason: 'interval', day: 2, ms: 60_000 });
  });

  it('a day end in the same step as 60 s of play saves once, as the day end', () => {
    const { store, saves, autosave } = setup();
    autosave.start();
    store.advance(DAY);
    expect(saves).toEqual([{ reason: 'day end', day: 2, ms: 0 }]);
  });

  it('saves when the page is hidden, and counts the next 60 s from there', () => {
    const { store, saves, autosave } = setup();
    autosave.start();
    store.advance(50_000);
    expect(autosave.saveNow('hidden')).toBe(true);
    expect(saves).toEqual([{ reason: 'hidden', day: 1, ms: 50_000 }]);
    store.advance(AUTOSAVE_EVERY_MS - 1);
    expect(saves).toHaveLength(1);
    store.advance(1);
    expect(saves[1]).toEqual({ reason: 'interval', day: 1, ms: 110_000 });
  });

  it('a second save with nothing changed writes nothing; a failed one is tried again', () => {
    const { store, saves, autosave } = setup();
    autosave.start();
    store.advance(1000);
    expect(autosave.saveNow('hidden')).toBe(true);
    expect(autosave.saveNow('hidden')).toBe(true);
    expect(saves).toHaveLength(1);
    store.advance(1);
    expect(autosave.saveNow('hidden')).toBe(true);
    expect(saves).toHaveLength(2);

    const failing = setup(false);
    failing.autosave.start();
    expect(failing.autosave.saveNow('hidden')).toBe(false);
    expect(failing.autosave.saveNow('hidden')).toBe(false);
    expect(failing.saves).toHaveLength(2);
  });

  it('a game started again is saved even if it is the state last saved', () => {
    const { store, saves, autosave } = setup();
    autosave.start();
    autosave.saveNow('hidden');
    autosave.start();
    autosave.saveNow('hidden');
    expect(saves).toHaveLength(2);
    expect(store.state.clock.day).toBe(1);
  });

  it('a save that fails is reported, and the next try waits 60 s rather than every frame', () => {
    const { store, saves, autosave } = setup(false);
    autosave.start();
    expect(autosave.saveNow('hidden')).toBe(false);
    store.advance(AUTOSAVE_EVERY_MS - 1);
    expect(saves).toHaveLength(1);
    store.advance(1);
    expect(saves).toHaveLength(2);
  });

  it('a game put back to an earlier time counts 60 s from there', () => {
    const { store, saves, autosave } = setup();
    autosave.start();
    store.advance(90_000);
    expect(saves).toHaveLength(1);
    store.replace(createInitialState(6, PARAMS));
    store.advance(AUTOSAVE_EVERY_MS - 1);
    expect(saves).toHaveLength(1);
    store.advance(1);
    expect(saves[1]).toEqual({ reason: 'interval', day: 1, ms: 60_000 });
  });

  it('starting on a continued game counts from its time, not from zero', () => {
    const { store, saves, autosave } = setup();
    store.replace({ ...store.state, clock: { day: 4, msIntoDay: 10_000 } });
    autosave.start();
    store.advance(AUTOSAVE_EVERY_MS - 1);
    expect(saves).toEqual([]);
    store.advance(1);
    expect(saves).toEqual([{ reason: 'interval', day: 4, ms: 70_000 }]);
  });

  it('a command that moves no time saves nothing', () => {
    const { store, saves, autosave } = setup();
    autosave.start();
    store.dispatch({ id: 'c-1', type: 'setCompanyName', payload: { name: 'Acme' } });
    expect(saves).toEqual([]);
  });
});
