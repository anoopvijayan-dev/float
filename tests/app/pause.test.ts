import { describe, expect, it } from 'vitest';
import { PAUSE_REASONS, PauseController, pauseLabel } from '../../src/app/pause.ts';

function setup(initial: Parameters<typeof PauseController.prototype.hold>[0][] = []) {
  const changes: boolean[] = [];
  const pause = new PauseController((running) => changes.push(running), initial);
  return { pause, changes };
}

describe('pause rules (R16)', () => {
  it('knows every reason game time stops', () => {
    expect(PAUSE_REASONS).toEqual(['title', 'menu', 'hidden', 'tutorial', 'hiring', 'rules', 'report']);
  });

  it('runs when nothing holds it', () => {
    const { pause, changes } = setup();
    expect(pause.running).toBe(true);
    expect(pause.reasons).toEqual([]);
    expect(changes).toEqual([]);
  });

  it('starts held by its initial reasons and does not report them as a change', () => {
    const { pause, changes } = setup(['title']);
    expect(pause.running).toBe(false);
    expect(pause.isHeld('title')).toBe(true);
    expect(pause.isHeld('menu')).toBe(false);
    expect(changes).toEqual([]);
  });

  it('stops for any one reason and runs again only when every reason is released', () => {
    const { pause, changes } = setup();
    pause.hold('menu');
    expect(pause.running).toBe(false);
    pause.hold('hidden');
    pause.release('menu');
    expect(pause.running).toBe(false);
    expect(pause.reasons).toEqual(['hidden']);
    pause.release('hidden');
    expect(pause.running).toBe(true);
    expect(changes).toEqual([false, true]);
  });

  it('stops for each modal: a menu, a tutorial prompt, the hiring screen, the rules builder and the first-review report', () => {
    for (const reason of ['menu', 'tutorial', 'hiring', 'rules', 'report'] as const) {
      const { pause, changes } = setup();
      pause.hold(reason);
      expect(pause.running, reason).toBe(false);
      pause.release(reason);
      expect(changes, reason).toEqual([false, true]);
    }
  });

  it('keeps a tutorial prompt holding time after a menu over it closes', () => {
    const { pause } = setup();
    pause.hold('tutorial');
    pause.hold('menu');
    pause.release('menu');
    expect(pause.running).toBe(false);
    expect(pause.reasons).toEqual(['tutorial']);
  });

  it('holds each reason once: a second hold needs only one release', () => {
    const { pause, changes } = setup();
    pause.hold('menu');
    pause.hold('menu');
    pause.release('menu');
    expect(pause.running).toBe(true);
    expect(changes).toEqual([false, true]);
  });

  it('ignores releasing a reason that is not held', () => {
    const { pause, changes } = setup();
    pause.release('hidden');
    expect(pause.running).toBe(true);
    expect(changes).toEqual([]);
  });

  it('lists the reasons in a fixed order, whatever order they were held in', () => {
    const { pause } = setup();
    pause.hold('rules');
    pause.hold('title');
    pause.hold('hidden');
    expect(pause.reasons).toEqual(['title', 'hidden', 'rules']);
  });

  it('refuses a reason it does not know', () => {
    const { pause } = setup();
    expect(() => pause.hold('nap' as never)).toThrow(RangeError);
    expect(() => pause.release('nap' as never)).toThrow(RangeError);
    expect(() => new PauseController(() => {}, ['nap' as never])).toThrow(RangeError);
  });

  it('says why time is stopped', () => {
    const { pause } = setup();
    expect(pauseLabel(pause)).toBe('Running');
    pause.hold('hidden');
    expect(pauseLabel(pause)).toBe('Paused: page hidden');
    pause.hold('menu');
    expect(pauseLabel(pause)).toBe('Paused: menu open, page hidden');
  });
});

describe('the world while game time is held (R16, R85)', () => {
  it('stays live while only a tutorial prompt holds game time, so the player can still walk and look', () => {
    const { pause } = setup();
    expect(pause.worldLive).toBe(true);
    pause.hold('tutorial');
    expect(pause.running).toBe(false);
    expect(pause.worldLive).toBe(true);
    pause.release('tutorial');
    expect(pause.worldLive).toBe(true);
  });

  it('stops for every other reason, alone or beside a tutorial prompt', () => {
    for (const reason of PAUSE_REASONS.filter((r) => r !== 'tutorial')) {
      const { pause } = setup();
      pause.hold(reason);
      expect(pause.worldLive, reason).toBe(false);
      pause.hold('tutorial');
      expect(pause.worldLive, reason).toBe(false);
      pause.release(reason);
      expect(pause.worldLive, reason).toBe(true);
    }
  });

  it('starts stopped by an initial reason other than the tutorial', () => {
    expect(setup(['title']).pause.worldLive).toBe(false);
    expect(setup(['tutorial']).pause.worldLive).toBe(true);
  });

  it('tells its watchers each time the world stops or goes live again, and only then', () => {
    const { pause, changes } = setup();
    const world: boolean[] = [];
    pause.watchWorld((live) => world.push(live));
    pause.hold('tutorial');
    expect(world).toEqual([]);
    // A menu over a waiting prompt: game time was already held, but the world now stops.
    pause.hold('menu');
    expect(world).toEqual([false]);
    pause.hold('hidden');
    pause.release('menu');
    expect(world).toEqual([false]);
    pause.release('hidden');
    expect(world).toEqual([false, true]);
    pause.release('tutorial');
    expect(world).toEqual([false, true]);
    expect(changes).toEqual([false, true]);
  });
});
