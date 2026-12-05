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

function check(reason: PauseReason): void {
  if (!(PAUSE_REASONS as readonly string[]).includes(reason)) throw new RangeError(`unknown pause reason ${JSON.stringify(reason)}`);
}

export class PauseController {
  private readonly held = new Set<PauseReason>();
  private readonly onChange: (running: boolean) => void;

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
    this.held.add(reason);
    if (was) this.onChange(false);
  }

  release(reason: PauseReason): void {
    check(reason);
    if (!this.held.delete(reason)) return;
    if (this.running) this.onChange(true);
  }
}

/** "Running", or "Paused: " and why. */
export function pauseLabel(pause: PauseController): string {
  const reasons = pause.reasons;
  return reasons.length === 0 ? 'Running' : `Paused: ${reasons.map((r) => LABELS[r]).join(', ')}`;
}
