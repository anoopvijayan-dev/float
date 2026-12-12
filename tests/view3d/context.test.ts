// WebGL2 detection and context-loss handling (R9): a lost context is given 3 s to come back. Back in
// time, the scene is rebuilt; not back in time, the game gives up on 3D, once, and a restore after
// that changes nothing.
import { describe, expect, it } from 'vitest';
import { CONTEXT_RESTORE_GRACE_MS, hasWebGL2, watchContext, webgl2Context, type Timers } from '../../src/view3d/context.ts';

/** Timers driven by hand: `tick(ms)` moves the clock on and fires what is due. */
function fakeTimers() {
  let now = 0;
  let next = 1;
  const pending = new Map<number, { at: number; fn: () => void }>();
  const timers: Timers = {
    set(fn, ms) {
      const id = next++;
      pending.set(id, { at: now + ms, fn });
      return id;
    },
    clear(id) {
      pending.delete(id as number);
    },
  };
  return {
    timers,
    pending: () => pending.size,
    tick(ms: number) {
      now += ms;
      for (const [id, t] of [...pending]) {
        if (t.at <= now) {
          pending.delete(id);
          t.fn();
        }
      }
    },
  };
}

function setup() {
  const canvas = new EventTarget();
  const clock = fakeTimers();
  const calls: string[] = [];
  const watch = watchContext(canvas, {
    timers: clock.timers,
    onLost: () => calls.push('lost'),
    onRestored: () => calls.push('restored'),
    onGaveUp: () => calls.push('gaveUp'),
  });
  const lose = () => {
    const e = new Event('webglcontextlost', { cancelable: true });
    canvas.dispatchEvent(e);
    return e;
  };
  const restore = () => canvas.dispatchEvent(new Event('webglcontextrestored'));
  return { canvas, clock, calls, watch, lose, restore };
}

describe('context loss', () => {
  it('waits 3 s for a lost context', () => {
    expect(CONTEXT_RESTORE_GRACE_MS).toBe(3000);
  });

  it('asks the browser to restore a lost context, by cancelling the event', () => {
    const { lose, calls, watch } = setup();
    expect(lose().defaultPrevented).toBe(true);
    expect(calls).toEqual(['lost']);
    expect(watch.state).toBe('lost');
  });

  it('rebuilds when the context comes back just inside 3 s, and never gives up', () => {
    const { lose, restore, clock, calls, watch } = setup();
    lose();
    clock.tick(CONTEXT_RESTORE_GRACE_MS - 1);
    restore();
    expect(calls).toEqual(['lost', 'restored']);
    expect(watch.state).toBe('ok');
    expect(clock.pending()).toBe(0);
    clock.tick(10_000);
    expect(calls).toEqual(['lost', 'restored']);
  });

  it('gives up exactly at 3 s without a restore, once', () => {
    const { lose, clock, calls, watch } = setup();
    lose();
    clock.tick(CONTEXT_RESTORE_GRACE_MS - 1);
    expect(calls).toEqual(['lost']);
    expect(watch.state).toBe('lost');
    clock.tick(1);
    expect(calls).toEqual(['lost', 'gaveUp']);
    expect(watch.state).toBe('gaveUp');
    clock.tick(10_000);
    expect(calls).toEqual(['lost', 'gaveUp']);
  });

  it('ignores a restore, or another loss, after giving up', () => {
    const { lose, restore, clock, calls, watch } = setup();
    lose();
    clock.tick(CONTEXT_RESTORE_GRACE_MS);
    restore();
    lose();
    clock.tick(CONTEXT_RESTORE_GRACE_MS);
    expect(calls).toEqual(['lost', 'gaveUp']);
    expect(watch.state).toBe('gaveUp');
  });

  it('ignores a restore with no loss before it', () => {
    const { restore, calls, watch } = setup();
    restore();
    expect(calls).toEqual([]);
    expect(watch.state).toBe('ok');
  });

  it('does not extend the 3 s when the loss is reported again', () => {
    const { lose, clock, calls } = setup();
    lose();
    clock.tick(2000);
    lose();
    clock.tick(CONTEXT_RESTORE_GRACE_MS - 2000);
    expect(calls).toEqual(['lost', 'gaveUp']);
  });

  it('gives a second loss after a restore its own full 3 s', () => {
    const { lose, restore, clock, calls } = setup();
    lose();
    clock.tick(2500);
    restore();
    lose();
    clock.tick(CONTEXT_RESTORE_GRACE_MS - 1);
    expect(calls).toEqual(['lost', 'restored', 'lost']);
    clock.tick(1);
    expect(calls).toEqual(['lost', 'restored', 'lost', 'gaveUp']);
  });

  it('stops listening and cancels its timer when disposed', () => {
    const { lose, restore, clock, calls, watch } = setup();
    lose();
    watch.dispose();
    expect(clock.pending()).toBe(0);
    clock.tick(CONTEXT_RESTORE_GRACE_MS);
    restore();
    expect(lose().defaultPrevented).toBe(false);
    expect(calls).toEqual(['lost']);
  });

  it('takes a custom grace period, counted to the millisecond', () => {
    const canvas = new EventTarget();
    const clock = fakeTimers();
    const calls: string[] = [];
    watchContext(canvas, { timers: clock.timers, graceMs: 500, onLost: () => calls.push('lost'), onRestored: () => calls.push('restored'), onGaveUp: () => calls.push('gaveUp') });
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    clock.tick(499);
    expect(calls).toEqual(['lost']);
    clock.tick(1);
    expect(calls).toEqual(['lost', 'gaveUp']);
  });
});

describe('WebGL2 detection', () => {
  const canvasWith = (getContext: (type: string) => unknown) => ({ getContext }) as unknown as HTMLCanvasElement;

  it('returns the WebGL2 context the canvas gives', () => {
    const ctx = { kind: 'webgl2' };
    const asked: string[] = [];
    expect(webgl2Context(canvasWith((t) => (asked.push(t), ctx)))).toBe(ctx);
    expect(asked).toEqual(['webgl2']);
  });

  it('returns null where the browser has no WebGL2', () => {
    expect(webgl2Context(canvasWith(() => null))).toBeNull();
  });

  it('returns null where asking for WebGL2 throws', () => {
    expect(
      webgl2Context(
        canvasWith(() => {
          throw new Error('blocked');
        }),
      ),
    ).toBeNull();
  });

  it('returns null for a context that is already lost', () => {
    expect(webgl2Context(canvasWith(() => ({ isContextLost: () => true })))).toBeNull();
  });
});

// Asked before the 3D world's code is downloaded, so a browser without WebGL2 never fetches it (R3, R9).
describe('WebGL2 probe', () => {
  function docWith(getContext: (type: string) => unknown) {
    const asked: string[] = [];
    const doc = {
      createElement: (tag: string) => {
        asked.push(tag);
        return { getContext: (t: string) => (asked.push(t), getContext(t)) };
      },
    } as unknown as Document;
    return { doc, asked };
  }

  it('is true where a throwaway canvas gives a WebGL2 context, and lets that context go at once', () => {
    let released = 0;
    const ctx = { getExtension: (name: string) => (name === 'WEBGL_lose_context' ? { loseContext: () => released++ } : null) };
    const { doc, asked } = docWith(() => ctx);
    expect(hasWebGL2(doc)).toBe(true);
    expect(asked).toEqual(['canvas', 'webgl2']);
    expect(released).toBe(1);
  });

  it('is true where the context cannot be let go early', () => {
    expect(hasWebGL2(docWith(() => ({ getExtension: () => null })).doc)).toBe(true);
  });

  it('is false where the browser has no WebGL2, or asking throws', () => {
    expect(hasWebGL2(docWith(() => null).doc)).toBe(false);
    expect(
      hasWebGL2(
        docWith(() => {
          throw new Error('blocked');
        }).doc,
      ),
    ).toBe(false);
  });
});

// Seeded sweep: random sequences of losses, restores and clock ticks, checked against a simple
// independent model of the rule (give up exactly 3 s after the first unanswered loss, once; a
// restore while waiting rebuilds; after giving up nothing happens).
describe('context loss, seeded sweep against a reference model', () => {
  const SEED = 0x7131;
  const RUNS = 2000;
  function mulberry32(seed: number) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  it(`matches the model on ${RUNS} sequences (seed ${SEED})`, () => {
    const rand = mulberry32(SEED);
    const ticks = [0, 1, CONTEXT_RESTORE_GRACE_MS - 1, CONTEXT_RESTORE_GRACE_MS, CONTEXT_RESTORE_GRACE_MS + 1, 1000, 2999, 5000];
    for (let run = 0; run < RUNS; run++) {
      const { lose, restore, clock, calls, watch } = setup();
      const expected: string[] = [];
      let model: 'ok' | 'lost' | 'gaveUp' = 'ok';
      let now = 0;
      let deadline = 0;
      const steps = 1 + Math.floor(rand() * 12);
      const trace: string[] = [];
      for (let s = 0; s < steps; s++) {
        const r = rand();
        if (r < 0.35) {
          trace.push('lose');
          const e = lose();
          if (model === 'gaveUp') expect(e.defaultPrevented).toBe(false);
          else expect(e.defaultPrevented).toBe(true);
          if (model === 'ok') {
            model = 'lost';
            deadline = now + CONTEXT_RESTORE_GRACE_MS;
            expected.push('lost');
          }
        } else if (r < 0.6) {
          trace.push('restore');
          restore();
          if (model === 'lost') {
            model = 'ok';
            expected.push('restored');
          }
        } else {
          const ms = ticks[Math.floor(rand() * ticks.length)];
          trace.push(`tick ${ms}`);
          clock.tick(ms);
          now += ms;
          if (model === 'lost' && now >= deadline) {
            model = 'gaveUp';
            expected.push('gaveUp');
          }
        }
        expect(calls, `seed ${SEED} run ${run}: ${trace.join(', ')}`).toEqual(expected);
        expect(watch.state, `seed ${SEED} run ${run}: ${trace.join(', ')}`).toBe(model);
      }
      expect(calls.filter((c) => c === 'gaveUp').length).toBeLessThanOrEqual(1);
      expect(clock.pending()).toBe(model === 'lost' ? 1 : 0);
    }
  });
});
