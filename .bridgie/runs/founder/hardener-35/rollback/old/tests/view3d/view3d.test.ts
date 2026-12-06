// The 3D garage's pure parts: where each station stands, the first-person camera's look and walk
// with collision, which station is in view, travel to a station (a glide, or a cut with reduced
// motion), and which keys walk and which pick a station (R4, R5, R7, R8, R11).
import { describe, expect, it } from 'vitest';
import { STATIONS } from '../../src/ui/stations.ts';
import { EYE_HEIGHT, PITCH_LIMIT, WALK_SPEED, forwardVector, look, resolveCollision, walk, type Pose } from '../../src/view3d/camera.ts';
import { DIGIT_STATION, MOVE_KEYS, movement, stationForKey } from '../../src/view3d/input/keyboard-mouse.ts';
import { GARAGE, PLAYER_RADIUS, PLACEMENTS, REACH, ROOM, SPAWN, VIEW_CONE, facing, placement, stationInView } from '../../src/view3d/stations.ts';
import { GLIDE_MS, Travel, shortestTurn } from '../../src/view3d/travel.ts';

const close = (a: number, b: number, digits = 9) => expect(a).toBeCloseTo(b, digits);

describe('station placements', () => {
  it('places every station of the shared list once, in the same order', () => {
    expect(PLACEMENTS.map((p) => p.id)).toEqual(STATIONS.map((s) => s.id));
  });

  it('stands each station inside the room, clear of every desk, facing its own screen', () => {
    for (const p of PLACEMENTS) {
      expect(resolveCollision(p.stand.x, p.stand.z, GARAGE)).toEqual({ x: p.stand.x, z: p.stand.z });
      expect(stationInView(p.stand, PLACEMENTS)).toBe(p.id);
    }
  });

  it('spawns the player out of reach of every station, looking at the authorisation queue', () => {
    expect(stationInView(SPAWN, PLACEMENTS)).toBeNull();
    expect(stationInView(SPAWN, PLACEMENTS, Infinity)).toBe('authorisation');
  });

  it('faces a point: yaw 0 looks along -z, and pitch follows the drop from the eye', () => {
    const p = facing(0, 0, { x: 0, y: EYE_HEIGHT, z: -2 });
    close(p.yaw, 0);
    close(p.pitch, 0);
    close(facing(0, 0, { x: 1, y: EYE_HEIGHT, z: 0 }).yaw, -Math.PI / 2);
    close(facing(0, 0, { x: -1, y: EYE_HEIGHT, z: 0 }).yaw, Math.PI / 2);
    close(facing(0, 0, { x: 0, y: EYE_HEIGHT - 1, z: -1 }).pitch, -Math.PI / 4);
  });

  it('puts the ledger station at its own desk by the roller door, facing into the room (R58)', () => {
    const p = placement('ledger');
    expect(p.desk).toEqual({ minX: 0.4, maxX: 2.0, minZ: 2.1, maxZ: 2.9 });
    expect(p.target).toEqual({ x: 1.2, y: 1.1, z: 2.6 });
    expect(p.stand.x).toBe(1.2);
    expect(p.stand.z).toBe(1.2);
    // Facing +z, towards the roller door: yaw ±π.
    close(Math.abs(p.stand.yaw), Math.PI);
    // Only the ledger is in view from its spot, and the walk from the door does not run into it.
    expect(stationInView(p.stand, PLACEMENTS)).toBe('ledger');
    expect(resolveCollision(SPAWN.x, SPAWN.z, GARAGE)).toEqual({ x: SPAWN.x, z: SPAWN.z });
  });

  it('looks up a placement by id and refuses an unknown one', () => {
    expect(placement('settlement').id).toBe('settlement');
    expect(() => placement('nope' as never)).toThrow(RangeError);
  });
});

describe('which station is in view', () => {
  const target = { x: 0, y: EYE_HEIGHT, z: -2 };
  const one = [{ id: 'disputes' as const, target, desk: { minX: -1, maxX: 1, minZ: -3, maxZ: -2.5 }, stand: { x: 0, z: 0, yaw: 0, pitch: 0 } }];
  const at = (z: number, yaw = 0): Pose => ({ x: 0, z: z, yaw, pitch: 0 });

  it('counts a station within reach and refuses one just beyond it', () => {
    expect(stationInView(at(-2 + REACH), one)).toBe('disputes');
    expect(stationInView(at(-2 + REACH + 1e-6), one)).toBeNull();
  });

  it('counts a station on the edge of the view cone and refuses one just outside it', () => {
    expect(stationInView(at(-1, VIEW_CONE - 1e-6), one)).toBe('disputes');
    expect(stationInView(at(-1, VIEW_CONE + 1e-6), one)).toBeNull();
    expect(stationInView(at(-1, -VIEW_CONE - 1e-6), one)).toBeNull();
  });

  it('picks the station nearest the centre of the view when two are in reach', () => {
    const two = [
      { ...one[0], id: 'disputes' as const, target: { x: -0.3, y: EYE_HEIGHT, z: -1 } },
      { ...one[0], id: 'settlement' as const, target: { x: 0.2, y: EYE_HEIGHT, z: -1 } },
    ];
    expect(stationInView(at(0), two)).toBe('settlement');
    expect(stationInView(at(0, 0.3), two)).toBe('disputes');
  });

  it('sees nothing when standing on the target', () => {
    expect(stationInView({ x: 0, z: -2, yaw: 0, pitch: 0 }, [{ ...one[0], target: { x: 0, y: EYE_HEIGHT, z: -2 } }])).toBeNull();
  });
});

describe('first-person look (R5)', () => {
  const start: Pose = { x: 0, z: 0, yaw: 0, pitch: 0 };

  it('turns left for a mouse moved left and looks down for a mouse moved down', () => {
    const p = look(start, -100, 40, 0.002);
    close(p.yaw, 0.2);
    close(p.pitch, -0.08);
    expect(p.x).toBe(0);
    expect(p.z).toBe(0);
  });

  it('stops the pitch at the limit, up and down, and keeps the yaw within one turn', () => {
    expect(look(start, 0, -1e6, 0.002).pitch).toBe(PITCH_LIMIT);
    expect(look(start, 0, 1e6, 0.002).pitch).toBe(-PITCH_LIMIT);
    const turned = look(start, -Math.PI * 1000, 0, 0.002);
    expect(turned.yaw).toBeGreaterThanOrEqual(-Math.PI);
    expect(turned.yaw).toBeLessThanOrEqual(Math.PI);
    close(Math.cos(turned.yaw), Math.cos(Math.PI * 2));
  });

  it('points forward along -z at yaw 0, along -x at a quarter turn left, and down with the pitch', () => {
    const f = forwardVector(start);
    close(f.x, 0);
    close(f.y, 0);
    close(f.z, -1);
    const left = forwardVector({ ...start, yaw: Math.PI / 2 });
    close(left.x, -1);
    close(left.z, 0);
    const down = forwardVector({ ...start, pitch: -Math.PI / 2 });
    close(down.y, -1);
  });
});

describe('first-person walk (R5)', () => {
  const centre: Pose = { x: 0, z: 0.5, yaw: 0, pitch: 0.1 };

  it('walks forward, back and sideways at the walking speed, relative to where the player faces', () => {
    const step = (WALK_SPEED * 500) / 1000;
    close(walk(centre, { forward: 1, strafe: 0 }, 500, GARAGE).z, 0.5 - step);
    close(walk(centre, { forward: -1, strafe: 0 }, 500, GARAGE).z, 0.5 + step);
    close(walk(centre, { forward: 0, strafe: 1 }, 500, GARAGE).x, step);
    close(walk(centre, { forward: 0, strafe: -1 }, 500, GARAGE).x, -step);
    const turned = walk({ ...centre, yaw: Math.PI / 2 }, { forward: 1, strafe: 0 }, 500, GARAGE);
    close(turned.x, -step);
    close(turned.z, 0.5);
  });

  it('walks no faster on a diagonal, and keeps the look', () => {
    const p = walk(centre, { forward: 1, strafe: 1 }, 500, GARAGE);
    close(Math.hypot(p.x - centre.x, p.z - centre.z), (WALK_SPEED * 500) / 1000);
    expect(p.yaw).toBe(centre.yaw);
    expect(p.pitch).toBe(centre.pitch);
  });

  it('does not move with no keys held or no time passed', () => {
    expect(walk(centre, { forward: 0, strafe: 0 }, 500, GARAGE)).toBe(centre);
    expect(walk(centre, { forward: 1, strafe: 0 }, 0, GARAGE)).toBe(centre);
  });

  it('stops at the walls, one body radius in', () => {
    const far = walk({ x: 0, z: 0, yaw: Math.PI, pitch: 0 }, { forward: 1, strafe: 0 }, 60_000, GARAGE);
    close(far.z, ROOM.maxZ - PLAYER_RADIUS);
    expect(resolveCollision(ROOM.minX - 5, 0, GARAGE).x).toBe(ROOM.minX + PLAYER_RADIUS);
    expect(resolveCollision(ROOM.maxX + 5, 0, GARAGE).x).toBe(ROOM.maxX - PLAYER_RADIUS);
    expect(resolveCollision(0, ROOM.minZ - 5, GARAGE).z).toBeGreaterThanOrEqual(ROOM.minZ + PLAYER_RADIUS);
  });

  it('cannot walk through a desk: it stops one body radius from the desk front', () => {
    const auth = placement('authorisation');
    const p = walk({ x: auth.stand.x, z: auth.stand.z, yaw: 0, pitch: 0 }, { forward: 1, strafe: 0 }, 60_000, GARAGE);
    close(p.z, auth.desk.maxZ + PLAYER_RADIUS);
    close(p.x, auth.stand.x);
  });

  it('pushes out of a desk along the shallowest side', () => {
    const d = placement('settlement').desk;
    // Just inside the desk's front (-x side) edge: pushed back out to that side.
    const front = resolveCollision(d.minX - PLAYER_RADIUS + 0.01, (d.minZ + d.maxZ) / 2, GARAGE);
    close(front.x, d.minX - PLAYER_RADIUS);
    // Just inside its +z end.
    const end = resolveCollision(d.minX + 0.2, d.maxZ + PLAYER_RADIUS - 0.01, GARAGE);
    close(end.z, d.maxZ + PLAYER_RADIUS);
    close(end.x, d.minX + 0.2);
  });
});

describe('travel to a station (R7, R11)', () => {
  const from: Pose = { x: 0, z: 2, yaw: 0, pitch: 0 };
  const to: Pose = { x: 1, z: 0, yaw: Math.PI / 2, pitch: -0.4 };

  it('glides from where the player is to the station over the glide time', () => {
    const t = new Travel(from, to, false);
    expect(t.pose).toEqual(from);
    expect(t.done).toBe(false);
    t.advance(GLIDE_MS / 2);
    close(t.pose.x, 0.5);
    close(t.pose.z, 1);
    close(t.pose.yaw, Math.PI / 4);
    close(t.pose.pitch, -0.2);
    expect(t.done).toBe(false);
    t.advance(GLIDE_MS / 2 - 1);
    expect(t.done).toBe(false);
    t.advance(1);
    expect(t.done).toBe(true);
    expect(t.pose).toEqual(to);
    t.advance(1000);
    expect(t.pose).toEqual(to);
  });

  it('cuts straight to the station with reduced motion', () => {
    const t = new Travel(from, to, true);
    expect(t.done).toBe(true);
    expect(t.pose).toEqual(to);
  });

  it('eases: slower at the ends than in the middle', () => {
    const t = new Travel(from, to, false);
    t.advance(GLIDE_MS / 10);
    const early = t.pose.x;
    expect(early).toBeGreaterThan(0);
    expect(early).toBeLessThan(0.1);
  });

  it('turns the short way round', () => {
    close(shortestTurn(Math.PI - 0.1, -Math.PI + 0.1), 0.2);
    close(shortestTurn(-Math.PI + 0.1, Math.PI - 0.1), -0.2);
    close(shortestTurn(0, Math.PI / 2), Math.PI / 2);
    close(shortestTurn(0, -Math.PI / 2), -Math.PI / 2);
    const wrap = new Travel({ ...from, yaw: Math.PI - 0.1 }, { ...to, yaw: -Math.PI + 0.1 }, false);
    wrap.advance(GLIDE_MS / 2);
    close(Math.abs(wrap.pose.yaw), Math.PI);
  });
});

describe('keys (R5, R7, R8)', () => {
  it('walks with WASD and the arrow keys', () => {
    expect(movement(new Set(['KeyW']))).toEqual({ forward: 1, strafe: 0 });
    expect(movement(new Set(['ArrowUp']))).toEqual({ forward: 1, strafe: 0 });
    expect(movement(new Set(['KeyS']))).toEqual({ forward: -1, strafe: 0 });
    expect(movement(new Set(['ArrowDown']))).toEqual({ forward: -1, strafe: 0 });
    expect(movement(new Set(['KeyA']))).toEqual({ forward: 0, strafe: -1 });
    expect(movement(new Set(['ArrowLeft']))).toEqual({ forward: 0, strafe: -1 });
    expect(movement(new Set(['KeyD']))).toEqual({ forward: 0, strafe: 1 });
    expect(movement(new Set(['ArrowRight']))).toEqual({ forward: 0, strafe: 1 });
  });

  it('cancels opposite keys and adds the rest', () => {
    expect(movement(new Set(['KeyW', 'KeyS']))).toEqual({ forward: 0, strafe: 0 });
    expect(movement(new Set(['KeyW', 'ArrowUp']))).toEqual({ forward: 1, strafe: 0 });
    expect(movement(new Set(['KeyW', 'KeyD']))).toEqual({ forward: 1, strafe: 1 });
    expect(movement(new Set(['KeyE', 'Digit1']))).toEqual({ forward: 0, strafe: 0 });
    expect(movement(new Set())).toEqual({ forward: 0, strafe: 0 });
  });

  it('lists exactly the eight walking keys', () => {
    expect(Object.keys(MOVE_KEYS).sort()).toEqual(['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'KeyA', 'KeyD', 'KeyS', 'KeyW']);
  });

  it('picks a station with number keys 1 to 5, on the top row and the number pad', () => {
    expect(stationForKey('Digit1')).toBe('authorisation');
    expect(stationForKey('Digit2')).toBe('disputes');
    expect(stationForKey('Digit3')).toBe('settlement');
    expect(stationForKey('Digit4')).toBe('applications');
    expect(stationForKey('Numpad1')).toBe('authorisation');
    expect(stationForKey('Numpad4')).toBe('applications');
    expect(stationForKey('Digit0')).toBeNull();
    expect(stationForKey('Digit5')).toBe('ledger');
    expect(stationForKey('Numpad5')).toBe('ledger');
    expect(stationForKey('Digit6')).toBeNull();
    expect(stationForKey('KeyW')).toBeNull();
    expect(Object.keys(DIGIT_STATION)).toHaveLength(STATIONS.length);
  });
});
