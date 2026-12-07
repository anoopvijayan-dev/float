// The quality governor (R10): the render-quality ladder, the fixed settings, and how the automatic
// setting reads the median frame time of drawn frames and steps down, resolution last, before the
// median falls under 30 fps (two rungs when far too slow), then climbs back after a passing slowdown
// with a wait that doubles at each failed climb. Game time is the fixed-step loop's (tests/sim/loop.test.ts)
// and never reads the governor.
import { describe, expect, it } from 'vitest';
import {
  CLIMB_AFTER_MS,
  FAST_FRAME_MS,
  FIXED_LEVEL,
  IGNORE_ABOVE_MS,
  LEVELS,
  MAX_PIXEL_RATIO,
  QualityGovernor,
  SETTLE_FRAMES,
  SLOW_FRAME_MS,
  VERY_SLOW_FRAME_MS,
  WINDOW,
  describeQuality,
  median,
  pixelRatio,
} from '../../src/view3d/quality.ts';

/** Feeds `n` samples of `ms` and returns how many of them changed the level. */
function feed(g: QualityGovernor, ms: number, n: number): number {
  let changes = 0;
  for (let i = 0; i < n; i++) if (g.sample(ms)) changes++;
  return changes;
}

/** Samples a fresh level needs before it is judged: the settle frames, then a full window. */
const JUDGE = SETTLE_FRAMES + WINDOW;

describe('the quality ladder', () => {
  it('lowers effects, then shadows, then resolution, one at a time from the top', () => {
    expect(LEVELS).toEqual([
      { resolutionScale: 0.5, shadows: false, effects: false },
      { resolutionScale: 0.75, shadows: false, effects: false },
      { resolutionScale: 1, shadows: false, effects: false },
      { resolutionScale: 1, shadows: true, effects: false },
      { resolutionScale: 1, shadows: true, effects: true },
    ]);
  });

  it('maps the fixed settings to the bottom, the middle and the top', () => {
    expect(FIXED_LEVEL).toEqual({ low: 0, medium: 2, high: 4 });
  });

  it('judges 30 drawn frames, after 3 settling ones, against 28 ms (about 36 fps), ignoring stalls over 1 s', () => {
    expect([WINDOW, SETTLE_FRAMES, SLOW_FRAME_MS, IGNORE_ABOVE_MS]).toEqual([30, 3, 28, 1000]);
    // Lowered before the median reaches 30 fps (33.3 ms), not at it.
    expect(SLOW_FRAME_MS).toBeLessThan(1000 / 30);
  });

  it('drops two rungs at once over 56 ms (under 18 fps), and climbs after 10 s of frames at 20 ms (50 fps) or quicker', () => {
    expect([VERY_SLOW_FRAME_MS, FAST_FRAME_MS, CLIMB_AFTER_MS]).toEqual([56, 20, 10_000]);
  });
});

describe('median', () => {
  it('takes the middle value, or the mean of the middle two, without reordering its input', () => {
    const xs = [30, 10, 20];
    expect(median(xs)).toBe(20);
    expect(xs).toEqual([30, 10, 20]);
    expect(median([40, 10, 30, 20])).toBe(25);
    expect(median([7])).toBe(7);
    expect(median([1, 1, 100])).toBe(1);
  });

  it('is NaN for no values', () => {
    expect(median([])).toBeNaN();
  });
});

describe('pixel ratio', () => {
  it('is the device ratio, at most 2, times the resolution scale', () => {
    expect(MAX_PIXEL_RATIO).toBe(2);
    expect(pixelRatio(1, LEVELS[4])).toBe(1);
    expect(pixelRatio(3, LEVELS[4])).toBe(2);
    expect(pixelRatio(2, LEVELS[4])).toBe(2);
    expect(pixelRatio(1.5, LEVELS[1])).toBe(1.125);
    expect(pixelRatio(3, LEVELS[0])).toBe(1);
  });

  it('treats a missing or nonsense device ratio as 1', () => {
    expect(pixelRatio(0, LEVELS[4])).toBe(1);
    expect(pixelRatio(Number.NaN, LEVELS[1])).toBe(0.75);
    expect(pixelRatio(-2, LEVELS[4])).toBe(1);
  });
});

describe('describeQuality', () => {
  it('says what each rung draws, in words', () => {
    expect(LEVELS.map(describeQuality)).toEqual([
      '50% resolution, no shadows, no effects',
      '75% resolution, no shadows, no effects',
      'full resolution, no shadows, no effects',
      'full resolution, shadows, no effects',
      'full resolution, shadows and effects',
    ]);
  });
});

describe('fixed settings', () => {
  it('hold their level whatever the frame rate', () => {
    for (const setting of ['low', 'medium', 'high'] as const) {
      const g = new QualityGovernor(setting);
      expect(g.level).toBe(FIXED_LEVEL[setting]);
      expect(g.quality).toBe(LEVELS[FIXED_LEVEL[setting]]);
      expect(feed(g, 200, JUDGE * 10)).toBe(0);
      expect(g.level).toBe(FIXED_LEVEL[setting]);
    }
  });
});

describe('the automatic setting', () => {
  it('starts at the top', () => {
    const g = new QualityGovernor('auto');
    expect(g.level).toBe(4);
    expect(g.quality).toEqual({ resolutionScale: 1, shadows: true, effects: true });
  });

  it('keeps the level while the median frame is 28 ms or quicker', () => {
    const g = new QualityGovernor('auto');
    expect(feed(g, SLOW_FRAME_MS, JUDGE * 5)).toBe(0);
    expect(feed(g, 16.7, JUDGE * 5)).toBe(0);
    expect(g.level).toBe(4);
  });

  it('steps down one rung once a full window has a median slower than 28 ms', () => {
    const g = new QualityGovernor('auto');
    expect(feed(g, SLOW_FRAME_MS + 0.01, JUDGE - 1)).toBe(0);
    expect(g.level).toBe(4);
    expect(g.sample(SLOW_FRAME_MS + 0.01)).toBe(true);
    expect(g.level).toBe(3);
    expect(g.quality).toEqual({ resolutionScale: 1, shadows: true, effects: false });
  });

  it('judges a new rung only on its own frames: it settles, then fills a fresh window', () => {
    const g = new QualityGovernor('auto');
    feed(g, 50, JUDGE);
    expect(g.level).toBe(3);
    // The frames from before the change are gone, so quick frames now keep the new rung.
    expect(feed(g, 10, JUDGE * 3)).toBe(0);
    expect(g.level).toBe(3);
  });

  it('does not count the settling frames: slow ones there are not held against the new rung', () => {
    const g = new QualityGovernor('auto');
    feed(g, 50, JUDGE);
    expect(g.level).toBe(3);
    // Three very slow frames (a shader recompile) and then a quick window: no drop.
    expect(feed(g, 900, SETTLE_FRAMES)).toBe(0);
    expect(feed(g, 10, WINDOW)).toBe(0);
    expect(g.level).toBe(3);
  });

  it('counts a fourth frame after a change: three settle, then the window starts', () => {
    const g = new QualityGovernor('auto');
    feed(g, 50, JUDGE);
    // Settle on quick frames, then the window gets 16 slow and 14 quick: the median is slow.
    feed(g, 10, SETTLE_FRAMES);
    feed(g, 10, 14);
    expect(feed(g, 50, 16)).toBe(1);
    expect(g.level).toBe(2);
  });

  it('goes by the median, so a minority of slow frames does not lower it', () => {
    const g = new QualityGovernor('auto');
    feed(g, 10, SETTLE_FRAMES);
    for (let i = 0; i < WINDOW * 4; i++) g.sample(i % 2 === 0 ? 10 : 200);
    // Half and half: the median is the mean of 10 and 200, slow.
    expect(g.level).toBeLessThan(4);
    const h = new QualityGovernor('auto');
    feed(h, 10, SETTLE_FRAMES);
    for (let i = 0; i < WINDOW * 4; i++) h.sample(i % 3 === 0 ? 200 : 10);
    expect(h.level).toBe(4);
  });

  it('judges the latest 30 frames, sliding, not batches', () => {
    const g = new QualityGovernor('auto');
    feed(g, 10, SETTLE_FRAMES + WINDOW);
    expect(g.level).toBe(4);
    // 15 slow frames: half the window, median the mean of 10 and 50 = 30 > 28.
    expect(feed(g, 50, 14)).toBe(0);
    expect(g.sample(50)).toBe(true);
  });

  it('ignores stalls over 1 s and frames that took no time, but counts a frame of exactly 1 s', () => {
    const g = new QualityGovernor('auto');
    expect(feed(g, IGNORE_ABOVE_MS + 1, JUDGE * 3)).toBe(0);
    expect(feed(g, 0, JUDGE * 3)).toBe(0);
    expect(feed(g, -5, JUDGE * 3)).toBe(0);
    expect(feed(g, Number.NaN, JUDGE * 3)).toBe(0);
    expect(feed(g, Number.POSITIVE_INFINITY, JUDGE * 3)).toBe(0);
    expect(g.level).toBe(4);
    expect(feed(g, IGNORE_ABOVE_MS, JUDGE)).toBe(1);
    expect(g.level).toBe(2);
  });

  it('drops one rung for a median of 56 ms, and two for one just over it', () => {
    const g = new QualityGovernor('auto');
    expect(feed(g, VERY_SLOW_FRAME_MS, JUDGE)).toBe(1);
    expect(g.level).toBe(3);
    const h = new QualityGovernor('auto');
    expect(feed(h, VERY_SLOW_FRAME_MS + 0.01, JUDGE)).toBe(1);
    expect(h.level).toBe(2);
  });

  it('drops only to the bottom when two rungs would go past it', () => {
    const g = new QualityGovernor('auto');
    feed(g, 30, JUDGE * 3);
    expect(g.level).toBe(1);
    expect(feed(g, 200, JUDGE)).toBe(1);
    expect(g.level).toBe(0);
  });

  it('walks down to the bottom rung on a slow device and stays there', () => {
    const g = new QualityGovernor('auto');
    expect(feed(g, 80, JUDGE * 4)).toBe(2);
    expect(g.level).toBe(0);
    expect(feed(g, 80, JUDGE * 4)).toBe(0);
    expect(g.level).toBe(0);
    expect(g.quality).toEqual({ resolutionScale: 0.5, shadows: false, effects: false });
  });

  it('never climbs above the top', () => {
    const g = new QualityGovernor('auto');
    expect(feed(g, 1, JUDGE + CLIMB_AFTER_MS * 3)).toBe(0);
    expect(g.level).toBe(4);
  });
});

describe('climbing back after a passing slowdown', () => {
  /** A governor one rung down from the top, just changed, after a burst of slow frames. */
  const lowered = () => {
    const g = new QualityGovernor('auto');
    feed(g, 30, JUDGE);
    expect(g.level).toBe(3);
    return g;
  };

  it('climbs one rung once 10 s of judged frames have had a median of 20 ms or quicker', () => {
    const g = lowered();
    // 10 ms frames: the settle frames and the first window's first 29 are not counted, then the
    // window is full and each 10 ms frame counts: 1,000 of them make 10 s.
    expect(feed(g, 10, SETTLE_FRAMES + WINDOW - 1 + 999)).toBe(0);
    expect(g.level).toBe(3);
    expect(g.sample(10)).toBe(true);
    expect(g.level).toBe(4);
  });

  it('counts 20 ms as quick enough, and 20.01 ms as not', () => {
    const g = lowered();
    expect(feed(g, FAST_FRAME_MS, SETTLE_FRAMES + WINDOW - 1 + 499)).toBe(0);
    expect(g.sample(FAST_FRAME_MS)).toBe(true);
    expect(g.level).toBe(4);
    const h = lowered();
    expect(feed(h, FAST_FRAME_MS + 0.01, JUDGE + 2000)).toBe(0);
    expect(h.level).toBe(3);
  });

  it('starts the 10 s again whenever a window is not quick', () => {
    const g = lowered();
    feed(g, 10, SETTLE_FRAMES + WINDOW - 1 + 900);
    // 16 frames of 25 ms: the median goes over 20 ms but stays under 28, so no drop and no climb.
    expect(feed(g, 25, 16)).toBe(0);
    expect(g.level).toBe(3);
    // Until fewer than half the window is slow (14 more frames) nothing counts, then 10 s afresh.
    expect(feed(g, 10, 14 + 999)).toBe(0);
    expect(g.sample(10)).toBe(true);
    expect(g.level).toBe(4);
  });

  it('starts the 10 s again after a slow window at the bottom rung too', () => {
    const g = new QualityGovernor('auto');
    feed(g, 200, JUDGE * 2);
    expect(g.level).toBe(0);
    feed(g, 10, SETTLE_FRAMES + WINDOW - 1 + 900);
    expect(feed(g, 30, 16)).toBe(0);
    expect(g.level).toBe(0);
    expect(feed(g, 10, 14 + 999)).toBe(0);
    expect(g.sample(10)).toBe(true);
    expect(g.level).toBe(1);
  });

  it('waits twice as long each time a climb proves too slow, so it cannot flicker between two rungs', () => {
    const g = lowered();
    const climb = (waitMs: number) => {
      // Quick at the rung below: climbs after exactly `waitMs` of judged 10 ms frames, not before.
      expect(feed(g, 10, SETTLE_FRAMES + WINDOW - 1 + waitMs / 10 - 1)).toBe(0);
      expect(g.sample(10)).toBe(true);
      expect(g.level).toBe(4);
      // Slow at the top again: back down.
      expect(feed(g, 30, JUDGE)).toBe(1);
      expect(g.level).toBe(3);
    };
    climb(CLIMB_AFTER_MS);
    climb(CLIMB_AFTER_MS * 2);
    climb(CLIMB_AFTER_MS * 4);
    climb(CLIMB_AFTER_MS * 8);
  });

  it('does not lengthen the wait for a drop that did not follow a climb', () => {
    const g = new QualityGovernor('auto');
    feed(g, 30, JUDGE * 2);
    expect(g.level).toBe(2);
    expect(feed(g, 10, SETTLE_FRAMES + WINDOW - 1 + 999)).toBe(0);
    expect(g.sample(10)).toBe(true);
    expect(g.level).toBe(3);
    // The next rung up is a fresh 10 s of its own frames, not the time counted below.
    expect(feed(g, 10, SETTLE_FRAMES + WINDOW - 1 + 999)).toBe(0);
    expect(g.sample(10)).toBe(true);
    expect(g.level).toBe(4);
  });

  it('does not hold a climb made before a change of setting against the rung after it', () => {
    const g = lowered();
    feed(g, 10, SETTLE_FRAMES + WINDOW - 1 + 1000);
    expect(g.level).toBe(4);
    g.setSetting('low');
    g.setSetting('auto');
    expect(feed(g, 30, JUDGE)).toBe(1);
    expect(g.level).toBe(3);
    expect(feed(g, 10, SETTLE_FRAMES + WINDOW - 1 + 999)).toBe(0);
    expect(g.sample(10)).toBe(true);
  });

  it('starts the wait at 10 s again after a change of setting', () => {
    const g = lowered();
    feed(g, 10, JUDGE + 1000);
    feed(g, 30, JUDGE);
    expect(g.level).toBe(3);
    g.setSetting('low');
    g.setSetting('auto');
    feed(g, 30, JUDGE);
    expect(g.level).toBe(3);
    expect(feed(g, 10, SETTLE_FRAMES + WINDOW - 1 + 999)).toBe(0);
    expect(g.sample(10)).toBe(true);
  });

  it('does not climb from a fixed setting', () => {
    const g = new QualityGovernor('low');
    expect(feed(g, 1, JUDGE + 5000)).toBe(0);
    expect(g.level).toBe(0);
  });
});

describe('changing the setting', () => {
  it('moves to the fixed level, and back to automatic starts again from the top', () => {
    const g = new QualityGovernor('auto');
    feed(g, 30, JUDGE * 2);
    expect(g.level).toBe(2);
    expect(g.setSetting('low')).toBe(true);
    expect(g.level).toBe(0);
    expect(g.setSetting('low')).toBe(false);
    expect(g.setSetting('high')).toBe(true);
    expect(g.level).toBe(4);
    expect(g.setSetting('auto')).toBe(false);
    expect(g.level).toBe(4);
    expect(g.setting).toBe('auto');
  });

  it('starts a fresh judgement after a change of setting', () => {
    const g = new QualityGovernor('high');
    feed(g, 80, JUDGE - 1);
    g.setSetting('auto');
    // The frames counted under 'high' are not carried into automatic.
    expect(feed(g, 80, JUDGE - 1)).toBe(0);
    expect(g.sample(80)).toBe(true);
  });

  it('reports a change only when the rung changes', () => {
    const g = new QualityGovernor('medium');
    expect(g.setSetting('medium')).toBe(false);
    expect(g.setSetting('auto')).toBe(true);
    expect(g.level).toBe(4);
  });
});
