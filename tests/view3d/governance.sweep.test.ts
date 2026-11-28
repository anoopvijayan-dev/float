// Hardener sweeps for T14 (R10, R11), seed 20261128. Each compares the code under test with a small
// independent model, over generated inputs: frame times at the boundaries (0, 28, 28.0001, 1000,
// 1001, NaN, Infinity, negatives), long runs, setting changes in the middle, and the same walk split
// into different frames.
import { describe, expect, it } from 'vitest';
import type { Quality } from '../../src/app/settings-store.ts';
import { FixedStepLoop } from '../../src/app/loop.ts';
import { BOB_HEIGHT, BOB_ROLL, CameraMotion, NO_OFFSET, SHAKE_MAX, STRIDE } from '../../src/view3d/motion.ts';
import { LEVELS, QualityGovernor } from '../../src/view3d/quality.ts';

const SEED = 20261128;
const CASES = 2000;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BOUNDARY = [0, -1, 27.9999, 28, 28.0001, 33.4, 16.7, 1000, 1000.0001, Number.NaN, Number.POSITIVE_INFINITY, 1];

/** Independent model of the governor, written from R10 and the module's stated rules. */
class ModelGovernor {
  setting: Quality;
  level: number;
  window: number[] = [];
  skip = 3;
  constructor(s: Quality) {
    this.setting = s;
    this.level = s === 'auto' ? 4 : s === 'low' ? 0 : s === 'medium' ? 2 : 4;
  }
  set(s: Quality): boolean {
    if (s === this.setting) return false;
    const before = this.level;
    this.setting = s;
    this.level = s === 'auto' ? 4 : s === 'low' ? 0 : s === 'medium' ? 2 : 4;
    this.window = [];
    this.skip = 3;
    return before !== this.level;
  }
  sample(ms: number): boolean {
    if (this.setting !== 'auto') return false;
    if (!(Number.isFinite(ms) && ms > 0 && ms <= 1000)) return false;
    if (this.skip > 0) {
      this.skip--;
      return false;
    }
    this.window = [...this.window, ms].slice(-30);
    if (this.window.length < 30 || this.level === 0) return false;
    const s = [...this.window].sort((a, b) => a - b);
    const med = (s[14] + s[15]) / 2;
    if (med <= 28) return false;
    this.level--;
    this.window = [];
    this.skip = 3;
    return true;
  }
}

describe(`quality governor seeded sweep (seed ${SEED}, ${CASES} sequences)`, () => {
  it('matches an independent model frame by frame, and only ever steps down under auto', () => {
    const rand = mulberry32(SEED);
    const settings: Quality[] = ['auto', 'low', 'medium', 'high'];
    let drops = 0;
    for (let c = 0; c < CASES; c++) {
      const start = settings[Math.floor(rand() * 4)];
      const g = new QualityGovernor(start);
      const m = new ModelGovernor(start);
      const base = 5 + rand() * 60;
      const n = Math.floor(rand() * 400);
      for (let i = 0; i < n; i++) {
        const r = rand();
        if (r < 0.01) {
          const s = settings[Math.floor(rand() * 4)];
          expect(g.setSetting(s)).toBe(m.set(s));
        } else {
          const ms = r < 0.15 ? BOUNDARY[Math.floor(rand() * BOUNDARY.length)] : base * (0.5 + rand());
          const before = g.level;
          const changed = g.sample(ms);
          expect(changed).toBe(m.sample(ms));
          if (changed) drops++;
          expect(g.level).toBeLessThanOrEqual(before);
        }
        expect(g.level).toBe(m.level);
        expect(g.quality).toBe(LEVELS[g.level]);
      }
    }
    // The sweep reached the stepping-down path, not only the holding one.
    expect(drops).toBeGreaterThan(100);
  });
});

describe(`head bob seeded sweep (seed ${SEED}, ${CASES} walks)`, () => {
  it('depends on distance walked, not on how it is split into frames, and stays within its bounds', () => {
    const rand = mulberry32(SEED + 1);
    for (let c = 0; c < CASES; c++) {
      const distance = rand() * 5;
      const a = new CameraMotion();
      a.update(16, distance, false);
      const b = new CameraMotion();
      const frames = 1 + Math.floor(rand() * 50);
      const cuts = Array.from({ length: frames - 1 }, () => rand() * distance).sort((x, y) => x - y);
      let prev = 0;
      for (const cut of [...cuts, distance]) {
        // Repeated cuts are zero-distance frames, i.e. a stop: the bob restarts from level.
        const d = cut - prev;
        if (d > 0) b.update(16 * rand(), d, false);
        prev = cut;
      }
      const s = Math.sin((distance / STRIDE) * Math.PI);
      if (distance > 0 && !cuts.some((x, i) => i > 0 && x === cuts[i - 1])) {
        expect(b.offset.y).toBeCloseTo(-BOB_HEIGHT * s * s, 9);
        expect(b.offset.roll).toBeCloseTo(BOB_ROLL * s, 9);
        expect(b.offset.y).toBeCloseTo(a.offset.y, 9);
      }
      expect(Math.abs(b.offset.y)).toBeLessThanOrEqual(BOB_HEIGHT + 1e-12);
      expect(Math.abs(b.offset.roll)).toBeLessThanOrEqual(BOB_ROLL + 1e-12);
    }
  });

  it('with reduced motion is exactly still whatever walking and shaking happen', () => {
    const rand = mulberry32(SEED + 2);
    for (let c = 0; c < CASES; c++) {
      const m = new CameraMotion();
      for (let i = 0; i < 20; i++) {
        if (rand() < 0.3) m.shake(rand() * 2, rand() < 0.5);
        m.update(rand() * 100, rand() < 0.5 ? rand() : 0, true);
        expect(m.offset).toEqual(NO_OFFSET);
        expect(m.moving).toBe(false);
      }
    }
  });

  it('with full motion keeps bob and shake inside their limits, and ends still once both stop', () => {
    const rand = mulberry32(SEED + 3);
    for (let c = 0; c < CASES; c++) {
      const m = new CameraMotion();
      for (let i = 0; i < 30; i++) {
        if (rand() < 0.2) m.shake(rand() * 3);
        m.update(rand() * 100, rand() < 0.5 ? rand() * 0.2 : 0, false);
        const o = m.offset;
        expect(Math.abs(o.yaw)).toBeLessThanOrEqual(SHAKE_MAX.yaw + 1e-12);
        expect(Math.abs(o.pitch)).toBeLessThanOrEqual(SHAKE_MAX.pitch + 1e-12);
        expect(Math.abs(o.roll)).toBeLessThanOrEqual(SHAKE_MAX.roll + BOB_ROLL + 1e-12);
        expect(o.y).toBeLessThanOrEqual(0);
        expect(o.y).toBeGreaterThanOrEqual(-BOB_HEIGHT - 1e-12);
        expect(m.trauma).toBeGreaterThanOrEqual(0);
        expect(m.trauma).toBeLessThanOrEqual(1);
      }
      // A full shake is gone within 2/3 s; stand still for a second.
      for (let t = 0; t < 1000; t += 50) m.update(50, 0, false);
      expect(m.offset).toEqual(NO_OFFSET);
      expect(m.moving).toBe(false);
    }
  });
});

describe(`game time vs frame rate seeded sweep (seed ${SEED}, ${CASES} runs)`, () => {
  it('runs the same number of 50 ms steps for the same real time, at any frame rate the governor allows', () => {
    const rand = mulberry32(SEED + 4);
    for (let c = 0; c < CASES; c++) {
      let steps = 0;
      const loop = new FixedStepLoop({ stepMs: 50, maxFrameMs: 1000, onStep: () => steps++, scheduler: { request: () => 0, cancel: () => undefined } });
      const total = Math.floor(rand() * 60_000);
      // Frames from 4 ms (240 fps) up to 500 ms (2 fps), all under the 1 s cap, in whole ms.
      let left = total;
      while (left > 0) {
        const f = Math.min(left, 4 + Math.floor(rand() * 497));
        loop.advance(f);
        left -= f;
      }
      expect(steps).toBe(Math.floor(total / 50));
    }
  });
});
