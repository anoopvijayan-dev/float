// Head bob and camera shake (R11): the bob follows the distance walked and stops, level, the frame
// the player stops; a shake is set off by money going wrong and dies away; with reduced motion neither moves
// the camera at all. The camera's eye is the pose plus this offset.
import { describe, expect, it } from 'vitest';
import type { SimEvent } from '../../src/sim/core.ts';
import { EYE_HEIGHT, PITCH_LIMIT, eye, type Pose } from '../../src/view3d/camera.ts';
import {
  BOB_HEIGHT,
  BOB_ROLL,
  CameraMotion,
  NO_OFFSET,
  SHAKE_DECAY_PER_S,
  SHAKE_MAX,
  SHAKE_STRENGTH,
  STRIDE,
  shakeFor,
} from '../../src/view3d/motion.ts';

const still = (m: CameraMotion) => expect(m.offset).toEqual(NO_OFFSET);

describe('the numbers', () => {
  it('bobs 3 cm and rolls 0.006 rad over a 0.7 m stride', () => {
    expect([BOB_HEIGHT, BOB_ROLL, STRIDE]).toEqual([0.03, 0.006, 0.7]);
  });

  it('shakes at most 0.03 rad of yaw and pitch and 0.04 of roll, dying away at 1.5 a second', () => {
    expect(SHAKE_MAX).toEqual({ yaw: 0.03, pitch: 0.03, roll: 0.04 });
    expect(SHAKE_DECAY_PER_S).toBe(1.5);
  });
});

describe('head bob', () => {
  it('is still before any walking', () => {
    const m = new CameraMotion();
    m.update(16, 0, false);
    still(m);
    expect(m.moving).toBe(false);
  });

  it('dips the eye by the full bob height half a stride in, and rolls to one side', () => {
    const m = new CameraMotion();
    m.update(16, STRIDE / 2, false);
    expect(m.offset.y).toBeCloseTo(-BOB_HEIGHT, 12);
    expect(m.offset.roll).toBeCloseTo(BOB_ROLL, 12);
    expect(m.offset.yaw).toBe(0);
    expect(m.offset.pitch).toBe(0);
    expect(m.moving).toBe(true);
  });

  it('comes back level at each full stride, and rolls the other way on the next step', () => {
    const m = new CameraMotion();
    m.update(16, STRIDE, false);
    expect(m.offset.y).toBeCloseTo(0, 12);
    m.update(16, STRIDE / 2, false);
    expect(m.offset.y).toBeCloseTo(-BOB_HEIGHT, 12);
    expect(m.offset.roll).toBeCloseTo(-BOB_ROLL, 12);
  });

  it('follows distance, not time: the same walk in more frames bobs the same', () => {
    const a = new CameraMotion();
    const b = new CameraMotion();
    a.update(100, 0.3, false);
    for (let i = 0; i < 10; i++) b.update(10, 0.03, false);
    expect(b.offset.y).toBeCloseTo(a.offset.y, 12);
    expect(b.offset.roll).toBeCloseTo(a.offset.roll, 12);
  });

  it('is level again the frame the player stops, so a still player sees a still view', () => {
    const m = new CameraMotion();
    m.update(16, STRIDE / 2, false);
    expect(m.moving).toBe(true);
    m.update(16, 0, false);
    still(m);
    expect(m.moving).toBe(false);
    m.update(500, 0, false);
    still(m);
  });

  it('bobs on the smallest step taken', () => {
    const m = new CameraMotion();
    m.update(16, 1e-6, false);
    expect(m.moving).toBe(true);
    expect(m.offset.y).toBeLessThan(0);
    expect(m.offset.roll).toBeGreaterThan(0);
  });

  it('starts the next walk from level, not where the last one stopped', () => {
    const m = new CameraMotion();
    m.update(16, STRIDE / 3, false);
    m.update(16, 0, false);
    m.update(16, STRIDE / 4, false);
    expect(m.offset.y).toBeCloseTo(-BOB_HEIGHT / 2, 12);
    expect(m.offset.roll).toBeCloseTo(BOB_ROLL * Math.SQRT1_2, 12);
  });

  it('is off with reduced motion, and turning it on mid-step levels the eye at once', () => {
    const m = new CameraMotion();
    m.update(16, STRIDE / 2, true);
    still(m);
    expect(m.moving).toBe(false);
    m.update(16, STRIDE / 2, false);
    expect(m.offset.y).not.toBe(0);
    m.update(16, STRIDE / 2, true);
    still(m);
  });
});

describe('camera shake', () => {
  it('turns money going wrong into a shake, and nothing else', () => {
    expect(SHAKE_STRENGTH).toEqual({ chargebackArrived: 0.4, chargebackLostByDefault: 0.6, runEnded: 1 });
    const cases: [SimEvent, number][] = [
      [{ type: 'chargebackLostByDefault', chargebackId: 'c1', heldBy: 'player', deadlineDay: 3 }, 0.6],
      [{ type: 'runEnded', cause: 'cashShortfall', day: 3, minute: 0 }, 1],
      [{ type: 'chargebackArrived' } as unknown as SimEvent, 0.4],
      [{ type: 'dayStarted', day: 2 }, 0],
      [{ type: 'chargebackLost', chargebackId: 'c1' }, 0],
    ];
    for (const [event, strength] of cases) expect(shakeFor(event)).toBe(strength);
  });

  it('moves the view by the square of the shake, at most the limits', () => {
    const m = new CameraMotion();
    m.shake(1);
    for (let t = 0; t < 400; t += 1) {
      m.update(1, 0, false);
      const o = m.offset;
      expect(Math.abs(o.yaw)).toBeLessThanOrEqual(SHAKE_MAX.yaw);
      expect(Math.abs(o.pitch)).toBeLessThanOrEqual(SHAKE_MAX.pitch);
      expect(Math.abs(o.roll)).toBeLessThanOrEqual(SHAKE_MAX.roll);
      expect(o.y).toBe(0);
    }
  });

  it('actually moves the view, and more for a bigger shake', () => {
    const peak = (strength: number) => {
      const m = new CameraMotion();
      m.shake(strength);
      let most = 0;
      for (let t = 0; t < 100; t++) {
        m.update(1, 0, false);
        most = Math.max(most, Math.abs(m.offset.yaw), Math.abs(m.offset.pitch), Math.abs(m.offset.roll));
      }
      return most;
    };
    expect(peak(1)).toBeGreaterThan(0.02);
    expect(peak(0.4)).toBeGreaterThan(0);
    expect(peak(0.4)).toBeLessThan(peak(1) * 0.3);
  });

  it('dies away at 1.5 a second: a full shake is gone after 2/3 s and still there just before', () => {
    const m = new CameraMotion();
    m.shake(1);
    expect(m.moving).toBe(true);
    m.update(666, 0, false);
    expect(m.trauma).toBeCloseTo(1 - 0.666 * SHAKE_DECAY_PER_S, 12);
    expect(m.moving).toBe(true);
    m.update(1, 0, false);
    expect(m.trauma).toBe(0);
    still(m);
    expect(m.moving).toBe(false);
  });

  it('adds shakes together up to a full one', () => {
    const m = new CameraMotion();
    m.shake(0.4);
    m.shake(0.4);
    expect(m.trauma).toBeCloseTo(0.8, 12);
    m.shake(0.4);
    expect(m.trauma).toBe(1);
  });

  it('ignores a shake of nothing, a negative one or nonsense', () => {
    const m = new CameraMotion();
    m.shake(0);
    m.shake(-1);
    m.shake(Number.NaN);
    expect(m.trauma).toBe(0);
    expect(m.moving).toBe(false);
  });

  it('never shakes with reduced motion, and reduced motion stops one under way', () => {
    const m = new CameraMotion();
    m.shake(1);
    m.update(10, 0, true);
    still(m);
    expect(m.trauma).toBe(0);
    m.shake(1, true);
    expect(m.trauma).toBe(0);
    m.update(10, 0, false);
    still(m);
  });
});

describe('while the 3D view is not running (paused, or the 2D desk)', () => {
  it('stopping drops the bob and any shake under way, so the view is level when it is next drawn', () => {
    const m = new CameraMotion();
    m.shake(1);
    m.update(50, 0.2, false);
    expect(m.moving).toBe(true);
    expect(m.offset).not.toEqual(NO_OFFSET);
    m.setRunning(false);
    still(m);
    expect(m.trauma).toBe(0);
    expect(m.moving).toBe(false);
  });

  it('ignores shakes for events that happen while it is stopped, and takes them again once running', () => {
    const m = new CameraMotion();
    m.setRunning(false);
    m.shake(0.4);
    m.shake(1);
    expect(m.trauma).toBe(0);
    m.setRunning(true);
    // Running again: the stale event did not queue, so the first frame is level.
    m.update(16, 0, false);
    still(m);
    m.shake(0.4);
    expect(m.trauma).toBe(0.4);
  });

  it('starts running', () => {
    const m = new CameraMotion();
    m.shake(0.6);
    expect(m.trauma).toBe(0.6);
  });
});

describe('the eye', () => {
  const pose: Pose = { x: 1, z: -2, yaw: 0.5, pitch: 0.2 };

  it('is the pose at eye height with no offset', () => {
    expect(eye(pose, NO_OFFSET)).toEqual({ x: 1, y: EYE_HEIGHT, z: -2, yaw: 0.5, pitch: 0.2, roll: 0 });
  });

  it('adds the offset, keeping the pitch inside the limit', () => {
    const e = eye(pose, { y: -0.03, yaw: 0.01, pitch: 0.02, roll: 0.004 });
    expect(e.y).toBeCloseTo(EYE_HEIGHT - 0.03, 12);
    expect(e.yaw).toBeCloseTo(0.51, 12);
    expect(e.pitch).toBeCloseTo(0.22, 12);
    expect(e.roll).toBe(0.004);
    expect(eye({ ...pose, pitch: PITCH_LIMIT }, { ...NO_OFFSET, pitch: 0.03 }).pitch).toBe(PITCH_LIMIT);
    expect(eye({ ...pose, pitch: -PITCH_LIMIT }, { ...NO_OFFSET, pitch: -0.03 }).pitch).toBe(-PITCH_LIMIT);
  });
});
