// Which presentation plays the game (R4, R9): the 3D garage, or the 2D desk because the player chose
// it, the browser has no WebGL2, or the WebGL context was lost and not restored in time. The reason
// is said only when the switch was not the player's choice.
import { describe, expect, it } from 'vitest';
import { FALLBACK_REASONS, LOADING_REASON, displayMode, type Fallback } from '../../src/app/mode.ts';

const FALLBACKS: readonly (Fallback | null)[] = [null, 'no-webgl2', 'context-lost', 'load-failed'];

describe('display mode', () => {
  it('plays in 3D only with 2D desk mode off and no fallback', () => {
    expect(displayMode({ desk2d: false, fallback: null })).toEqual({ scene: '3d', reason: null });
  });

  it("is the 2D desk, with no reason given, when it is the player's choice", () => {
    for (const fallback of FALLBACKS) expect(displayMode({ desk2d: true, fallback })).toEqual({ scene: '2d', reason: null });
  });

  it('is the 2D desk, and says why, when the browser has no WebGL2', () => {
    expect(displayMode({ desk2d: false, fallback: 'no-webgl2' })).toEqual({ scene: '2d', reason: FALLBACK_REASONS['no-webgl2'] });
  });

  it('is the 2D desk, and says why, when the context was lost and not restored', () => {
    expect(displayMode({ desk2d: false, fallback: 'context-lost' })).toEqual({ scene: '2d', reason: FALLBACK_REASONS['context-lost'] });
  });

  it("is the 2D desk, and says why, when the 3D garage's code could not be downloaded (R3, R9)", () => {
    expect(displayMode({ desk2d: false, fallback: 'load-failed' })).toEqual({ scene: '2d', reason: FALLBACK_REASONS['load-failed'] });
    expect(FALLBACK_REASONS['load-failed']).toBe(
      'The 3D garage could not be downloaded (the connection dropped), so you are playing at the 2D desk. Same game, same save: every station is here.',
    );
  });

  it('gives each reason in words the player reads, saying the game and its save carry on', () => {
    expect(FALLBACK_REASONS['no-webgl2']).toBe(
      'This browser cannot show the 3D garage (it has no WebGL2), so you are playing at the 2D desk. Same game, same save: every station is here.',
    );
    expect(FALLBACK_REASONS['context-lost']).toBe(
      'The 3D view stopped and did not come back within 3 seconds, so you are now playing at the 2D desk. Same game, same save: nothing was lost.',
    );
  });

  it('plays at the 2D desk, and says the garage is on its way, while play has waited too long for its download (R3)', () => {
    expect(displayMode({ desk2d: false, fallback: null, loading: true })).toEqual({ scene: '2d', reason: LOADING_REASON });
    expect(displayMode({ desk2d: false, fallback: null, loading: false })).toEqual({ scene: '3d', reason: null });
    expect(LOADING_REASON).toBe(
      'The 3D garage is still downloading, so you are playing at the 2D desk until it arrives. Same game, same save: the clock is running.',
    );
  });

  it('gives a fallback or the player\'s own choice ahead of the download wait', () => {
    expect(displayMode({ desk2d: true, fallback: null, loading: true })).toEqual({ scene: '2d', reason: null });
    for (const fallback of FALLBACKS.filter((f) => f !== null)) {
      expect(displayMode({ desk2d: false, fallback, loading: true })).toEqual({ scene: '2d', reason: FALLBACK_REASONS[fallback] });
    }
  });
});
