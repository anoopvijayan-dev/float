import { describe, expect, it } from 'vitest';
import { DEFAULT_MAX_FRAME_MS, DEFAULT_STEP_MS, FixedStepLoop, type FrameScheduler } from '../../src/app/loop.ts';

class FakeScheduler implements FrameScheduler {
  callback: ((now: number) => void) | null = null;
  next = 1;
  cancelled: number[] = [];
  request(callback: (now: number) => void): number {
    this.callback = callback;
    return this.next++;
  }
  cancel(handle: number): void {
    this.cancelled.push(handle);
    this.callback = null;
  }
  fire(now: number): void {
    const cb = this.callback;
    this.callback = null;
    cb?.(now);
  }
}

function setup(stepMs = 50, maxFrameMs = 1000) {
  const scheduler = new FakeScheduler();
  const steps: number[] = [];
  let frames = 0;
  const loop = new FixedStepLoop({ stepMs, maxFrameMs, onStep: (ms) => steps.push(ms), onFrame: () => frames++, scheduler });
  return { scheduler, steps, loop, frames: () => frames };
}

describe('fixed-step loop (R10, R16)', () => {
  it('uses 50 ms steps and counts at most 1 s per frame by default', () => {
    expect(DEFAULT_STEP_MS).toBe(50);
    expect(DEFAULT_MAX_FRAME_MS).toBe(1000);
  });

  it('runs a step only once a whole step of time has built up', () => {
    const { loop, steps } = setup();
    expect(loop.advance(49)).toBe(0);
    expect(loop.advance(1)).toBe(1);
    expect(steps).toEqual([50]);
    expect(loop.advance(149)).toBe(2);
    expect(loop.advance(1)).toBe(1);
    expect(steps).toEqual([50, 50, 50, 50]);
  });

  it('caps one frame at the maximum, so a wake from sleep does not jump the clock', () => {
    const { loop, steps } = setup();
    expect(loop.advance(5000)).toBe(20);
    expect(loop.advance(1000)).toBe(20);
    expect(loop.advance(1001)).toBe(20);
    expect(steps).toHaveLength(60);
  });

  it('never counts negative time', () => {
    const { loop } = setup();
    expect(loop.advance(-500)).toBe(0);
    expect(loop.advance(50)).toBe(1);
  });

  it('gives the same game time at any frame rate', () => {
    for (const frameMs of [10, 20, 25, 40, 100, 200, 500, 1000]) {
      const { loop, scheduler, steps } = setup();
      loop.start();
      for (let now = 0; now <= 10_000; now += frameMs) scheduler.fire(now);
      expect(steps.length * 50).toBe(10_000);
    }
  });

  it('counts no time for the first frame or while stopped', () => {
    const { loop, scheduler, steps, frames } = setup();
    expect(loop.running).toBe(false);
    loop.start();
    expect(loop.running).toBe(true);
    scheduler.fire(1000);
    expect(steps).toEqual([]);
    expect(frames()).toBe(1);
    scheduler.fire(1100);
    expect(steps).toHaveLength(2);
    loop.stop();
    expect(loop.running).toBe(false);
    expect(scheduler.cancelled).toEqual([3]);
    loop.start();
    scheduler.fire(60_000);
    expect(steps).toHaveLength(2);
    scheduler.fire(60_050);
    expect(steps).toHaveLength(3);
    loop.start(); // already running: no second callback chain
    expect(scheduler.next).toBe(7);
  });

  it('keeps the part-step built up before a stop', () => {
    const { loop, steps } = setup();
    loop.advance(30);
    loop.stop();
    loop.advance(20);
    expect(steps).toHaveLength(1);
  });

  it('does not schedule another frame once a step has stopped it', () => {
    const scheduler = new FakeScheduler();
    const loop: FixedStepLoop = new FixedStepLoop({ stepMs: 50, maxFrameMs: 1000, onStep: () => loop.stop(), scheduler });
    loop.start();
    scheduler.fire(0);
    scheduler.fire(100);
    expect(loop.running).toBe(false);
    expect(scheduler.callback).toBeNull();
  });

  it('refuses a bad step or cap', () => {
    const scheduler = new FakeScheduler();
    const onStep = () => {};
    expect(() => new FixedStepLoop({ stepMs: 0, maxFrameMs: 1000, onStep, scheduler })).toThrow(RangeError);
    expect(() => new FixedStepLoop({ stepMs: 2.5, maxFrameMs: 1000, onStep, scheduler })).toThrow(RangeError);
    expect(() => new FixedStepLoop({ stepMs: 50, maxFrameMs: 49, onStep, scheduler })).toThrow(RangeError);
    expect(() => new FixedStepLoop({ stepMs: 50, maxFrameMs: 50, onStep, scheduler })).not.toThrow();
  });

  // Hardener sweep (seed 20261128): one NaN elapsed time stopped game time for good.
  it('counts a NaN frame as no time and keeps running after it', () => {
    const { loop, steps } = setup();
    expect(loop.advance(Number.NaN)).toBe(0);
    expect(loop.advance(100)).toBe(2);
    expect(loop.advance(Number.POSITIVE_INFINITY)).toBe(20);
    expect(loop.advance(Number.NEGATIVE_INFINITY)).toBe(0);
    expect(steps).toHaveLength(22);
  });
});
