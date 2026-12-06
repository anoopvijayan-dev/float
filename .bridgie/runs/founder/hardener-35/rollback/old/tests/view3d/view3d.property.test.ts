// Seeded sweeps over the 3D garage's pure parts (R4, R5, R7): however the player walks, looks or
// travels, they stay in the room and out of every desk, angles stay in range, and "which station
// is in view" agrees with a brute-force check written separately from the one in stations.ts.
import { describe, expect, it } from 'vitest';
import { EYE_HEIGHT, PITCH_LIMIT, look, resolveCollision, walk, wrapAngle, type Move, type Pose } from '../../src/view3d/camera.ts';
import { movement, MOVE_KEYS } from '../../src/view3d/input/keyboard-mouse.ts';
import { GARAGE, PLACEMENTS, REACH, ROOM, VIEW_CONE, stationInView } from '../../src/view3d/stations.ts';
import { Travel, shortestTurn } from '../../src/view3d/travel.ts';

const SEED = 0x7e11;

// mulberry32: a small fixed-seed generator so every run sweeps the same cases.
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EPS = 1e-9;

function legal(x: number, z: number): boolean {
  const r = GARAGE.radius;
  if (x < ROOM.minX + r - EPS || x > ROOM.maxX - r + EPS || z < ROOM.minZ + r - EPS || z > ROOM.maxZ - r + EPS) return false;
  return GARAGE.obstacles.every((b) => x <= b.minX - r + EPS || x >= b.maxX + r - EPS || z <= b.minZ - r + EPS || z >= b.maxZ + r - EPS);
}

describe(`seeded sweeps (seed ${SEED})`, () => {
  it('2,000 random walks of 40 steps each never leave the room or enter a desk', () => {
    const r = rng(SEED);
    const moves: Move[] = [-1, 0, 1].flatMap((f) => [-1, 0, 1].map((s) => ({ forward: f, strafe: s })));
    let steps = 0;
    for (let run = 0; run < 2000; run++) {
      // Start from any point the collision resolver accepts, including points it had to fix.
      const start = resolveCollision(ROOM.minX - 1 + r() * 8, ROOM.minZ - 1 + r() * 8, GARAGE);
      expect(legal(start.x, start.z)).toBe(true);
      let pose: Pose = { ...start, yaw: (r() * 2 - 1) * Math.PI, pitch: 0 };
      for (let i = 0; i < 40; i++) {
        pose = look(pose, (r() - 0.5) * 400, (r() - 0.5) * 400);
        // Frame lengths from 0 to a stalled tab's 100 ms cap, and the odd huge one.
        const ms = r() < 0.02 ? 5000 : r() * 100;
        pose = walk(pose, moves[Math.floor(r() * moves.length)], ms, GARAGE);
        steps++;
        if (!legal(pose.x, pose.z)) throw new Error(`illegal at run ${run} step ${i}: ${JSON.stringify(pose)}`);
        expect(pose.yaw).toBeGreaterThanOrEqual(-Math.PI);
        expect(pose.yaw).toBeLessThan(Math.PI + EPS);
        expect(Math.abs(pose.pitch)).toBeLessThanOrEqual(PITCH_LIMIT);
      }
    }
    expect(steps).toBe(80_000);
  });

  it('a point inside a wall-side desk is pushed out into the room, not into the gap behind it (found by this sweep)', () => {
    // Before the fix: (2.8, 0.2) came back as (2.7, 0.2), still inside the settlement desk.
    const out = resolveCollision(2.8, 0.2, GARAGE);
    expect(legal(out.x, out.z)).toBe(true);
    expect(out.x).toBeCloseTo(1.8, 9);
  });

  it('5,000 random points: resolveCollision returns a legal point and leaves a legal one alone', () => {
    const r = rng(SEED + 1);
    for (let i = 0; i < 5000; i++) {
      const x = ROOM.minX - 2 + r() * 10;
      const z = ROOM.minZ - 2 + r() * 10;
      const out = resolveCollision(x, z, GARAGE);
      expect(legal(out.x, out.z)).toBe(true);
      if (legal(x, z)) expect(out).toEqual({ x, z });
    }
  });

  it('5,000 random poses: stationInView matches a brute-force reach-and-cone check', () => {
    const r = rng(SEED + 2);
    let seen = 0;
    for (let i = 0; i < 5000; i++) {
      const pose: Pose = { x: ROOM.minX + r() * 6, z: ROOM.minZ + r() * 6, yaw: (r() * 2 - 1) * Math.PI, pitch: (r() * 2 - 1) * PITCH_LIMIT };
      // Independent: build the look direction by rotating (0,0,-1) by pitch about x, then yaw about y.
      const lx = 0;
      const ly = Math.sin(pose.pitch);
      const lz = -Math.cos(pose.pitch);
      const dir = { x: lx * Math.cos(pose.yaw) + lz * Math.sin(pose.yaw), y: ly, z: -lx * Math.sin(pose.yaw) + lz * Math.cos(pose.yaw) };
      let want: string | null = null;
      let wantAngle = Infinity;
      for (const p of PLACEMENTS) {
        const v = { x: p.target.x - pose.x, y: p.target.y - EYE_HEIGHT, z: p.target.z - pose.z };
        const d = Math.hypot(v.x, v.y, v.z);
        if (d > REACH) continue;
        const a = Math.acos(Math.max(-1, Math.min(1, (v.x * dir.x + v.y * dir.y + v.z * dir.z) / d)));
        if (a <= VIEW_CONE && a < wantAngle) {
          want = p.id;
          wantAngle = a;
        }
      }
      const got = stationInView(pose, PLACEMENTS);
      if (got !== want) throw new Error(`pose ${JSON.stringify(pose)}: got ${got}, want ${want}`);
      if (got !== null) seen++;
    }
    // The sweep exercised both answers.
    expect(seen).toBeGreaterThan(50);
  });

  it('2,000 random glides end exactly on the target, turning at most half a turn', () => {
    const r = rng(SEED + 3);
    for (let i = 0; i < 2000; i++) {
      const from: Pose = { x: r() * 4 - 2, z: r() * 4 - 2, yaw: (r() * 2 - 1) * Math.PI, pitch: r() - 0.5 };
      const to = PLACEMENTS[Math.floor(r() * PLACEMENTS.length)].stand;
      expect(Math.abs(shortestTurn(from.yaw, to.yaw))).toBeLessThanOrEqual(Math.PI);
      const t = new Travel(from, to, r() < 0.2);
      let guard = 0;
      while (!t.done && guard++ < 1000) t.advance(r() * 50);
      expect(t.done).toBe(true);
      expect(t.pose).toEqual(to);
      expect(guard).toBeLessThan(1000);
    }
  });

  it('wrapAngle lands in [-π, π) for 5,000 angles, huge ones included', () => {
    const r = rng(SEED + 4);
    for (let i = 0; i < 5000; i++) {
      const a = (r() * 2 - 1) * (i % 10 === 0 ? 1e6 : 20);
      const w = wrapAngle(a);
      expect(w).toBeGreaterThanOrEqual(-Math.PI);
      expect(w).toBeLessThan(Math.PI + EPS);
      expect(Math.cos(w)).toBeCloseTo(Math.cos(a), 6);
    }
  });

  it('every subset of the walking keys (plus a stray key) gives -1, 0 or 1 on each axis, summed per direction', () => {
    const codes = Object.keys(MOVE_KEYS);
    for (let mask = 0; mask < 1 << codes.length; mask++) {
      const held = new Set(codes.filter((_, i) => mask & (1 << i)));
      held.add('KeyQ');
      const m = movement(held);
      const has = (...c: string[]) => c.some((k) => held.has(k));
      expect(m.forward).toBe(Number(has('KeyW', 'ArrowUp')) - Number(has('KeyS', 'ArrowDown')));
      expect(m.strafe).toBe(Number(has('KeyD', 'ArrowRight')) - Number(has('KeyA', 'ArrowLeft')));
    }
  });
});
