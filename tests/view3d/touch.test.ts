// Touch controls for the 3D garage (R6): the on-screen stick's walking, what counts as a tap, which
// devices get touch controls, and the prompt's touch wording.
import { describe, expect, it } from 'vitest';
import { promptText } from '../../src/ui/overlay.ts';
import { WALK_SPEED, look, walk } from '../../src/view3d/camera.ts';
import { GARAGE, SPAWN } from '../../src/view3d/stations.ts';
import {
  DEAD_ZONE,
  STICK_RADIUS,
  TAP_MS,
  TAP_SLOP_PX,
  TOUCH_LOOK_SENSITIVITY,
  isTap,
  isTouchDevice,
  stickVector,
} from '../../src/view3d/input/touch.ts';

describe('the stick (R6)', () => {
  const r = STICK_RADIUS;
  const dead = DEAD_ZONE * r;

  it('walks nowhere at rest and inside the dead zone, on both sides of its edge', () => {
    expect(stickVector(0, 0, r)).toEqual({ move: { forward: 0, strafe: 0 }, speed: 0, knobX: 0, knobY: 0 });
    // Exactly on the dead zone's edge is still at rest; the knob follows the thumb all the same.
    expect(stickVector(0, -dead, r)).toEqual({ move: { forward: 0, strafe: 0 }, speed: 0, knobX: 0, knobY: -dead });
    const past = stickVector(0, -(dead + 1), r);
    expect(past.speed).toBeGreaterThan(0);
    expect(past.move).toEqual({ forward: 1, strafe: 0 });
    expect(past.speed).toBeCloseTo(1 / (r - dead), 10);
  });

  it('pushed up walks forward, down walks back, right strafes right and left strafes left, at full speed at the rim', () => {
    expect(stickVector(0, -r, r)).toEqual({ move: { forward: 1, strafe: 0 }, speed: 1, knobX: 0, knobY: -r });
    expect(stickVector(0, r, r)).toEqual({ move: { forward: -1, strafe: 0 }, speed: 1, knobX: 0, knobY: r });
    expect(stickVector(r, 0, r)).toEqual({ move: { forward: -0, strafe: 1 }, speed: 1, knobX: r, knobY: 0 });
    expect(stickVector(-r, 0, r)).toEqual({ move: { forward: -0, strafe: -1 }, speed: 1, knobX: -r, knobY: 0 });
  });

  it('scales speed between the dead zone and the rim, and holds the knob to the rim beyond it', () => {
    const half = stickVector(0, -(dead + (r - dead) / 2), r);
    expect(half.speed).toBeCloseTo(0.5, 10);
    const beyond = stickVector(3 * r, 4 * r, r);
    expect(beyond.speed).toBe(1);
    expect(beyond.move.strafe).toBeCloseTo(0.6, 10);
    expect(beyond.move.forward).toBeCloseTo(-0.8, 10);
    expect(beyond.knobX).toBeCloseTo(0.6 * r, 10);
    expect(beyond.knobY).toBeCloseTo(0.8 * r, 10);
    // At the rim exactly, the knob sits there and speed is full.
    const rim = stickVector(0.6 * r, 0.8 * r, r);
    expect(rim.speed).toBeCloseTo(1, 10);
    expect(rim.knobX).toBeCloseTo(0.6 * r, 10);
  });

  it('walks the player at the stick speed: half a push covers half the floor', () => {
    const full = walk(SPAWN, { forward: 1, strafe: 0 }, 500, GARAGE, WALK_SPEED * 1);
    const half = walk(SPAWN, { forward: 1, strafe: 0 }, 500, GARAGE, WALK_SPEED * 0.5);
    const d = (p: { x: number; z: number }) => Math.hypot(p.x - SPAWN.x, p.z - SPAWN.z);
    expect(d(full)).toBeCloseTo(0.9, 6);
    expect(d(half)).toBeCloseTo(0.45, 6);
  });
});

describe('a tap (R6)', () => {
  it('is a touch that barely moves and lets go quickly; a drag or a long press is not', () => {
    expect(isTap(0, 0, 0)).toBe(true);
    expect(isTap(TAP_SLOP_PX, 0, TAP_MS)).toBe(true);
    expect(isTap(0, TAP_SLOP_PX + 0.5, 100)).toBe(false);
    expect(isTap(6, 8, 100)).toBe(true); // 10 px away
    expect(isTap(6, 8.1, 100)).toBe(false);
    expect(isTap(0, 0, TAP_MS + 1)).toBe(false);
  });
});

describe('drag-to-look (R6)', () => {
  it('turns the view by its own sensitivity: dragging right turns right, dragging up looks up', () => {
    const p = look(SPAWN, 100, -50, TOUCH_LOOK_SENSITIVITY);
    expect(p.yaw).toBeCloseTo(SPAWN.yaw - 100 * TOUCH_LOOK_SENSITIVITY, 10);
    expect(p.pitch).toBeCloseTo(SPAWN.pitch + 50 * TOUCH_LOOK_SENSITIVITY, 10);
    // A drag across a phone's width (about 400 px) turns well over a right angle.
    expect(400 * TOUCH_LOOK_SENSITIVITY).toBeGreaterThan(Math.PI / 2);
  });
});

describe('which devices get touch controls (R6)', () => {
  const win = (maxTouchPoints: number, coarse: boolean) => ({
    navigator: { maxTouchPoints },
    matchMedia: (q: string) => ({ matches: q === '(any-pointer: coarse)' && coarse }),
  });

  it('a device with a touch screen or a coarse pointer does; a mouse-only desktop does not', () => {
    expect(isTouchDevice(win(0, false))).toBe(false);
    expect(isTouchDevice(win(1, false))).toBe(true);
    expect(isTouchDevice(win(5, false))).toBe(true);
    expect(isTouchDevice(win(0, true))).toBe(true);
  });
});

describe('the 3D prompt on a touch device (R6)', () => {
  const free = { locked: false, inView: null, hasWork: false, panel: null, touch: true };

  it('names the stick, dragging and tapping, never keys or the mouse', () => {
    expect(promptText(free)).toBe('Drag to look around and walk with the stick, or tap a station to go to it.');
    expect(promptText({ ...free, inView: 'Disputes', hasWork: true })).toBe('Disputes: tap it to open it.');
    expect(promptText({ ...free, inView: 'Merchant applications' })).toBe('Merchant applications: no work here yet.');
    expect(promptText({ ...free, panel: 'Settlement', inView: 'Disputes', hasWork: true })).toBe('Settlement is open. Close it, or tap the view, to walk again.');
  });

  it('keeps the keyboard and mouse wording where touch is off', () => {
    expect(promptText({ ...free, touch: false })).toBe('Click the view to look around. Walk with WASD or the arrow keys, or press 1 to 4 to go to a station.');
    expect(promptText({ ...free, touch: false, inView: 'Disputes', hasWork: true })).toBe('Disputes: press E or click to open it.');
  });
});
