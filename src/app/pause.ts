// Pause rules (R16). Game time runs only while nothing holds it. Each reason is held or not, so a
// menu opened over a tutorial prompt leaves the prompt holding time when it closes, and the page
// coming back into view does not restart a game whose menu is still open. The shell starts and
// stops the fixed-step loop from `onChange`; a stopped loop counts no time at all.

export const PAUSE_REASONS = ['title', 'menu', 'hidden', 'tutorial', 'hiring', 'rules', 'report'] as const;

export type PauseReason = (typeof PAUSE_REASONS)[number];

const LABELS: { readonly [R in PauseReason]: string } = {
  title: 'title screen',
  menu: 'menu open',
  hidden: 'page hidden',
  tutorial: 'tutorial prompt',
  hiring: 'hiring screen',
  rules: 'rules builder',
  report: 'first-review report',
};

/**
 * Reasons that stop game time but leave the world live: a tutorial prompt waits in the notice slot
 * while the player still walks, looks and picks stations (R85). Every other reason replaces play
 * or is a screen the player opened, and stops the world too.
 */
const WORLD_LIVE_REASONS: readonly PauseReason[] = ['tutorial'];

function check(reason: PauseReason): void {
  if (!(PAUSE_REASONS as readonly string[]).includes(reason)) throw new RangeError(`unknown pause reason ${JSON.stringify(reason)}`);
}

export class PauseController {
  private readonly held = new Set<PauseReason>();
  private readonly onChange: (running: boolean) => void;
  private readonly worldWatchers: ((live: boolean) => void)[] = [];

  constructor(onChange: (running: boolean) => void, initial: readonly PauseReason[] = []) {
    for (const reason of initial) {
      check(reason);
      this.held.add(reason);
    }
    this.onChange = onChange;
  }

  get running(): boolean {
    return this.held.size === 0;
  }

  /** Whether the world (the 3D view and its input) runs: nothing holds it but a tutorial prompt. */
  get worldLive(): boolean {
    for (const r of this.held) if (!WORLD_LIVE_REASONS.includes(r)) return false;
    return true;
  }

  /** Calls `listener` each time the world stops or goes live again. */
  watchWorld(listener: (live: boolean) => void): void {
    this.worldWatchers.push(listener);
  }

  /** The reasons held now, in the order of PAUSE_REASONS. */
  get reasons(): PauseReason[] {
    return PAUSE_REASONS.filter((r) => this.held.has(r));
  }

  isHeld(reason: PauseReason): boolean {
    return this.held.has(reason);
  }

  hold(reason: PauseReason): void {
    check(reason);
    const was = this.running;
    const wasLive = this.worldLive;
    this.held.add(reason);
    if (was) this.onChange(false);
    this.tellWorld(wasLive);
  }

  release(reason: PauseReason): void {
    check(reason);
    const wasLive = this.worldLive;
    if (!this.held.delete(reason)) return;
    if (this.running) this.onChange(true);
    this.tellWorld(wasLive);
  }

  private tellWorld(wasLive: boolean): void {
    const live = this.worldLive;
    if (live !== wasLive) for (const listener of this.worldWatchers) listener(live);
  }
}

/** "Running", or "Paused: " and why. */
export function pauseLabel(pause: PauseController): string {
  const reasons = pause.reasons;
  return reasons.length === 0 ? 'Running' : `Paused: ${reasons.map((r) => LABELS[r]).join(', ')}`;
}
