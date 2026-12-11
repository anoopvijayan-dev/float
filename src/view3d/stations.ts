// Where the stations stand in the garage (R4, R7): each one's desk on the floor, the screen the
// player looks at, and the spot the player is moved to when they pick it. The stations are the
// shared list in ui/stations.ts, in the same order, so number key 1 is the first one listed. The
// garage geometry, collision and "which station is in view" all read these numbers.

import type { Station } from '../ui/stations.ts';
import { EYE_HEIGHT, type Bounds, type FloorBox, type Pose } from './camera.ts';

export type StationId = Station['id'];

export interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface Placement {
  readonly id: StationId;
  /** The desk's footprint, which the player cannot walk into. */
  readonly desk: FloorBox;
  /** The middle of the station's screen. */
  readonly target: Point;
  /** Where the player stands to work it, looking at the screen. */
  readonly stand: Pose;
}

/** The garage's inside walls, in metres; the floor is y = 0. */
export const ROOM = Object.freeze({ minX: -3, maxX: 3, minZ: -3, maxZ: 3, height: 2.8 });
export const PLAYER_RADIUS = 0.3;
/** How far from the eye a station's screen can be and still be worked with E or a click. */
export const REACH = 2.5;
/** How far from the centre of the view a station's screen can be and still count as in view. */
export const VIEW_CONE = (35 * Math.PI) / 180;

/** The pose at (x, z) looking straight at `target`. */
export function facing(x: number, z: number, target: Point): Pose {
  const dx = target.x - x;
  const dz = target.z - z;
  return { x, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(target.y - EYE_HEIGHT, Math.hypot(dx, dz)) };
}

const SCREEN_Y = 1.1;

/** A station's placement: its desk, its screen at screen height, and the spot to stand at facing it. */
export function place(id: StationId, desk: FloorBox, target: Omit<Point, 'y'>, stand: { x: number; z: number }): Placement {
  const point = { ...target, y: SCREEN_Y };
  return Object.freeze({ id, desk: Object.freeze(desk), target: Object.freeze(point), stand: Object.freeze(facing(stand.x, stand.z, point)) });
}

// Two desks on the back wall, one on each side wall, and the ledger's by the roller door, to the
// right of where the player starts. Each screen sits at the wall side of its desk.
export const PLACEMENTS: readonly Placement[] = Object.freeze([
  place('authorisation', { minX: -2.0, maxX: -0.4, minZ: -2.9, maxZ: -2.1 }, { x: -1.2, z: -2.6 }, { x: -1.2, z: -1.2 }),
  place('disputes', { minX: 0.4, maxX: 2.0, minZ: -2.9, maxZ: -2.1 }, { x: 1.2, z: -2.6 }, { x: 1.2, z: -1.2 }),
  place('settlement', { minX: 2.1, maxX: 2.9, minZ: -0.6, maxZ: 1.0 }, { x: 2.6, z: 0.2 }, { x: 1.2, z: 0.2 }),
  place('applications', { minX: -2.9, maxX: -2.1, minZ: -0.6, maxZ: 1.0 }, { x: -2.6, z: 0.2 }, { x: -1.2, z: 0.2 }),
  place('ledger', { minX: 0.4, maxX: 2.0, minZ: 2.1, maxZ: 2.9 }, { x: 1.2, z: 2.6 }, { x: 1.2, z: 1.2 }),
]);

/** The garage for walking: its walls and its desks. */
export const GARAGE: Bounds = Object.freeze({ room: ROOM, obstacles: PLACEMENTS.map((p) => p.desk), radius: PLAYER_RADIUS });

/** Where a new game starts: by the roller door, looking at the authorisation queue, out of reach. */
export const SPAWN: Pose = Object.freeze(facing(-1.2, 2.2, PLACEMENTS[0].target));

export function placement(id: StationId): Placement {
  const found = PLACEMENTS.find((p) => p.id === id);
  if (found === undefined) throw new RangeError(`no station ${JSON.stringify(id)} in the garage`);
  return found;
}

/** Something the player can work by looking at it: a station's screen, or a member of staff. */
export interface Target<I extends string = StationId> {
  readonly id: I;
  readonly target: Point;
}

/** The station (or other target) within reach and nearest the centre of the view, or null. */
export function stationInView<I extends string = StationId>(pose: Pose, placements: readonly Target<I>[], reach: number = REACH): I | null {
  const c = Math.cos(pose.pitch);
  const fx = -Math.sin(pose.yaw) * c;
  const fy = Math.sin(pose.pitch);
  const fz = -Math.cos(pose.yaw) * c;
  let best: I | null = null;
  let bestAngle = Infinity;
  for (const p of placements) {
    const dx = p.target.x - pose.x;
    const dy = p.target.y - EYE_HEIGHT;
    const dz = p.target.z - pose.z;
    const distance = Math.hypot(dx, dy, dz);
    if (distance === 0 || distance > reach) continue;
    const cos = (fx * dx + fy * dy + fz * dz) / distance;
    const angle = Math.acos(Math.min(1, Math.max(-1, cos)));
    if (angle <= VIEW_CONE && angle < bestAngle) {
      best = p.id;
      bestAngle = angle;
    }
  }
  return best;
}
