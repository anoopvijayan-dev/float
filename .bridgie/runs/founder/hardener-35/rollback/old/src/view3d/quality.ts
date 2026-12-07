// The quality governor (R10): keeps the 3D view's median frame rate at or above 30 fps by lowering
// render quality, rung by rung, before it drops lower. The rungs turn off effects first, then
// shadows, then lower the resolution. The automatic setting judges the median time between drawn
// frames over a sliding window and steps down when it is slower than 28 ms (about 36 fps), so the
// view is lowered with headroom rather than once it is already under 30. Far too slow (under about
// 18 fps) it drops two rungs at once, so a slow phone spends seconds, not tens of seconds, getting
// to a rung it can draw. A passing slowdown (a heavy panel, a pause for garbage collection) must not
// lower the view for good, so after 10 s of quick frames (50 fps or better) it tries the rung above;
// each time a climb proves too slow and drops again, the next try waits twice as long, so it cannot
// flicker between two rungs. The fixed settings hold their rung.
//
// None of this touches game time: the game is stepped by the fixed-step loop in app/loop.ts from
// real elapsed time, so a lower or higher frame rate changes how often the view is drawn, never how
// fast the clock runs. Nothing here touches three.js either; the scene applies the rung.

import type { Quality } from '../app/settings-store.ts';

export interface RenderQuality {
  /** Multiplies the device pixel ratio the canvas is drawn at. */
  readonly resolutionScale: number;
  /** The ceiling light casts shadows. */
  readonly shadows: boolean;
  /** Tone mapping and distance fog. */
  readonly effects: boolean;
}

/** The rungs, lowest first. */
export const LEVELS: readonly RenderQuality[] = Object.freeze([
  Object.freeze({ resolutionScale: 0.5, shadows: false, effects: false }),
  Object.freeze({ resolutionScale: 0.75, shadows: false, effects: false }),
  Object.freeze({ resolutionScale: 1, shadows: false, effects: false }),
  Object.freeze({ resolutionScale: 1, shadows: true, effects: false }),
  Object.freeze({ resolutionScale: 1, shadows: true, effects: true }),
]);

const TOP = LEVELS.length - 1;

/** The rung each fixed setting holds. */
export const FIXED_LEVEL: { readonly [Q in Exclude<Quality, 'auto'>]: number } = Object.freeze({ low: 0, medium: 2, high: TOP });

/** Drawn frames judged at a time. */
export const WINDOW = 30;
/** Frames after a change that are not judged: the first frames of a new rung recompile shaders. */
export const SETTLE_FRAMES = 3;
/** A median frame slower than this lowers the rung. 28 ms is about 36 fps, short of 30 on purpose. */
export const SLOW_FRAME_MS = 28;
/** A median frame slower than this, under about 18 fps, drops two rungs at once. */
export const VERY_SLOW_FRAME_MS = 2 * SLOW_FRAME_MS;
/** A median frame at or quicker than this, 50 fps, counts towards trying the rung above. */
export const FAST_FRAME_MS = 20;
/** Real time in judged quick frames before the first try at the rung above; it doubles each failed try. */
export const CLIMB_AFTER_MS = 10_000;
/** A gap longer than this is a stall (a hidden tab, a debugger), not a frame, and is not counted. */
export const IGNORE_ABOVE_MS = 1000;
/** The canvas is never drawn above this many pixels per CSS pixel. */
export const MAX_PIXEL_RATIO = 2;

/** The middle value, or the mean of the middle two; NaN for no values. */
export function median(values: readonly number[]): number {
  if (values.length === 0) return Number.NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** The pixel ratio to draw at on a device with `devicePixelRatio`, at this rung. */
export function pixelRatio(devicePixelRatio: number, quality: RenderQuality): number {
  const device = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  return Math.min(device, MAX_PIXEL_RATIO) * quality.resolutionScale;
}

/** A rung in words, for the settings panel. */
export function describeQuality(quality: RenderQuality): string {
  const resolution = quality.resolutionScale === 1 ? 'full resolution' : `${Math.round(quality.resolutionScale * 100)}% resolution`;
  if (quality.shadows && quality.effects) return `${resolution}, shadows and effects`;
  return `${resolution}, ${quality.shadows ? 'shadows' : 'no shadows'}, ${quality.effects ? 'effects' : 'no effects'}`;
}

const levelFor = (setting: Quality) => (setting === 'auto' ? TOP : FIXED_LEVEL[setting]);

export class QualityGovernor {
  private current: Quality;
  private rung: number;
  private samples: number[] = [];
  private settling = SETTLE_FRAMES;
  /** Judged time at a quick median since the window was last not quick. */
  private quickMs = 0;
  private climbAfterMs = CLIMB_AFTER_MS;
  /** The last change was a climb, so a drop now means the rung above is too slow for this device. */
  private climbed = false;

  constructor(setting: Quality) {
    this.current = setting;
    this.rung = levelFor(setting);
  }

  get setting(): Quality {
    return this.current;
  }

  /** The rung, an index into LEVELS. */
  get level(): number {
    return this.rung;
  }

  get quality(): RenderQuality {
    return LEVELS[this.rung];
  }

  /** Changes the setting; automatic starts again from the top. Returns whether the rung changed. */
  setSetting(setting: Quality): boolean {
    if (setting === this.current) return false;
    const before = this.rung;
    this.current = setting;
    this.rung = levelFor(setting);
    this.climbAfterMs = CLIMB_AFTER_MS;
    this.climbed = false;
    this.restart();
    return this.rung !== before;
  }

  /**
   * Counts the real time since the last drawn frame. Returns whether the rung changed, so the
   * scene applies it.
   */
  sample(frameMs: number): boolean {
    if (this.current !== 'auto') return false;
    if (!(frameMs > 0 && frameMs <= IGNORE_ABOVE_MS)) return false;
    if (this.settling > 0) {
      this.settling -= 1;
      return false;
    }
    this.samples.push(frameMs);
    if (this.samples.length > WINDOW) this.samples.shift();
    if (this.samples.length < WINDOW) return false;
    const middle = median(this.samples);
    if (middle > SLOW_FRAME_MS) {
      this.quickMs = 0;
      if (this.rung === 0) return false;
      this.rung = Math.max(0, this.rung - (middle > VERY_SLOW_FRAME_MS ? 2 : 1));
      if (this.climbed) this.climbAfterMs *= 2;
      this.climbed = false;
      this.restart();
      return true;
    }
    if (!(middle <= FAST_FRAME_MS) || this.rung === TOP) {
      this.quickMs = 0;
      return false;
    }
    this.quickMs += frameMs;
    if (this.quickMs < this.climbAfterMs) return false;
    this.rung += 1;
    this.climbed = true;
    this.restart();
    return true;
  }

  private restart(): void {
    this.samples = [];
    this.settling = SETTLE_FRAMES;
    this.quickMs = 0;
  }
}
