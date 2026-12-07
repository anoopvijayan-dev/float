// A seeded sweep of the place-keeping arithmetic (R88) against independent brute-force checks:
// integer edges from -400 to 1,200 px, boxes of zero height, boxes taller than the view, equal
// edges, empty and long lists. Seed 4242, 3,000 cases per function.
import { describe, expect, it } from 'vitest';
import { firstBelow, restoreDelta, revealDelta, type Edges } from '../../src/ui/layout.ts';

const SEED = 4242;
const CASES = 3000;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(SEED);
const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
const pick = <T>(xs: readonly T[]) => xs[int(0, xs.length - 1)];
const edge = () => pick([int(-400, 1200), 0, 56, -1, 1, 600, pick([-400, 1200])]);
const box = (): Edges => {
  const top = edge();
  return { top, bottom: top + pick([0, 1, int(0, 900), int(0, 2000)]) };
};

describe(`place keeping, seeded sweep (seed ${SEED}, ${CASES} cases each) (R88)`, () => {
  it('firstBelow is the first box, in order, whose bottom is strictly below the line', () => {
    for (let i = 0; i < CASES; i++) {
      const boxes = Array.from({ length: pick([0, 1, 2, int(0, 40)]) }, box);
      const line = pick([edge(), ...(boxes.length > 0 ? [pick(boxes).bottom, pick(boxes).top] : [])]);
      let expected = -1;
      for (let j = 0; j < boxes.length; j++) {
        if (boxes[j].bottom > line) {
          expected = j;
          break;
        }
      }
      expect(firstBelow(boxes, line), JSON.stringify({ i, boxes, line })).toBe(expected);
    }
  });

  it('restoreDelta, scrolled, puts the box back at its offset below the top of what shows', () => {
    for (let i = 0; i < CASES; i++) {
      const top = edge();
      const visibleTop = int(0, 120);
      const offset = int(-600, 600);
      const d = restoreDelta(top, visibleTop, offset);
      // Scrolling by d moves the box up by d.
      expect(top - d - visibleTop, JSON.stringify({ i, top, visibleTop, offset })).toBe(offset);
    }
  });

  it('revealDelta is the shortest scroll that brings the box wholly into view, or its top to the view top when it cannot fit', () => {
    for (let i = 0; i < CASES; i++) {
      const top = int(0, 200);
      const view: Edges = { top, bottom: top + pick([0, 1, int(1, 800)]) };
      const b = box();
      const d = revealDelta(b, view);
      const height = b.bottom - b.top;
      const fits = height <= view.bottom - view.top;
      // Brute force over every integer scroll in range, for the smallest |d| that leaves the box wholly in.
      let best: number | null = null;
      for (let s = -3000; s <= 3000; s++) {
        if (b.top - s >= view.top && b.bottom - s <= view.bottom && (best === null || Math.abs(s) < Math.abs(best))) best = s;
      }
      const ctx = JSON.stringify({ i, b, view });
      if (fits) expect(d, ctx).toBe(best);
      else expect(b.top - d, ctx).toBe(view.top);
    }
  });
});
