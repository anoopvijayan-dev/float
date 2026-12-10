// WebGL2 detection and context-loss handling (R9). Without WebGL2 there is no 3D view at all (current
// three.js releases need it). A context the browser drops, as iOS does when an in-app browser goes to
// the background, is asked back by cancelling the loss event; if it comes back within 3 s the view
// rebuilds its scene, and if not the game gives up on 3D for good and plays on at the 2D desk. Game
// state never lives here, so nothing of the game is lost either way.

/** How long a lost context has to come back before the game switches to the 2D desk. */
export const CONTEXT_RESTORE_GRACE_MS = 3000;

/** A WebGL2 context for the canvas, or null where the browser has none or it is already lost. */
export function webgl2Context(canvas: HTMLCanvasElement): WebGL2RenderingContext | null {
  try {
    const context = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (context === null || context.isContextLost?.() === true) return null;
    return context;
  } catch {
    return null;
  }
}

export interface Timers {
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

export interface ContextWatchOptions {
  /** The context was lost: stop drawing. */
  readonly onLost: () => void;
  /** It came back in time: rebuild the scene from scratch, since every GPU resource is gone. */
  readonly onRestored: () => void;
  /** It did not come back in time: 3D is over for this page. Called once at most. */
  readonly onGaveUp: () => void;
  readonly graceMs?: number;
  readonly timers?: Timers;
}

export type ContextState = 'ok' | 'lost' | 'gaveUp';

export interface ContextWatch {
  readonly state: ContextState;
  dispose(): void;
}

const browserTimers: Timers = {
  set: (fn, ms) => globalThis.setTimeout(fn, ms),
  clear: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export function watchContext(canvas: EventTarget, options: ContextWatchOptions): ContextWatch {
  const timers = options.timers ?? browserTimers;
  const graceMs = options.graceMs ?? CONTEXT_RESTORE_GRACE_MS;
  const controller = new AbortController();
  let state: ContextState = 'ok';
  let timer: unknown = null;
  const stopTimer = () => {
    if (timer !== null) timers.clear(timer);
    timer = null;
  };

  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      if (state === 'gaveUp') return;
      // Without this the browser never restores the context.
      event.preventDefault();
      // Reported again while already waiting: the 3 s still run from the first report.
      if (state === 'lost') return;
      state = 'lost';
      timer = timers.set(() => {
        timer = null;
        state = 'gaveUp';
        controller.abort();
        options.onGaveUp();
      }, graceMs);
      options.onLost();
    },
    { signal: controller.signal },
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      if (state !== 'lost') return;
      stopTimer();
      state = 'ok';
      options.onRestored();
    },
    { signal: controller.signal },
  );

  return {
    get state() {
      return state;
    },
    dispose() {
      stopTimer();
      controller.abort();
    },
  };
}
