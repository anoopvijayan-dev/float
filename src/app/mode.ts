// Which presentation plays the game (R4, R9). Both read the same store and send it the same
// commands, so switching between them never touches the game or its save: only what is drawn
// changes. The 3D garage plays while 2D desk mode is off and nothing has forced the 2D desk; the 2D
// desk plays otherwise, and says why whenever the switch was not the player's own choice.

/** Why the game is on the 2D desk when the player did not choose it. */
export type Fallback = 'no-webgl2' | 'context-lost' | 'load-failed';

export const FALLBACK_REASONS: { readonly [F in Fallback]: string } = {
  'no-webgl2': 'This browser cannot show the 3D garage (it has no WebGL2), so you are playing at the 2D desk. Same game, same save: every station is here.',
  'context-lost': 'The 3D view stopped and did not come back within 3 seconds, so you are now playing at the 2D desk. Same game, same save: nothing was lost.',
  'load-failed': 'The 3D garage could not be downloaded (the connection dropped), so you are playing at the 2D desk. Same game, same save: every station is here.',
};

/**
 * Said while play has started and waited as long as it may for the 3D garage's download: the clock
 * runs at the 2D desk meanwhile, and the garage takes over when it arrives (R3).
 */
export const LOADING_REASON = 'The 3D garage is still downloading, so you are playing at the 2D desk until it arrives. Same game, same save: the clock is running.';

export interface ModeInputs {
  /** The player turned 2D desk mode on in settings. */
  readonly desk2d: boolean;
  /** What, if anything, has made 3D unavailable on this page. */
  readonly fallback: Fallback | null;
  /** Play has waited as long as it may for the 3D garage's download, which is still on the way. */
  readonly loading?: boolean;
}

export interface DisplayMode {
  readonly scene: '3d' | '2d';
  /** What to tell the player about the switch, or null when there is nothing to tell. */
  readonly reason: string | null;
}

export function displayMode({ desk2d, fallback, loading = false }: ModeInputs): DisplayMode {
  if (desk2d) return { scene: '2d', reason: null };
  if (fallback !== null) return { scene: '2d', reason: FALLBACK_REASONS[fallback] };
  if (loading) return { scene: '2d', reason: LOADING_REASON };
  return { scene: '3d', reason: null };
}
