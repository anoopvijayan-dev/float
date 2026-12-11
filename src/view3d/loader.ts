// The 3D world's code (three.js, the garage, the office, the controls) in a chunk of its own, so the
// title screen does not wait for it: the title screen shows from the small entry chunk, and the shell
// asks for this one as soon as the title screen is drawn, while the player reads it (R3). One load is
// shared by every caller. A failed fetch, as when a phone drops off the network for a moment, is
// tried once more; if that fails too the load gives null, and the game carries on at the 2D desk and
// says why (R9) rather than stopping.

import type { createView3d } from './scene.ts';
import type { wallLines } from './board.ts';

/** What the shell needs from the 3D world. */
export interface View3dModule {
  readonly createView3d: typeof createView3d;
  readonly wallLines: typeof wallLines;
}

/** How many times a load is tried before the game gives up on 3D for this page. */
export const LOAD_ATTEMPTS = 2;

/** One shared load through `importer`, tried up to `attempts` times; null once every try has failed. */
export function createView3dLoader<T>(importer: () => Promise<T>, attempts: number = LOAD_ATTEMPTS): () => Promise<T | null> {
  let pending: Promise<T | null> | null = null;
  const tryLoad = async (): Promise<T | null> => {
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        return await importer();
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
