// A seeded sweep of the pause rules (R16) and the world they leave live (R85), against a simple
// model written here: game time runs while nothing is held; the world (the 3D view and its input)
// runs while nothing but a tutorial prompt is held. Over random starts and random hold and release
// sequences, including repeats and releases of reasons not held, each listener is told exactly when
// its value flips, with the new value, and the controller already reads that value when it is told.
import { describe, expect, it } from 'vitest';
import { PAUSE_REASONS, PauseController, type PauseReason } from '../../src/app/pause.ts';

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const runningOf = (held: ReadonlySet<PauseReason>) => held.size === 0;
const liveOf = (held: ReadonlySet<PauseReason>) => [...held].every((r) => r === 'tutorial');

describe('pause and world sweep (R16, R85)', () => {
  it('matches the model over 2000 random runs of 60 steps (seed 1685)', () => {
    const r = rng(1685);
    // Weighted towards the tutorial, so it is often held alone and beside other reasons.
    const pick = (): PauseReason => (r() < 0.35 ? 'tutorial' : PAUSE_REASONS[Math.floor(r() * PAUSE_REASONS.length)]);
    const failures: string[] = [];
    let tutorialAloneSteps = 0;
    for (let run = 0; run < 2000 && failures.length < 5; run++) {
      const initial = Array.from({ length: Math.floor(r() * 3) }, pick);
      const held = new Set<PauseReason>(initial);
      const told: { kind: 'time' | 'world'; value: boolean; running: boolean; live: boolean }[] = [];
      const pause: PauseController = new PauseController((running) => told.push({ kind: 'time', value: running, running: pause.running, live: pause.worldLive }), initial);
      pause.watchWorld((live) => told.push({ kind: 'world', value: live, running: pause.running, live: pause.worldLive }));
      if (pause.running !== runningOf(held) || pause.worldLive !== liveOf(held)) failures.push(`run ${run}: start ${initial.join(',')}`);
      for (let step = 0; step < 60; step++) {
        const reason = pick();
        const op = r() < 0.5 ? 'hold' : 'release';
        const wasRunning = runningOf(held);
        const wasLive = liveOf(held);
        if (op === 'hold') held.add(reason);
        else held.delete(reason);
        told.length = 0;
        pause[op](reason);
        const where = `run ${run} step ${step} ${op} ${reason} -> {${[...held].join(',')}}`;
        const expected: { kind: 'time' | 'world'; value: boolean }[] = [];
        if (runningOf(held) !== wasRunning) expected.push({ kind: 'time', value: runningOf(held) });
        if (liveOf(held) !== wasLive) expected.push({ kind: 'world', value: liveOf(held) });
        const got = told.map((t) => ({ kind: t.kind, value: t.value }));
        if (JSON.stringify(got) !== JSON.stringify(expected)) failures.push(`${where}: told ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`);
        for (const t of told) if (t.running !== runningOf(held) || t.live !== liveOf(held)) failures.push(`${where}: read a stale state inside a listener`);
        if (pause.running !== runningOf(held)) failures.push(`${where}: running ${pause.running}`);
        if (pause.worldLive !== liveOf(held)) failures.push(`${where}: worldLive ${pause.worldLive}`);
        if (held.size === 1 && held.has('tutorial')) tutorialAloneSteps++;
      }
    }
    expect(failures).toEqual([]);
    // The sweep reached the state R85 is about: time held by a waiting prompt alone, world live.
    expect(tutorialAloneSteps).toBeGreaterThan(1000);
  });
});
