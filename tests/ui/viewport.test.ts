// The arithmetic behind keeping the open panel's place through a change of viewport (R88): which
// element is at the top of what the player sees, how far to scroll to put it back, and how far to
// scroll to bring the focused control into view. Each is tested on both sides of every edge.
import { describe, expect, it } from 'vitest';
import { firstBelow, restoreDelta, revealDelta } from '../../src/ui/layout.ts';

const box = (top: number, bottom: number) => ({ top, bottom });

describe('firstBelow (R88)', () => {
  const boxes = [box(-300, -10), box(0, 100), box(100, 200), box(210, 400)];

  it('is the first box that ends below the line, not one that ends on it', () => {
    expect(firstBelow(boxes, -11)).toBe(0);
    expect(firstBelow(boxes, -10)).toBe(1);
    expect(firstBelow(boxes, 50)).toBe(1);
    expect(firstBelow(boxes, 99)).toBe(1);
    expect(firstBelow(boxes, 100)).toBe(2);
    // In the gap between two boxes, the next one down.
    expect(firstBelow(boxes, 205)).toBe(3);
    expect(firstBelow(boxes, 399)).toBe(3);
  });

  it('is -1 when every box ends at or above the line, or there are none', () => {
    expect(firstBelow(boxes, 400)).toBe(-1);
    expect(firstBelow(boxes, 401)).toBe(-1);
    expect(firstBelow([], 0)).toBe(-1);
  });
});

describe('restoreDelta (R88)', () => {
  it('scrolls the box back to the same distance below the top of what shows', () => {
    // Was 20 px below the top; now 120 px below it: scroll 100 down.
    expect(restoreDelta(176, 56, 20)).toBe(100);
    // Now 30 px above where it was: scroll 30 up.
    expect(restoreDelta(-10, 12, 8)).toBe(-30);
    // Where it was: no scroll.
    expect(restoreDelta(76, 56, 20)).toBe(0);
    // A box that straddled the top keeps the same part hidden.
    expect(restoreDelta(-38, 12, -50)).toBe(0);
    expect(restoreDelta(6, 12, -50)).toBe(44);
  });
});

describe('revealDelta (R88)', () => {
  const view = box(56, 600);

  it('leaves a box wholly in view where it is, edges included', () => {
    expect(revealDelta(box(56, 100), view)).toBe(0);
    expect(revealDelta(box(500, 600), view)).toBe(0);
    expect(revealDelta(box(56, 600), view)).toBe(0);
  });

  it('scrolls up just enough for a box above the top', () => {
    expect(revealDelta(box(55, 99), view)).toBe(-1);
    expect(revealDelta(box(-100, -56), view)).toBe(-156);
  });

  it('scrolls down just enough for a box below the bottom', () => {
    expect(revealDelta(box(560, 601), view)).toBe(1);
    expect(revealDelta(box(700, 744), view)).toBe(144);
  });

  it('brings a box taller than the view to the top, not past it', () => {
    // 560 px tall in a 544 px view: its top goes to the view's top.
    expect(revealDelta(box(100, 660), view)).toBe(44);
    expect(revealDelta(box(57, 700), view)).toBe(1);
    // Above and taller: its top still goes to the view's top.
    expect(revealDelta(box(0, 700), view)).toBe(-56);
  });
});
