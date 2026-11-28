// Seeded sweep of the touch stick and tap rules (R6) against an independent check written from
// the rules, not the code: polar form for the stick, plain distance for the tap.
import { describe, expect, it } from 'vitest';
import { DEAD_ZONE, STICK_RADIUS, TAP_MS, TAP_SLOP_PX, isTap, stickVector } from '../../src/view3d/input/touch.ts';

const SEED = 0x7a12;
const CASES = 3000;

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

/** Thumb offsets: boundaries (centre, dead-zone edge, rim), axis-aligned, far out and random. */
function offsets(rand: () => number, r: number): [number, number][] {
  const out: [number, number][] = [[0, 0], [0, -r], [r, 0], [0, r], [-r, 0], [1e6, -1e6], [1e-9, 0]];
  const dead = DEAD_ZONE * r;
  for (const len of [dead, dead + 1e-6, r, r + 1e-6, 10 * r]) {
    const a = rand() * Math.PI * 2;
    out.push([Math.cos(a) * len, Math.sin(a) * len]);
  }
  while (out.length < CASES) {
    const a = rand() * Math.PI * 2;
    const len = rand() < 0.5 ? rand() * r * 1.2 : rand() * r * 20;
    out.push([Math.cos(a) * len, Math.sin(a) * len]);
  }
  return out;
}

describe(`stick sweep (seed ${SEED}, ${CASES} cases)`, () => {
  for (const r of [STICK_RADIUS, 1, 200]) {
    it(`matches the polar model at radius ${r}`, () => {
      const rand = mulberry32(SEED + r);
      for (const [dx, dy] of offsets(rand, r)) {
        const v = stickVector(dx, dy, r);
        const len = Math.hypot(dx, dy);
        const dead = DEAD_ZONE * r;
        // The knob never leaves the rim and points the way the thumb does.
        expect(Math.hypot(v.knobX, v.knobY)).toBeLessThanOrEqual(r * (1 + 1e-12));
        expect(Math.hypot(v.knobX, v.knobY)).toBeCloseTo(Math.min(len, r), 9);
        // Speed is in [0, 1] and is 0 exactly inside the dead zone.
        expect(v.speed).toBeGreaterThanOrEqual(0);
        expect(v.speed).toBeLessThanOrEqual(1);
        if (len <= dead) {
          expect(v.speed).toBe(0);
          expect(v.move.forward === 0 && v.move.strafe === 0).toBe(true);
          continue;
        }
        const expected = (Math.min(len, r) - dead) / (r - dead);
        expect(v.speed).toBeCloseTo(expected, 9);
        // A unit direction: up the screen (dy < 0) is forward, right (dx > 0) is strafe right.
        expect(Math.hypot(v.move.forward, v.move.strafe)).toBeCloseTo(1, 9);
        expect(v.move.forward).toBeCloseTo(-dy / len, 9);
        expect(v.move.strafe).toBeCloseTo(dx / len, 9);
        expect(Number.isFinite(v.speed) && Number.isFinite(v.knobX) && Number.isFinite(v.knobY)).toBe(true);
      }
    });
  }

  it('speed never falls as the thumb moves out along a ray', () => {
    const rand = mulberry32(SEED);
    for (let i = 0; i < 500; i++) {
      const a = rand() * Math.PI * 2;
      let last = -1;
      for (let len = 0; len <= 3 * STICK_RADIUS; len += STICK_RADIUS / 25) {
        const s = stickVector(Math.cos(a) * len, Math.sin(a) * len).speed;
        expect(s).toBeGreaterThanOrEqual(last - 1e-12);
        last = s;
      }
    }
  });
});

describe(`tap sweep (seed ${SEED}, ${CASES} cases)`, () => {
  it('is a tap exactly when it stays within the slop and lets go in time', () => {
    const rand = mulberry32(SEED ^ 0xbeef);
    const fixed: [number, number, number][] = [[0, 0, 0], [TAP_SLOP_PX, 0, TAP_MS], [TAP_SLOP_PX, 0, TAP_MS + 1], [-TAP_SLOP_PX, 0, 0], [0, -TAP_SLOP_PX - 1e-9, 0]];
    const cases = [...fixed];
    while (cases.length < CASES) cases.push([(rand() - 0.5) * 4 * TAP_SLOP_PX, (rand() - 0.5) * 4 * TAP_SLOP_PX, rand() * 2 * TAP_MS]);
    for (const [dx, dy, ms] of cases) {
      const oracle = Math.sqrt(dx * dx + dy * dy) <= TAP_SLOP_PX && ms <= TAP_MS;
      expect(isTap(dx, dy, ms)).toBe(oracle);
    }
  });
});
