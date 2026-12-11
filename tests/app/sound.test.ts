// The sound model (R14, R81): muted at start, one choice turns it on or off and is remembered, the
// room tone plays only while the world is live and the sound is on, cues follow the game's events,
// and no audio is set up (nothing fetched) until the sound is first on. With the sound flag off
// there is no sound at all, whatever the stored choice.
import { describe, expect, it } from 'vitest';
import { CUE_FOR, cuesFor, createSound, type AudioBackend, type Cue } from '../../src/app/sound.ts';
import type { SimEvent } from '../../src/sim/core.ts';

interface FakeBackend extends AudioBackend {
  readonly log: string[];
}

function fakeBackend(): FakeBackend {
  const log: string[] = [];
  return {
    log,
    setAudible(on) {
      log.push(on ? 'audible' : 'silent');
    },
    cue(cue) {
      log.push(`cue:${cue}`);
    },
  };
}

function setup(options: { enabled?: boolean; on?: boolean } = {}) {
  const backends: FakeBackend[] = [];
  const remembered: boolean[] = [];
  const sound = createSound({
    enabled: options.enabled ?? true,
    on: options.on ?? false,
    backend: () => {
      const b = fakeBackend();
      backends.push(b);
      return b;
    },
    remember: (on) => remembered.push(on),
  });
  return { sound, backends, remembered };
}

const ev = (type: string) => ({ type }) as unknown as SimEvent;

describe('cuesFor', () => {
  it('maps a chargeback, a deadline missed, an incident and the end of a run to the alert, and settlement to the till', () => {
    expect(CUE_FOR).toEqual({ chargebackArrived: 'alert', chargebackLostByDefault: 'alert', incidentRaised: 'alert', runEnded: 'alert', settlementRan: 'till' });
    expect(cuesFor([ev('settlementRan')])).toEqual(['till']);
    expect(cuesFor([ev('chargebackArrived')])).toEqual(['alert']);
  });

  it('plays each cue once per batch of events, in the order first met, and nothing for other events', () => {
    expect(cuesFor([])).toEqual([]);
    expect(cuesFor([ev('paymentArrived'), ev('commandApplied')])).toEqual([]);
    expect(cuesFor([ev('chargebackArrived'), ev('chargebackArrived'), ev('chargebackArrived')])).toEqual(['alert']);
    expect(cuesFor([ev('settlementRan'), ev('chargebackArrived'), ev('settlementRan'), ev('incidentRaised')])).toEqual(['till', 'alert']);
    expect(cuesFor([ev('chargebackLostByDefault'), ev('settlementRan')])).toEqual(['alert', 'till']);
  });
});

describe('createSound', () => {
  it('starts muted by default and sets up no audio while muted, live or not', () => {
    const { sound, backends } = setup();
    expect(sound.enabled).toBe(true);
    expect(sound.on).toBe(false);
    sound.setLive(true);
    sound.play([ev('chargebackArrived')]);
    sound.setLive(false);
    expect(backends).toHaveLength(0);
  });

  it('one choice turns it on, remembers it, and makes it audible at once while live', () => {
    const { sound, backends, remembered } = setup();
    sound.setLive(true);
    sound.choose(true);
    expect(sound.on).toBe(true);
    expect(remembered).toEqual([true]);
    expect(backends).toHaveLength(1);
    expect(backends[0].log).toEqual(['audible']);
  });

  it('turned on while not live sets audio up silent, and becomes audible only when the world goes live', () => {
    const { sound, backends } = setup();
    sound.choose(true);
    expect(backends[0].log).toEqual(['silent']);
    sound.play([ev('settlementRan')]);
    expect(backends[0].log).toEqual(['silent']);
    sound.setLive(true);
    expect(backends[0].log).toEqual(['silent', 'audible']);
  });

  it('a second choice mutes it, remembers that, and plays no cue while muted', () => {
    const { sound, backends, remembered } = setup();
    sound.setLive(true);
    sound.choose(true);
    sound.choose(false);
    expect(sound.on).toBe(false);
    expect(remembered).toEqual([true, false]);
    sound.play([ev('chargebackArrived')]);
    expect(backends[0].log).toEqual(['audible', 'silent']);
  });

  it('toggle flips the choice each time', () => {
    const { sound, remembered } = setup();
    sound.toggle();
    sound.toggle();
    sound.toggle();
    expect(remembered).toEqual([true, false, true]);
    expect(sound.on).toBe(true);
  });

  it('plays cues only while on and live, one per kind per batch', () => {
    const { sound, backends } = setup({ on: true });
    // Remembered on: set up only once it is needed.
    expect(backends).toHaveLength(0);
    sound.play([ev('chargebackArrived')]);
    expect(backends).toHaveLength(0);
    sound.setLive(true);
    sound.play([ev('chargebackArrived'), ev('incidentRaised'), ev('settlementRan')]);
    sound.setLive(false);
    sound.play([ev('settlementRan')]);
    expect(backends).toHaveLength(1);
    expect(backends[0].log).toEqual(['audible', 'cue:alert', 'cue:till', 'silent']);
  });

  it('sets audio up once, however often it is turned on and off', () => {
    const { sound, backends } = setup();
    sound.setLive(true);
    for (let i = 0; i < 5; i++) sound.toggle();
    expect(backends).toHaveLength(1);
    expect(backends[0].log).toEqual(['audible', 'silent', 'audible', 'silent', 'audible']);
  });

  it('tells the backend only of a change: the same live state or choice twice is one call', () => {
    const { sound, backends } = setup({ on: true });
    sound.setLive(true);
    sound.setLive(true);
    sound.choose(true);
    sound.setLive(false);
    sound.setLive(false);
    expect(backends[0].log).toEqual(['audible', 'silent']);
  });

  it('follows a choice made elsewhere (another tab) without remembering it again', () => {
    const { sound, backends, remembered } = setup();
    sound.setLive(true);
    sound.follow(true);
    expect(sound.on).toBe(true);
    expect(remembered).toEqual([]);
    expect(backends[0].log).toEqual(['audible']);
    sound.follow(false);
    expect(sound.on).toBe(false);
    expect(backends[0].log).toEqual(['audible', 'silent']);
  });

  it('tells each listener of every change, and not of a choice that changes nothing', () => {
    const { sound } = setup();
    const seen: boolean[] = [];
    const other: boolean[] = [];
    sound.onChange((on) => seen.push(on));
    sound.onChange((on) => other.push(on));
    sound.choose(true);
    sound.choose(true);
    sound.follow(false);
    sound.toggle();
    expect(seen).toEqual([true, false, true]);
    expect(other).toEqual(seen);
  });

  it('a choice that changes nothing is still remembered, so the stored record matches what the player sees', () => {
    const { sound, remembered } = setup({ on: true });
    sound.choose(true);
    expect(remembered).toEqual([true]);
  });

  it('with the sound flag off: never on, never remembered, never set up, whatever was stored', () => {
    const { sound, backends, remembered } = setup({ enabled: false, on: true });
    expect(sound.enabled).toBe(false);
    expect(sound.on).toBe(false);
    sound.setLive(true);
    sound.choose(true);
    sound.toggle();
    sound.follow(true);
    sound.play([ev('chargebackArrived')]);
    expect(sound.on).toBe(false);
    expect(remembered).toEqual([]);
    expect(backends).toHaveLength(0);
  });

  it('every cue the events can give is one the backend has a sound for', () => {
    const cues = new Set<Cue>(Object.values(CUE_FOR));
    expect([...cues].sort()).toEqual(['alert', 'till']);
  });
});
