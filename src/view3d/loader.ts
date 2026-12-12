// The 3D world's code (three.js, the garage, the office, the controls) in a chunk of its own, so the
// title screen does not wait for it: the title screen shows from the small entry chunk, and the shell
// asks for this one as soon as the title screen is drawn, while the player reads it (R3). One load is
// shared by every caller. A failed fetch, as when a phone drops off the network for a moment, is
// tried once more after a short pause; if that fails too the load gives null, and the game carries on
// at the 2D desk and says why (R9) rather than stopping. A fetch that stalls, with no answer and no
// error, counts as failed after a time limit, because game time waits for the garage (main.ts) and a
// stall would otherwise hold it for as long as the browser keeps the request open.

import type { createView3d } from './scene.ts';
import type { wallLines } from './board.ts';

/** What the shell needs from the 3D world. */
export interface View3dModule {
  readonly createView3d: typeof createView3d;
  readonly wallLines: typeof wallLines;
}

/** How many times a load is tried before the game gives up on 3D for this page. */
export const LOAD_ATTEMPTS = 2;

/**
 * How long one try may take before it counts as failed. The 3D chunks are about 140 kB compressed,
 * under a second on Lighthouse's slow 4G; 15 s leaves room for a much slower phone connection.
 */
export const LOAD_TIMEOUT_MS = 15_000;

/** The pause before a failed try is made again, so a network that has just dropped can come back. */
export const RETRY_DELAY_MS = 1_000;

/**
 * How long play started from the title waits for the garage before the clock starts at the 2D desk
 * anyway, saying the garage is on its way; the garage takes over when it arrives (R3). The chunks are
 * fetched while the title screen is up, so on a working connection they are there long before this.
 */
export const PLAY_WAIT_MS = 4_000;

/** Timers, replaceable in tests. */
export interface LoaderTiming {
  readonly timeoutMs: number;
  readonly retryDelayMs: number;
  readonly wait: (ms: number) => Promise<void>;
}

const realWait = (ms: number): Promise<void> => new Promise((resolve) => globalThis.setTimeout(resolve, ms));

/** Settles as `work` does, or rejects once `ms` has passed without it settling. */
function within<T>(work: Promise<T>, ms: number, wait: (ms: number) => Promise<void>): Promise<T> {
  const late = wait(ms).then((): never => {
    throw new Error(`no answer within ${ms} ms`);
  });
  return Promise.race([work, late]);
}

/**
 * One shared load through `importer`, tried up to `attempts` times, each try given at most
 * `timeoutMs` and each retry made after `retryDelayMs`; null once every try has failed.
 */
export function createView3dLoader<T>(
  importer: () => Promise<T>,
  attempts: number = LOAD_ATTEMPTS,
  timing: Partial<LoaderTiming> = {},
): () => Promise<T | null> {
  const { timeoutMs = LOAD_TIMEOUT_MS, retryDelayMs = RETRY_DELAY_MS, wait = realWait } = timing;
  let pending: Promise<T | null> | null = null;
  const tryLoad = async (): Promise<T | null> => {
    for (let attempt = 1; attempt <= attempts; attempt++) {
      if (attempt > 1) await wait(retryDelayMs);
      try {
        return await within(importer(), timeoutMs, wait);
      } catch {
        // Tried again below, or given up on after the last try.
      }
    }
    return null;
  };
  return () => (pending ??= tryLoad());
}

/** Loads the 3D world's chunk; Vite splits everything only these imports reach into it. */
export const loadView3d: () => Promise<View3dModule | null> = createView3dLoader(async () => {
  const [scene, board] = await Promise.all([import('./scene.ts'), import('./board.ts')]);
  return { createView3d: scene.createView3d, wallLines: board.wallLines };
});
