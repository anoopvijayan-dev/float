// The layout unit (R84): the viewport alone decides between the compact layout (less than 800 CSS px
// wide or less than 500 tall: every phone in either orientation, and a narrow desktop window) and
// the full layout, in the 3D view and in the 2D desk alike. It writes the choice to the root
// element as data-layout, which the stylesheet reads, and tells whoever listens when it changes.
// Touch has nothing to do with it: a narrow desktop window is compact and a touch laptop is not.
// It also says which figures the collapsed status hides while they need attention (R87).

import type { Params } from '../params/params.ts';
import { collateralHeld, collateralRequirement, currentRatio } from '../sim/bank.ts';
import { disputesQueue } from '../sim/disputes.ts';
import type { GameState } from '../sim/state.ts';

export type Layout = 'compact' | 'full';

/** Narrower than this, in CSS px, is compact. */
export const COMPACT_BELOW_WIDTH = 800;
/** Shorter than this, in CSS px, is compact. */
export const COMPACT_BELOW_HEIGHT = 500;

export function layoutFor(width: number, height: number): Layout {
  return width < COMPACT_BELOW_WIDTH || height < COMPACT_BELOW_HEIGHT ? 'compact' : 'full';
}

/** A figure the collapsed status hides, by the term it has in the full status. */
export type WarnedFigure = 'Next deadline' | 'Collateral' | 'Chargeback ratio';

/**
 * The hidden figures in a warning state now (R87), in the order the full status lists them: an
 * evidence deadline before the end of this business day, collateral held below collateral
 * required, and the chargeback ratio at or above the early-warning threshold while the thresholds
 * apply.
 */
export function statusWarnings(state: GameState, params: Params): WarnedFigure[] {
  const warned: WarnedFigure[] = [];
  // A deadline is at the cutoff of its day, so one on this day falls before the day ends.
  if (disputesQueue(state).some((c) => c.deadlineDay <= state.clock.day)) warned.push('Next deadline');
  if (collateralHeld(state) < collateralRequirement(state, params).required) warned.push('Collateral');
  // The band, as the sponsor bank and the full status judge it: compared exactly, not on the ratio
  // rounded for display (11 over 1,695 shows as 0.65% but is below it), and excessive with enough
  // chargebacks and nothing settled. Found by tests/ui/layout.sweep.test.ts, seed 88.
  const ratio = currentRatio(state, params);
  if (ratio.applies && ratio.band !== 'standard') warned.push('Chargeback ratio');
  return warned;
}

/** The warning mark's label: the figure's name, or how many figures when more than one; '' for none. */
export function warningLabel(warned: readonly WarnedFigure[]): string {
  if (warned.length === 0) return '';
  if (warned.length === 1) return warned[0];
  return `${warned.length} figures`;
}

export interface LayoutUnit {
  readonly current: Layout;
  /** Calls `listener` with the new layout each time it changes. */
  onChange(listener: (layout: Layout) => void): void;
}

/**
 * How far the bottom of the visual viewport sits above the bottom of the layout viewport, in CSS px:
 * the part an in-app browser's toolbar or the on-screen keyboard covers. Never negative.
 */
export function visualViewportInset(layoutHeight: number, visualTop: number, visualHeight: number): number {
  return Math.max(0, Math.round(layoutHeight - (visualTop + visualHeight)));
}

/**
 * The bottom strip (R85, R86): the Stations control and the notice slot, which the compact 3D layout
 * draws along the bottom edge, outside the clear area and beside the stick, against the visual
 * viewport and the safe-area insets. Elsewhere it draws nothing of its own and its contents sit in
 * the page as before.
 */
export function createBottomStrip(doc: Document): HTMLElement {
  const strip = doc.createElement('div');
  strip.className = 'bottom-strip';
  return strip;
}

/**
 * Follows the viewport of `win` and keeps data-layout on its root element up to date, with the
 * visual viewport's bottom inset in the --vv-bottom custom property for the bottom strip and stick.
 */
export function createLayout(win: Window): LayoutUnit {
  const root = win.document.documentElement;
  const listeners: ((layout: Layout) => void)[] = [];
  let current = layoutFor(win.innerWidth, win.innerHeight);
  root.dataset.layout = current;
  let inset = -1;
  const place = () => {
    const vv = win.visualViewport;
    const next = vv === null || vv === undefined ? 0 : visualViewportInset(win.innerHeight, vv.offsetTop, vv.height);
    if (next === inset) return;
    inset = next;
    root.style.setProperty('--vv-bottom', `${next}px`);
  };
  place();
  const follow = () => {
    place();
    const next = layoutFor(win.innerWidth, win.innerHeight);
    if (next === current) return;
    current = next;
    root.dataset.layout = next;
    for (const listener of listeners) listener(next);
  };
  win.addEventListener('resize', follow);
  win.visualViewport?.addEventListener('resize', follow);
  win.visualViewport?.addEventListener('scroll', place);
  return {
    get current() {
      return current;
    },
    onChange(listener) {
      listeners.push(listener);
    },
  };
}
