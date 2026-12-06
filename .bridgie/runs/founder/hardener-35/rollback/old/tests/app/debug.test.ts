import { describe, expect, it } from 'vitest';
import { DEBUG_GLOBAL, debugSeed, installDebug } from '../../src/app/debug.ts';
import { createStore } from '../../src/app/dispatch.ts';
import { PARAMS } from '../../src/params/params.ts';
import { createInitialState } from '../../src/sim/state.ts';

describe('dev-only seed override', () => {
  it('reads a whole 32-bit seed from ?seed=', () => {
    expect(debugSeed('?seed=0')).toBe(0);
    expect(debugSeed('?seed=42')).toBe(42);
    expect(debugSeed('?a=1&seed=4294967295')).toBe(4294967295);
  });

  it('ignores a missing, empty or bad seed', () => {
    for (const search of ['', '?', '?seed=', '?seed=-1', '?seed=4294967296', '?seed=1.5', '?seed=0x10', '?seed=12a', '?seed= 7'])
      expect(debugSeed(search), search).toBeNull();
  });
});

describe('dev-only debug hooks', () => {
  const setup = () => {
    const store = createStore(createInitialState(7, PARAMS), PARAMS);
    const target: Record<string, unknown> = {};
    installDebug(target, store, PARAMS);
    return { store, hooks: target[DEBUG_GLOBAL] as ReturnType<typeof installDebug> };
  };

  it('are installed under one global name', () => {
    expect(DEBUG_GLOBAL).toBe('__floatDebug');
    const { hooks } = setup();
    expect(Object.keys(hooks).sort()).toEqual(['skip', 'skipDays', 'state']);
  });

  it('show the state', () => {
    const { store, hooks } = setup();
    expect(hooks.state()).toBe(store.state);
    expect(hooks.state().seed).toBe(7);
  });

  it('skip game time, in steps the core accepts', () => {
    const { store, hooks } = setup();
    hooks.skip(250);
    expect(store.state.clock).toEqual({ day: 1, msIntoDay: 250 });
    hooks.skipDays(40);
    expect(store.state.clock).toEqual({ day: 41, msIntoDay: 250 });
    expect(() => hooks.skip(-1)).toThrow(RangeError);
    expect(() => hooks.skipDays(1.5)).toThrow(RangeError);
  });
});
