// Desktop controls for the 3D garage (R5, R7, R8). WASD or the arrow keys walk; a click on the view
// captures the pointer, and the mouse then looks around; E, or a click while captured, works the
// station in view; a click on a station while the pointer is free goes straight to it; number keys
// 1 to 5 go to the stations in list order. Esc releases the pointer and pauses: the shell's Esc
// handler opens the pause menu, and if the browser swallowed the key to end pointer lock itself,
// `unexpectedUnlock` does instead. While a panel is open, keys are that panel's shortcuts (A
// approve, D decline) and nothing here walks.

import { STATIONS } from '../../ui/stations.ts';
import type { Move } from '../camera.ts';
import type { StationId } from '../stations.ts';

/** Physical keys (KeyboardEvent.code), so walking works the same on any keyboard layout. */
export const MOVE_KEYS: Readonly<Record<string, Move>> = Object.freeze({
  KeyW: { forward: 1, strafe: 0 },
  ArrowUp: { forward: 1, strafe: 0 },
  KeyS: { forward: -1, strafe: 0 },
  ArrowDown: { forward: -1, strafe: 0 },
  KeyA: { forward: 0, strafe: -1 },
  ArrowLeft: { forward: 0, strafe: -1 },
  KeyD: { forward: 0, strafe: 1 },
  ArrowRight: { forward: 0, strafe: 1 },
});

/** Digit1 is the first station listed, and so on. */
export const DIGIT_STATION: Readonly<Record<string, StationId>> = Object.freeze(
  Object.fromEntries(STATIONS.map((s, i) => [`Digit${i + 1}`, s.id])),
);

const sign = (v: number) => Math.sign(v);

/** What the held keys add up to: opposite keys cancel, and two keys for one way count once. */
export function movement(held: ReadonlySet<string>): Move {
  let forward = 0;
  let strafe = 0;
  const seen = new Set<string>();
  for (const code of held) {
    const m = MOVE_KEYS[code];
    if (m === undefined) continue;
    const key = `${m.forward},${m.strafe}`;
    if (seen.has(key)) continue;
    seen.add(key);
    forward += m.forward;
    strafe += m.strafe;
  }
  return { forward: sign(forward), strafe: sign(strafe) };
}

/** The station a number key picks, on the top row or the number pad, or null. */
export function stationForKey(code: string): StationId | null {
  return DIGIT_STATION[code.replace(/^Numpad/, 'Digit')] ?? null;
}

export interface InputHooks {
  /** The view is live: in play, and nothing holds game time. */
  active(): boolean;
  /** A panel is open, so keys are its shortcuts (R8). */
  panelOpen(): boolean;
  look(dx: number, dy: number): void;
  /** E, or a click while the pointer is captured: work the station in view, if any. */
  interact(): void;
  pick(id: StationId): void;
  /** A click with the pointer free; returns whether it landed on a station (and went there). */
  clickAt(clientX: number, clientY: number): boolean;
  /** Just before a click captures the pointer: back to walking. */
  beforeCapture(): void;
  /** The pointer was released by the browser, not by the game: Esc during pointer lock. */
  unexpectedUnlock(): void;
  lockChanged(locked: boolean): void;
}

function isTyping(target: EventTarget | null): boolean {
  if (typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export class KeyboardMouse {
  private readonly held = new Set<string>();
  private readonly doc: Document;
  private readonly canvas: HTMLCanvasElement;
  private readonly hooks: InputHooks;
  private releasing = false;
  private readonly controller = new AbortController();

  constructor(doc: Document, canvas: HTMLCanvasElement, hooks: InputHooks) {
    this.doc = doc;
    this.canvas = canvas;
    this.hooks = hooks;
    const signal = this.controller.signal;
    doc.addEventListener('keydown', (e) => this.keydown(e), { signal });
    doc.addEventListener('keyup', (e) => this.held.delete(e.code), { signal });
    doc.defaultView?.addEventListener('blur', () => this.clear(), { signal });
    doc.addEventListener('mousemove', (e) => {
      if (this.locked && hooks.active()) hooks.look(e.movementX, e.movementY);
    }, { signal });
    canvas.addEventListener('click', (e) => this.click(e), { signal });
    doc.addEventListener('pointerlockchange', () => {
      const locked = this.locked;
      if (!locked) {
        const expected = this.releasing;
        this.releasing = false;
        if (!expected) hooks.unexpectedUnlock();
      }
      hooks.lockChanged(locked);
    }, { signal });
  }

  get locked(): boolean {
    return this.doc.pointerLockElement === this.canvas;
  }

  /** The way the held keys walk; nothing while a panel has the keys or the view is not live. */
  get move(): Move {
    if (!this.hooks.active() || this.hooks.panelOpen()) return { forward: 0, strafe: 0 };
    return movement(this.held);
  }

  /** Lets the pointer go, as the game's own choice (a panel opened, or the menu). */
  releasePointer(): void {
    if (!this.locked) return;
    this.releasing = true;
    this.doc.exitPointerLock();
  }

  /** Forgets held keys, so a key let go while a panel or the menu had focus does not keep walking. */
  clear(): void {
    this.held.clear();
  }

  dispose(): void {
    this.controller.abort();
    this.releasePointer();
  }

  private blocked(e: KeyboardEvent): boolean {
    return (
      !this.hooks.active() ||
      e.defaultPrevented ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      isTyping(e.target) ||
      this.doc.querySelector('dialog[open]') !== null
    );
  }

  private keydown(e: KeyboardEvent): void {
    if (this.blocked(e)) return;
    const station = stationForKey(e.code);
    if (station !== null) {
      e.preventDefault();
      this.hooks.pick(station);
      return;
    }
    // A panel is open: its shortcuts have the keys, and walking waits (R8).
    if (this.hooks.panelOpen()) return;
    if (MOVE_KEYS[e.code] !== undefined) {
      // Arrow keys would otherwise scroll the page.
      e.preventDefault();
      this.held.add(e.code);
      return;
    }
    if (e.code === 'KeyE' && !e.repeat) {
      e.preventDefault();
      this.hooks.interact();
    }
  }

  private click(e: MouseEvent): void {
    if (!this.hooks.active() || e.button !== 0) return;
    // A tap's click: the touch controls have already handled it as a tap (R6).
    const pointerType = (e as Partial<PointerEvent>).pointerType;
    if (pointerType === 'touch' || pointerType === 'pen') return;
    if (this.locked) {
      this.hooks.interact();
      return;
    }
    if (this.hooks.clickAt(e.clientX, e.clientY)) return;
    this.hooks.beforeCapture();
    try {
      // A promise in current browsers, undefined in older ones; a refusal leaves the pointer free.
      const result = this.canvas.requestPointerLock() as unknown;
      if (result instanceof Promise) result.catch(() => undefined);
    } catch {
      // No pointer lock here: the player can still walk and use the number keys and the list.
    }
  }
}
