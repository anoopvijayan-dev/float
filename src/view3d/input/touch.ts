// Touch controls for the 3D garage (R6, R7). On a touch device an on-screen stick walks: pushed
// up walks forward, sideways strafes, and how far it is pushed sets the speed. A drag anywhere else
// on the view looks around, and a tap on a station goes there and opens its panel; a tap away from
// any station closes an open panel, as a click does on a desktop. The stick hides while a panel is
// open, so it never covers the panel's controls. Keyboard and mouse keep working alongside.

import type { Move } from '../camera.ts';

/** How far the knob travels from the stick's centre, in CSS px. */
export const STICK_RADIUS = 48;
/** The share of the radius, from the centre, that does not walk, so a resting thumb stays still. */
export const DEAD_ZONE = 0.2;
/** Radians per CSS px dragged: a drag across a phone turns about a right angle and a half. */
export const TOUCH_LOOK_SENSITIVITY = 0.006;
/** A touch that moves no further than this, in CSS px, and lets go within TAP_MS, is a tap. */
export const TAP_SLOP_PX = 10;
export const TAP_MS = 500;

export interface StickVector {
  /** The way to walk, as a unit direction; nothing inside the dead zone. */
  readonly move: Move;
  /** 0 at the dead zone's edge, 1 at the rim and beyond. */
  readonly speed: number;
  /** Where the knob is drawn, offset from the centre and held inside the rim. */
  readonly knobX: number;
  readonly knobY: number;
}

/** What the stick does with the thumb at (dx, dy) CSS px from its centre (y grows downwards). */
export function stickVector(dx: number, dy: number, radius: number = STICK_RADIUS): StickVector {
  const length = Math.hypot(dx, dy);
  const reach = Math.min(length, radius);
  const knobX = length === 0 ? 0 : (dx / length) * reach;
  const knobY = length === 0 ? 0 : (dy / length) * reach;
  const dead = DEAD_ZONE * radius;
  if (length <= dead) return { move: { forward: 0, strafe: 0 }, speed: 0, knobX, knobY };
  return {
    move: { forward: -dy / length, strafe: dx / length },
    speed: (reach - dead) / (radius - dead),
    knobX,
    knobY,
  };
}

/** Whether a touch that ended (dx, dy) CSS px from where it began, after `ms`, was a tap. */
export function isTap(dx: number, dy: number, ms: number): boolean {
  return Math.hypot(dx, dy) <= TAP_SLOP_PX && ms <= TAP_MS;
}

interface TouchWindow {
  readonly navigator: { readonly maxTouchPoints: number };
  matchMedia(query: string): { readonly matches: boolean };
}

/** A device with a touch screen, or whose pointer is a finger, gets the touch controls. */
export function isTouchDevice(win: TouchWindow): boolean {
  return win.navigator.maxTouchPoints > 0 || win.matchMedia('(any-pointer: coarse)').matches;
}

export interface TouchHooks {
  /** The view is live: in play, and nothing holds game time. */
  active(): boolean;
  /** A panel is open over the view, so the stick is put away. */
  panelOpen(): boolean;
  look(dx: number, dy: number): void;
  /** A tap on the view at these client coordinates. */
  tap(clientX: number, clientY: number): void;
}

const isFinger = (e: PointerEvent) => e.pointerType !== 'mouse';

interface Drag {
  readonly id: number;
  readonly startX: number;
  readonly startY: number;
  readonly startAt: number;
  lastX: number;
  lastY: number;
  /** The furthest it has strayed from the start, so a drag that comes back is not a tap. */
  far: number;
}

export class TouchControls {
  /** The stick, to be placed over the view. */
  readonly element: HTMLElement;
  private readonly knob: HTMLElement;
  private readonly hooks: TouchHooks;
  private readonly controller = new AbortController();
  private stickId: number | null = null;
  private vector: StickVector = stickVector(0, 0);
  private drag: Drag | null = null;

  constructor(doc: Document, canvas: HTMLCanvasElement, hooks: TouchHooks) {
    this.hooks = hooks;
    const signal = this.controller.signal;
    this.element = doc.createElement('div');
    this.element.className = 'stick';
    this.element.setAttribute('role', 'group');
    this.element.setAttribute('aria-label', 'Walk stick');
    this.knob = doc.createElement('div');
    this.knob.className = 'knob';
    this.element.append(this.knob);
    this.element.hidden = true;

    const stick = this.element;
    stick.addEventListener('pointerdown', (e) => {
      if (this.stickId !== null || !hooks.active()) return;
      e.preventDefault();
      this.stickId = e.pointerId;
      try {
        stick.setPointerCapture(e.pointerId);
      } catch {
        // A synthetic or already-ended pointer cannot be captured; its moves still reach the stick.
      }
      this.steer(e);
    }, { signal });
    stick.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.stickId) this.steer(e);
    }, { signal });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      stick.addEventListener(type, (e) => {
        if (e.pointerId === this.stickId) this.releaseStick();
      }, { signal });
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (!isFinger(e) || this.drag !== null || !hooks.active()) return;
      this.drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, startAt: e.timeStamp, lastX: e.clientX, lastY: e.clientY, far: 0 };
    }, { signal });
    canvas.addEventListener('pointermove', (e) => {
      const drag = this.drag;
      if (drag === null || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY));
      if (hooks.active() && (dx !== 0 || dy !== 0)) hooks.look(dx, dy);
    }, { signal });
    canvas.addEventListener('pointerup', (e) => {
      const drag = this.drag;
      if (drag === null || e.pointerId !== drag.id) return;
      this.drag = null;
      const far = Math.max(drag.far, Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY));
      if (hooks.active() && isTap(far, 0, e.timeStamp - drag.startAt)) hooks.tap(e.clientX, e.clientY);
    }, { signal });
    canvas.addEventListener('pointercancel', (e) => {
      if (this.drag !== null && e.pointerId === this.drag.id) this.drag = null;
    }, { signal });
    // The browser's own click after a tap would be taken for a mouse click on the view.
    canvas.addEventListener('touchend', (e) => {
      if (e.cancelable) e.preventDefault();
    }, { signal, passive: false });
  }

  /** The way the stick walks now, and how fast (0 to 1); nothing while it is put away. */
  get walking(): { readonly move: Move; readonly speed: number } {
    if (this.element.hidden) return { move: { forward: 0, strafe: 0 }, speed: 0 };
    return this.vector;
  }

  /** Shows the stick while the view is live and no panel is open; otherwise puts it away. */
  sync(): void {
    const shown = this.hooks.active() && !this.hooks.panelOpen();
    if (!shown) this.clear();
    if (this.element.hidden === shown) this.element.hidden = !shown;
  }

  /** Lets go of the stick and any drag, so nothing keeps walking or looking. */
  clear(): void {
    this.releaseStick();
    this.drag = null;
  }

  dispose(): void {
    this.controller.abort();
  }

  private steer(e: PointerEvent): void {
    const rect = this.element.getBoundingClientRect();
    this.vector = stickVector(e.clientX - (rect.left + rect.width / 2), e.clientY - (rect.top + rect.height / 2));
    this.knob.style.transform = `translate(${this.vector.knobX}px, ${this.vector.knobY}px)`;
  }

  private releaseStick(): void {
    this.stickId = null;
    this.vector = stickVector(0, 0);
    this.knob.style.transform = '';
  }
}
