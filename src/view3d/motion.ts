// Head bob and camera shake (R11). Walking bobs the eye down at each step and sways it side to side,
// following the distance walked so the bob is the same at any frame rate. When the player stops the
// eye is level again in that same frame, so a player standing still sees a view that holds still. Money going wrong (a chargeback landing, one lost by default, the
// run ending) gives the view a short shake that dies away. With reduced motion neither ever moves
// the camera: the offset is exactly zero. Plain numbers only; the scene adds the offset to the pose.

import type { SimEvent } from '../sim/core.ts';

/** How far the eye moves off the pose, on top of it. */
export interface ViewOffset {
  readonly y: number;
  readonly yaw: number;
  readonly pitch: number;
  readonly roll: number;
}

export const NO_OFFSET: ViewOffset = Object.freeze({ y: 0, yaw: 0, pitch: 0, roll: 0 });

/** Metres the eye dips at each step. */
export const BOB_HEIGHT = 0.03;
/** Radians the view sways to each side. */
export const BOB_ROLL = 0.006;
/** Metres per step. */
export const STRIDE = 0.7;

/** The most a full shake turns the view, in radians. */
export const SHAKE_MAX = Object.freeze({ yaw: 0.03, pitch: 0.03, roll: 0.04 });
/** How much shake dies away each second. */
export const SHAKE_DECAY_PER_S = 1.5;

/** The events that shake the view, and how hard (1 is a full shake). */
export const SHAKE_STRENGTH: Readonly<Partial<Record<SimEvent['type'], number>>> = Object.freeze({
  chargebackArrived: 0.4,
  chargebackLostByDefault: 0.6,
  runEnded: 1,
});

/** How hard this event shakes the view: 0 for most. */
export function shakeFor(event: SimEvent): number {
  return SHAKE_STRENGTH[event.type] ?? 0;
}

const TURN = Math.PI * 2;

/** A fade that has run out: what is left after summing many frames' pieces is rounding, not motion. */
const settle = (v: number) => (v > 1e-9 ? v : 0);

export class CameraMotion {
  private phase = 0;
  private shaking = 0;
  private time = 0;
  private current: ViewOffset = NO_OFFSET;
  private running = true;

  /** How much shake is left, 0 to 1. */
  get trauma(): number {
    return this.shaking;
  }

  get offset(): ViewOffset {
    return this.current;
  }

  /** The view is still moving on its own, so it needs drawing even if the pose holds still. */
  get moving(): boolean {
    return this.phase > 0 || this.shaking > 0;
  }

  /**
   * Whether the 3D view is running. Stopped (paused, or the 2D desk), the eye is level and an event
   * then sets off no shake, so the view never plays out a shake long after what caused it.
   */
  setRunning(running: boolean): void {
    this.running = running;
    if (running) return;
    this.phase = 0;
    this.shaking = 0;
    this.current = NO_OFFSET;
  }

  /** Sets off a shake, added to any under way, up to a full one. None with reduced motion or stopped. */
  shake(strength: number, reduced = false): void {
    if (!this.running || reduced || !(strength > 0)) return;
    this.shaking = Math.min(1, this.shaking + strength);
  }

  /** Moves the motion on by `ms` of real time in which the player walked `walked` metres. */
  update(ms: number, walked: number, reduced: boolean): void {
    if (reduced) {
      this.phase = 0;
      this.shaking = 0;
      this.current = NO_OFFSET;
      return;
    }
    // A step's phase runs on with the distance walked; standing still starts the next walk level.
    this.phase = walked > 0 ? this.phase + (walked / STRIDE) * Math.PI : 0;
    this.time += ms;
    this.shaking = settle(this.shaking - (SHAKE_DECAY_PER_S * ms) / 1000);
    let { y, yaw, pitch, roll } = NO_OFFSET;
    if (this.phase > 0) {
      const s = Math.sin(this.phase);
      y = -BOB_HEIGHT * s * s;
      roll = BOB_ROLL * s;
    }
    if (this.shaking > 0) {
      const k = this.shaking * this.shaking;
      const t = this.time / 1000;
      yaw = k * SHAKE_MAX.yaw * Math.sin(t * TURN * 23);
      pitch = k * SHAKE_MAX.pitch * Math.sin(t * TURN * 29 + 1);
      roll += k * SHAKE_MAX.roll * Math.sin(t * TURN * 17 + 2);
    }
    this.current = this.moving ? { y, yaw, pitch, roll } : NO_OFFSET;
  }
}
