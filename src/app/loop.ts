// The fixed-step loop. Each frame's real elapsed time goes into an accumulator, and the core is
// stepped in whole fixed steps from it, so game time advances at the same rate whatever the frame
// rate (R10). A frame's elapsed time is capped, so a device waking from sleep does not jump the
// clock, and a stopped loop counts no time at all (R16).

export interface FrameScheduler {
  request(callback: (now: number) => void): number;
  cancel(handle: number): void;
}

export interface LoopOptions {
  /** Real milliseconds per core step. */
  readonly stepMs: number;
  /** The most real time one frame may count. */
  readonly maxFrameMs: number;
  /** Called once per whole step, with the step's length. */
  readonly onStep: (ms: number) => void;
  /** Called once per frame after the steps, for rendering. */
  readonly onFrame?: () => void;
  readonly scheduler: FrameScheduler;
}

export const DEFAULT_STEP_MS = 50;
export const DEFAULT_MAX_FRAME_MS = 1000;

export class FixedStepLoop {
  private accumulator = 0;
  private last: number | null = null;
  private handle: number | null = null;
  private readonly options: LoopOptions;

  constructor(options: LoopOptions) {
    if (!Number.isSafeInteger(options.stepMs) || options.stepMs <= 0) throw new RangeError('stepMs must be a positive whole number');
    if (!(options.maxFrameMs >= options.stepMs)) throw new RangeError('maxFrameMs must be at least stepMs');
    this.options = options;
  }

  get running(): boolean {
    return this.handle !== null;
  }

  start(): void {
    if (this.running) return;
    this.last = null;
    this.handle = this.options.scheduler.request(this.onFrame);
  }

  /** Stops the loop. Time while stopped is never counted; the part-step already counted is kept. */
  stop(): void {
    if (this.handle !== null) this.options.scheduler.cancel(this.handle);
    this.handle = null;
    this.last = null;
  }

  /** Counts `elapsedMs` of real time and runs the whole steps it completes. Returns how many. */
  advance(elapsedMs: number): number {
    // NaN would poison the accumulator for good (every later comparison false), so it counts as no time.
    const counted = Number.isNaN(elapsedMs) ? 0 : Math.min(Math.max(elapsedMs, 0), this.options.maxFrameMs);
    this.accumulator += counted;
    let steps = 0;
    while (this.accumulator >= this.options.stepMs) {
      this.accumulator -= this.options.stepMs;
      this.options.onStep(this.options.stepMs);
      steps += 1;
    }
    return steps;
  }

  private readonly onFrame = (now: number): void => {
    if (this.last !== null) this.advance(now - this.last);
    this.last = now;
    this.options.onFrame?.();
    // onStep or onFrame may have stopped the loop.
    if (this.handle !== null) this.handle = this.options.scheduler.request(this.onFrame);
  };
}
