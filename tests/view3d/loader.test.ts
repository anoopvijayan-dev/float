// The 3D world's code is loaded on its own, after the title screen (R3). One load is shared by every
// caller; a failed fetch (a phone dropping off the network for a moment) is tried once more; and if
// that fails too, the load gives null, so the game carries on at the 2D desk instead of stopping (R9).
import { describe, expect, it } from 'vitest';
import { LOAD_ATTEMPTS, LOAD_TIMEOUT_MS, PLAY_WAIT_MS, RETRY_DELAY_MS, createView3dLoader, loadView3d } from '../../src/view3d/loader.ts';

const MODULE = { tag: 'view3d' };

function importer(failures: number) {
  let calls = 0;
  return {
    calls: () => calls,
    load: () => {
      calls++;
      return calls <= failures ? Promise.reject(new Error(`chunk fetch failed ${calls}`)) : Promise.resolve(MODULE);
    },
  };
}

describe('the wait for the garage once play has started', () => {
  it('holds game time for at most 4 s, far short of a load that is given up on, before play goes on at the 2D desk', () => {
    expect(PLAY_WAIT_MS).toBe(4_000);
    expect(PLAY_WAIT_MS).toBeLessThan(LOAD_TIMEOUT_MS);
  });
});

describe('createView3dLoader', () => {
  it('tries twice in all', () => {
    expect(LOAD_ATTEMPTS).toBe(2);
  });

  it('loads once, however many ask, and every caller gets the same module', async () => {
    const imp = importer(0);
    const load = createView3dLoader(imp.load);
    const [a, b] = await Promise.all([load(), load()]);
    expect(await load()).toBe(MODULE);
    expect(a).toBe(MODULE);
    expect(b).toBe(MODULE);
    expect(imp.calls()).toBe(1);
  });

  it('does not load until asked', () => {
    const imp = importer(0);
    createView3dLoader(imp.load);
    expect(imp.calls()).toBe(0);
  });

  it('tries a failed load once more, and the second try gives the module', async () => {
    const imp = importer(1);
    const load = createView3dLoader(imp.load);
    expect(await load()).toBe(MODULE);
    expect(imp.calls()).toBe(2);
  });

  it('gives null after two failed tries, and tries no more', async () => {
    const imp = importer(2);
    const load = createView3dLoader(imp.load);
    expect(await load()).toBeNull();
    expect(await load()).toBeNull();
    expect(imp.calls()).toBe(2);
  });

  it('with three tries allowed, a third try is made after two failures', async () => {
    const imp = importer(2);
    const load = createView3dLoader(imp.load, 3);
    expect(await load()).toBe(MODULE);
    expect(imp.calls()).toBe(3);
  });

  it('with one try allowed, one failure gives null', async () => {
    const imp = importer(1);
    const load = createView3dLoader(imp.load, 1);
    expect(await load()).toBeNull();
    expect(imp.calls()).toBe(1);
  });
});

/** Timers that never really wait, and a record of every wait asked for. */
function instantTiming() {
  const waits: number[] = [];
  return { waits, timing: { wait: (ms: number) => (waits.push(ms), Promise.resolve()) } };
}

const STALL = () => new Promise<never>(() => {});

describe('createView3dLoader: stalls, backoff and its own timers', () => {
  it('gives a try 15 s and pauses 1 s before the next', () => {
    expect(LOAD_TIMEOUT_MS).toBe(15_000);
    expect(RETRY_DELAY_MS).toBe(1_000);
  });

  it('counts a fetch that never answers as failed, so a stall gives null instead of holding the game forever', async () => {
    const { waits, timing } = instantTiming();
    let calls = 0;
    const load = createView3dLoader(() => (calls++, STALL()), 2, { ...timing, timeoutMs: 15_000, retryDelayMs: 1_000 });
    expect(await load()).toBeNull();
    expect(calls).toBe(2);
    // First try's limit, the pause, the second try's limit.
    expect(waits).toEqual([15_000, 1_000, 15_000]);
  });

  it('a stalled first try, then a second that answers, gives the module', async () => {
    const { timing } = instantTiming();
    let calls = 0;
    const load = createView3dLoader(() => (calls++ === 0 ? STALL() : Promise.resolve(MODULE)), 2, timing);
    expect(await load()).toBe(MODULE);
    expect(calls).toBe(2);
  });

  it('with real timers, a stall gives null once the limit has passed', async () => {
    const started = Date.now();
    const load = createView3dLoader(STALL, 2, { timeoutMs: 40, retryDelayMs: 10 });
    expect(await load()).toBeNull();
    expect(Date.now() - started).toBeGreaterThanOrEqual(85);
  });

  it('pauses before a retry but not before the first try', async () => {
    const { waits, timing } = instantTiming();
    const imp = importer(1);
    const load = createView3dLoader(imp.load, 2, { ...timing, timeoutMs: 7, retryDelayMs: 3 });
    expect(await load()).toBe(MODULE);
    expect(waits).toEqual([7, 3, 7]);
  });

  // Seeded sweep: random outcomes per try (fails, stalls, answers), 1-4 tries allowed and 1-5 callers
  // at once, against an independent model: the first answer within the allowed tries wins, every
  // caller gets the same result, and no try is made after an answer or past the cap.
  it('matches a simple model over 2,000 seeded cases (seed 38)', async () => {
    let seed = 38;
    const rand = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32);
    for (let n = 0; n < 2_000; n++) {
      const attempts = 1 + Math.floor(rand() * 4);
      const callers = 1 + Math.floor(rand() * 5);
      const outcomes = Array.from({ length: 6 }, () => (['fail', 'stall', 'ok'] as const)[Math.floor(rand() * 3)]);
      let calls = 0;
      const { waits, timing } = instantTiming();
      const load = createView3dLoader(() => {
        const o = outcomes[calls++];
        return o === 'ok' ? Promise.resolve(MODULE) : o === 'stall' ? STALL() : Promise.reject(new Error('dropped'));
      }, attempts, timing);
      const results = await Promise.all(Array.from({ length: callers }, () => load()));
      const firstOk = outcomes.slice(0, attempts).indexOf('ok');
      const want = firstOk === -1 ? null : MODULE;
      const tries = firstOk === -1 ? attempts : firstOk + 1;
      const ctx = JSON.stringify({ n, attempts, callers, outcomes });
      for (const r of results) expect(r, ctx).toBe(want);
      expect(calls, ctx).toBe(tries);
      // One time limit per try and one pause before each retry.
      expect(waits.length, ctx).toBe(tries + (tries - 1));
      expect(await load(), ctx).toBe(want);
      expect(calls, ctx).toBe(tries);
    }
  });
});

describe('loadView3d', () => {
  it('loads the 3D view and the wall board from the real modules', async () => {
    const mod = await loadView3d();
    expect(mod).not.toBeNull();
    expect(typeof mod?.createView3d).toBe('function');
    expect(mod?.wallLines(null)).toEqual([]);
  });
});
