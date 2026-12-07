// The first-person camera (R4, R5): where the player stands and looks, as plain numbers. Looking
// turns the yaw and pitch; walking moves along the floor relative to the yaw, at one speed in any
// direction, and stops at the walls and the desks. The 3D scene copies this pose onto its camera
// each frame, with any head bob or shake added by `eye`; nothing here touches the DOM or three.js, so it is tested on its own.

/** Where the player stands on the floor and which way they look. Yaw 0 looks along -z; a positive
 * yaw turns left. Pitch 0 is level; a positive pitch looks up. */
export interface Pose {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly pitch: number;
}

/** -1, 0 or 1 on each axis: forward is positive, strafe right is positive. */
export interface Move {
  readonly forward: number;
  readonly strafe: number;
}

/** An axis-aligned box on the floor that the player cannot walk into. */
export interface FloorBox {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** The walls of a space, and what stands in it. */
export interface Bounds {
  readonly room: FloorBox;
  readonly obstacles: readonly FloorBox[];
  /** How far the player's body keeps from a wall or a desk. */
  readonly radius: number;
}

/** Metres from the floor to the eye. */
export const EYE_HEIGHT = 1.6;
/** Metres per second. */
export const WALK_SPEED = 1.8;
/** Just short of straight up or down, so the view never flips. */
export const PITCH_LIMIT = 1.45;
/** Radians per pixel of mouse movement. */
export const LOOK_SENSITIVITY = 0.0025;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Where the camera is and how it is turned: the pose at eye height, plus head bob and shake. */
export interface Eye {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly pitch: number;
  readonly roll: number;
}

/** The camera for this pose with `offset` added; the pitch stays inside the limit. */
export function eye(pose: Pose, offset: { readonly y: number; readonly yaw: number; readonly pitch: number; readonly roll: number }): Eye {
  return {
    x: pose.x,
    y: EYE_HEIGHT + offset.y,
    z: pose.z,
    yaw: pose.yaw + offset.yaw,
    pitch: clamp(pose.pitch + offset.pitch, -PITCH_LIMIT, PITCH_LIMIT),
    roll: offset.roll,
  };
}

/** An angle brought into [-π, π]. */
export function wrapAngle(a: number): number {
  const turn = Math.PI * 2;
  const w = a - turn * Math.floor((a + Math.PI) / turn);
  return w;
}

/** The pose after the mouse moved by (dx, dy) pixels: right turns right, down looks down. */
export function look(pose: Pose, dx: number, dy: number, sensitivity: number = LOOK_SENSITIVITY): Pose {
  return {
    ...pose,
    yaw: wrapAngle(pose.yaw - dx * sensitivity),
    pitch: clamp(pose.pitch - dy * sensitivity, -PITCH_LIMIT, PITCH_LIMIT),
  };
}

/** The unit vector the player looks along. */
export function forwardVector(pose: Pose): { x: number; y: number; z: number } {
  const c = Math.cos(pose.pitch);
  return { x: -Math.sin(pose.yaw) * c, y: Math.sin(pose.pitch), z: -Math.cos(pose.yaw) * c };
}

/** A floor point moved out of the walls and every obstacle, one body radius clear of each. */
export function resolveCollision(x: number, z: number, bounds: Bounds): { x: number; z: number } {
  const r = bounds.radius;
  const room = bounds.room;
  let px = clamp(x, room.minX + r, room.maxX - r);
  let pz = clamp(z, room.minZ + r, room.maxZ - r);
  for (const b of bounds.obstacles) {
    const minX = b.minX - r;
    const maxX = b.maxX + r;
    const minZ = b.minZ - r;
    const maxZ = b.maxZ + r;
    if (px <= minX || px >= maxX || pz <= minZ || pz >= maxZ) continue;
    // Inside: push out through the nearest side that leads back into the room. A desk against a
    // wall leaves a gap narrower than the body behind it, and pushing into that gap would only be
    // clamped back into the desk.
    const inRoom = (v: number, lo: number, hi: number) => v >= lo + r && v <= hi - r;
    const pushes = [
      { d: px - minX, x: minX, z: pz },
      { d: maxX - px, x: maxX, z: pz },
      { d: pz - minZ, x: px, z: minZ },
      { d: maxZ - pz, x: px, z: maxZ },
    ].filter((p) => inRoom(p.x, room.minX, room.maxX) && inRoom(p.z, room.minZ, room.maxZ));
    if (pushes.length === 0) continue;
    const best = pushes.reduce((a, b2) => (b2.d < a.d ? b2 : a));
    px = best.x;
    pz = best.z;
  }
  return { x: clamp(px, room.minX + r, room.maxX - r), z: clamp(pz, room.minZ + r, room.maxZ - r) };
}

/** The pose after walking for `ms` with `move` held. Diagonals are no faster, and a long step is
 * taken in short pieces so it cannot pass through a desk. */
export function walk(pose: Pose, move: Move, ms: number, bounds: Bounds, speed: number = WALK_SPEED): Pose {
  const length = Math.hypot(move.forward, move.strafe);
  if (length === 0 || ms <= 0) return pose;
  const distance = (speed * ms) / 1000;
  const f = move.forward / length;
  const s = move.strafe / length;
  // Forward on the floor is (-sin yaw, -cos yaw); right is (cos yaw, -sin yaw).
  const sin = Math.sin(pose.yaw);
  const cos = Math.cos(pose.yaw);
  const dx = (-sin * f + cos * s) * distance;
  const dz = (-cos * f - sin * s) * distance;
  const pieces = Math.max(1, Math.ceil(distance / (bounds.radius / 2)));
  let x = pose.x;
  let z = pose.z;
  for (let i = 0; i < pieces; i++) {
    const next = resolveCollision(x + dx / pieces, z + dz / pieces, bounds);
    x = next.x;
    z = next.z;
  }
  return { ...pose, x, z };
}
