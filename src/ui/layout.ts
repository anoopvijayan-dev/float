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

/** A box's top and bottom edges, in CSS px down the viewport. */
export interface Edges {
  readonly top: number;
  readonly bottom: number;
}

/**
 * Which of `boxes`, in document order, is at the top of what the player sees from `line` down: the
 * first that ends below the line; -1 when all end at or above it.
 */
export function firstBelow(boxes: readonly Edges[], line: number): number {
  return boxes.findIndex((b) => b.bottom > line);
}

/**
 * How far to scroll, in CSS px (down is positive), to put a box whose top is now at `top` back at
 * `offset` below the top of the visible part of its scroll container, which is now at `visibleTop`.
 */
export function restoreDelta(top: number, visibleTop: number, offset: number): number {
  return top - visibleTop - offset;
}

/**
 * How far to scroll, in CSS px (down is positive), the least distance that brings `box` wholly into
 * `view`, or as much of it as fits from its top when it is taller; 0 when it is already wholly in.
 */
export function revealDelta(box: Edges, view: Edges): number {
  if (box.top < view.top) return box.top - view.top;
  if (box.bottom > view.bottom) return Math.min(box.bottom - view.bottom, box.top - view.top);
  return 0;
}

export interface LayoutOptions {
  /** The station panel (or book, or sheet) the player has open, if any. */
  openPanel?(): HTMLElement | null;
  /** The bottom edge of what is fixed over the top of the page (the slim bar), in CSS px; 0 for none. */
  topCover?(): number;
}

/**
 * Keeps the open panel where the player left it through a change of viewport (R88): the element at
 * the top of what they see of it, at the same distance below the top, and the control with keyboard
 * focus in view. It notes the place whenever the player scrolls or moves focus, and puts it back
 * after each resize, whichever element scrolls the panel in the new layout (the panel itself as a
 * sheet, or the page in the 2D desk).
 */
function createPlaceKeeper(win: Window, options: LayoutOptions) {
  const doc = win.document;
  const shown = (el: Element) => el.getClientRects().length > 0;
  const scrollerOf = (panel: HTMLElement): HTMLElement => {
    for (let el: HTMLElement | null = panel; el !== null && el !== doc.body; el = el.parentElement) {
      if (/(auto|scroll)/.test(win.getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight) return el;
    }
    return (doc.scrollingElement as HTMLElement | null) ?? doc.documentElement;
  };
  const viewOf = (scroller: HTMLElement): Edges => {
    const page = scroller === doc.scrollingElement || scroller === doc.documentElement;
    const box = page ? { top: 0, bottom: win.innerHeight } : scroller.getBoundingClientRect();
    return { top: Math.max(box.top, options.topCover?.() ?? 0, 0), bottom: Math.min(box.bottom, win.innerHeight) };
  };
  // The deepest element of the panel across the top line, or the first one starting below it. Stuck
  // and fixed elements (a sheet's Close) stay put as the panel scrolls, so they mark no place.
  // The scroll container's own box stays put as it scrolls, so the search starts inside it.
  const anchorIn = (panel: HTMLElement, scroller: HTMLElement, line: number): HTMLElement => {
    let el = panel;
    for (;;) {
      if (el !== scroller && el.getBoundingClientRect().top >= line) return el;
      const children = [...el.children].filter((c): c is HTMLElement => c instanceof HTMLElement && shown(c) && !/^(sticky|fixed)$/.test(win.getComputedStyle(c).position));
      const next = firstBelow(
        children.map((c) => c.getBoundingClientRect()),
        line,
      );
      if (next < 0) return el;
      el = children[next];
    }
  };
  // The viewport the place was noted in. A scroll the browser makes as it reflows the panel for a
  // new viewport can reach `note` before the resize reaches `restore`; noted then, the place would
  // already be lost, so a note in a viewport that has changed puts the place back first.
  const size = () => `${win.innerWidth}×${win.innerHeight}×${win.visualViewport?.height ?? ''}`;
  let place: { panel: HTMLElement; anchor: HTMLElement; offset: number; size: string } | null = null;
  const record = () => {
    const panel = options.openPanel?.() ?? null;
    if (panel === null || !shown(panel)) {
      place = null;
      return;
    }
    const scroller = scrollerOf(panel);
    const view = viewOf(scroller);
    const anchor = anchorIn(panel, scroller, view.top);
    place = { panel, anchor, offset: anchor.getBoundingClientRect().top - view.top, size: size() };
  };
  const scrollBy = (scroller: HTMLElement, delta: number) => {
    if (Math.abs(delta) < 0.5) return;
    if (scroller === doc.scrollingElement || scroller === doc.documentElement) win.scrollBy(0, delta);
    else scroller.scrollTop += delta;
  };
  // Where the keeper itself last left the scroll. A viewport too tall for the page to scroll the place
  // back to the top stops short (the page ends first); the place stays as the player left it, for the
  // next viewport to put back, and the scroll that stopping short makes is not a new place.
  let settled: { scroller: HTMLElement; top: number } | null = null;
  const restore = () => {
    const panel = options.openPanel?.() ?? null;
    if (place !== null && panel === place.panel && shown(panel) && panel.contains(place.anchor)) {
      const scroller = scrollerOf(panel);
      scrollBy(scroller, restoreDelta(place.anchor.getBoundingClientRect().top, viewOf(scroller).top, place.offset));
      // Keyboard focus stays where it was, and in view: the new layout may have reflowed it out.
      const focused = doc.activeElement;
      if (focused instanceof HTMLElement && panel.contains(focused) && shown(focused)) scrollBy(scroller, revealDelta(focused.getBoundingClientRect(), viewOf(scroller)));
      place = { ...place, size: size() };
      settled = { scroller, top: scroller.scrollTop };
      return;
    }
    settled = null;
    record();
  };
  const note = () => {
    if (place !== null && place.size !== size()) return restore();
    const panel = options.openPanel?.() ?? null;
    if (settled !== null && panel !== null && panel === place?.panel && scrollerOf(panel) === settled.scroller && Math.abs(settled.scroller.scrollTop - settled.top) < 1) return;
    settled = null;
    record();
  };
  doc.addEventListener('scroll', note, { capture: true, passive: true });
  doc.addEventListener('focusin', note);
  return { restore };
}

/**
 * Follows the viewport of `win` and keeps data-layout on its root element up to date, with the
 * visual viewport's bottom inset in the --vv-bottom custom property for the bottom strip and stick.
 * With `options`, it also keeps the open panel's place through each change (R88).
 */
export function createLayout(win: Window, options: LayoutOptions = {}): LayoutUnit {
  const root = win.document.documentElement;
  const listeners: ((layout: Layout) => void)[] = [];
  const keeper = createPlaceKeeper(win, options);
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
    if (next !== current) {
      current = next;
      root.dataset.layout = next;
      for (const listener of listeners) listener(next);
    }
    // A rotation within the compact layout reflows the open panel as much as a switch does.
    keeper.restore();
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
