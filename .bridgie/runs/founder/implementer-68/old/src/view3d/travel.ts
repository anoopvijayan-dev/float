// Travel to a station (R7, R11): picking a station moves the player to its spot, looking at its
// screen. Normally the camera glides there; with reduced motion it cuts straight there. The glide
// eases in and out and turns the short way round.

import { wrapAngle, type Pose } from './camera.ts';

/** How long a glide to a station takes, in real milliseconds. */
export const GLIDE_MS = 600;

/** The turn from angle `from` to angle `to` the short way round, in (-π, π]. */
export function shortestTurn(from: number, to: number): number {
  const d = wrapAngle(to - from);
  return d === -Math.PI ? Math.PI : d;
}

const ease = (t: number) => t * t * (3 - 2 * t);

export class Travel {
  private readonly from: Pose;
  private readonly to: Pose;
  private readonly turn: number;
  private elapsed: number;
  private current: Pose;

  constructor(from: Pose, to: Pose, cut: boolean) {
    this.from = from;
    this.to = to;
    this.turn = shortestTurn(from.yaw, to.yaw);
    this.elapsed = cut ? GLIDE_MS : 0;
    this.current = cut ? to : from;
  }

  get pose(): Pose {
    return this.current;
  }

  get done(): boolean {
    return this.elapsed >= GLIDE_MS;
  }

  advance(ms: number): void {
    if (this.done) return;
    this.elapsed += ms;
    if (this.done) {
      this.current = this.to;
      return;
    }
    const k = ease(this.elapsed / GLIDE_MS);
    const f = this.from;
    this.current = {
      x: f.x + (this.to.x - f.x) * k,
      z: f.z + (this.to.z - f.z) * k,
      yaw: wrapAngle(f.yaw + this.turn * k),
      pitch: f.pitch + (this.to.pitch - f.pitch) * k,
    };
  }
}
