import { describe, expect, it } from 'vitest';
import { createCommandFactory, createStore } from '../../src/app/dispatch.ts';
import { PARAMS } from '../../src/params/params.ts';
import type { SimEvent } from '../../src/sim/core.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

describe('dispatch (R21)', () => {
  it('a control that sends its one command twice changes the game once', () => {
    const store = createStore(createInitialState(1, PARAMS), PARAMS);
    const seen: [GameState, readonly SimEvent[]][] = [];
    store.subscribe((state, events) => seen.push([state, events]));
    const make = createCommandFactory('s1');
    const command = make('setCompanyName', { name: 'Tillbox' });
    store.dispatch(command);
    const afterOne = store.state;
    expect(store.dispatch(command)).toEqual([{ type: 'commandIgnored', id: 's1-1', reason: 'already applied' }]);
    expect(store.state).toBe(afterOne);
    expect(store.state.appliedCommandIds).toEqual(['s1-1']);
    expect(seen).toHaveLength(2);
    expect(seen[1][0]).toBe(afterOne);
  });

  it('moves time and tells listeners only when something happened', () => {
    const store = createStore(createInitialState(1, PARAMS), PARAMS);
    let calls = 0;
    const unsubscribe = store.subscribe(() => calls++);
    store.advance(0);
    expect(calls).toBe(0);
    store.advance(250);
    expect(calls).toBe(1);
    expect(store.state.clock.msIntoDay).toBe(250);
    // Payments arrive during the day too (tests/sim/payments.test.ts); here only the day change matters.
    expect(store.advance(119_750).filter((e) => e.type === 'dayEnded' || e.type === 'dayStarted')).toEqual([
      { type: 'dayEnded', day: 1 },
      { type: 'dayStarted', day: 2 },
    ]);
    unsubscribe();
    store.advance(50);
    expect(calls).toBe(2);
  });

  it('makes a new id for each command', () => {
    const make = createCommandFactory('ab12');
    expect(make('setCompanyName', { name: 'A' })).toEqual({ id: 'ab12-1', type: 'setCompanyName', payload: { name: 'A' } });
    expect(make('setCompanyName', { name: 'A' }).id).toBe('ab12-2');
    expect(createCommandFactory('ab12')('setCompanyName', { name: 'A' }).id).toBe('ab12-1');
    expect(() => createCommandFactory('')).toThrow(RangeError);
    expect(() => createCommandFactory('AB')).toThrow(RangeError);
    expect(() => createCommandFactory('a'.repeat(17))).toThrow(RangeError);
    expect(() => createCommandFactory('a'.repeat(16))).not.toThrow();
  });
});
