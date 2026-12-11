// The sound model (R14, R81): muted at start, one choice turns it on or off and is remembered, the
// room tone plays only while the world is live and the sound is on, cues follow the game's events,
// and no audio is set up (nothing fetched) until the sound is first on. With the sound flag off
// there is no sound at all, whatever the stored choice.
import { describe, expect, it } from 'vitest';
import { CUE_FOR, SILENT_BACKEND, createSound, createWebAudioBackend, cuesFor, type AudioBackend, type Cue } from '../../src/app/sound.ts';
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

// A seeded sweep: random runs of every call the shell makes, checked after each step against a
// plain reference of what the model must do.
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('createSound, seeded sweep', () => {
  const SEED = 0x5eed33;
  const RUNS = 2000;
  const EVENTS = ['chargebackArrived', 'chargebackLostByDefault', 'incidentRaised', 'runEnded', 'settlementRan', 'paymentArrived', 'commandApplied'];

  it(`matches the reference over ${RUNS} random runs (seed ${SEED.toString(16)})`, () => {
    const rand = mulberry32(SEED);
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
    for (let run = 0; run < RUNS; run++) {
      const enabled = rand() < 0.85;
      const stored = rand() < 0.5;
      const { sound, backends, remembered } = setup({ enabled, on: stored });
      const seen: boolean[] = [];
      sound.onChange((on) => seen.push(on));
      // The reference.
      let on = enabled && stored;
      let live = false;
      let everAudibleWanted = false; // set up yet, in the reference
      const wantRemembered: boolean[] = [];
      const wantSeen: boolean[] = [];
      const wantCues: string[] = [];
      const steps = 1 + Math.floor(rand() * 40);
      const trail: string[] = [];
      for (let i = 0; i < steps; i++) {
        const op = pick(['choose', 'toggle', 'follow', 'live', 'play'] as const);
        if (op === 'choose' || op === 'follow' || op === 'toggle') {
          const next = op === 'toggle' ? !on : rand() < 0.5;
          trail.push(`${op}(${next})`);
          if (op === 'choose') sound.choose(next);
          else if (op === 'follow') sound.follow(next);
          else sound.toggle();
          if (enabled) {
            if (next !== on) wantSeen.push(next);
            if (op !== 'follow') wantRemembered.push(next);
            on = next;
          }
        } else if (op === 'live') {
          live = rand() < 0.6;
          trail.push(`live(${live})`);
          sound.setLive(live);
        } else {
          const batch = Array.from({ length: Math.floor(rand() * 6) }, () => ev(pick(EVENTS)));
          trail.push(`play(${batch.map((e) => e.type).join(',')})`);
          sound.play(batch);
          if (on && live) wantCues.push(...cuesFor(batch).map((c) => `cue:${c}`));
        }
        // A remembered choice sets up nothing until the shell first syncs (a choice or the world going live).
        if (on && op !== 'play') everAudibleWanted = true;
        const why = `run ${run}: ${trail.join(' ')}`;
        expect(sound.on, why).toBe(on);
        // Set up at most once, and only once the sound has been on.
        expect(backends.length, why).toBe(everAudibleWanted ? 1 : 0);
        if (backends.length === 1) {
          const log = backends[0].log.filter((l) => !l.startsWith('cue:'));
          // The backend's last word is the wanted state, and it never hears the same word twice running.
          expect(log.at(-1), why).toBe(on && live ? 'audible' : 'silent');
          for (let j = 1; j < log.length; j++) expect(log[j], why).not.toBe(log[j - 1]);
          expect(backends[0].log.filter((l) => l.startsWith('cue:')), why).toEqual(wantCues);
        } else expect(wantCues, why).toEqual([]);
      }
      expect(remembered, `run ${run}`).toEqual(wantRemembered);
      expect(seen, `run ${run}`).toEqual(wantSeen);
    }
  });
});

// The Web Audio backend against a stand-in window: a browser that refuses the context, files that
// fail to fetch or decode, and a context that will not resume all leave the game playing on.
describe('createWebAudioBackend, when the browser fails it', () => {
  interface FakeOptions {
    ctor?: 'throws' | 'missing';
    fetch?: 'rejects' | '404' | 'ok';
    decode?: 'rejects' | 'ok';
    resume?: 'rejects' | 'ok';
  }
  function fakeWindow(o: FakeOptions = {}) {
    const started: { loop: boolean }[] = [];
    const listeners: string[] = [];
    class FakeContext {
      state = 'suspended';
      destination = {};
      constructor() {
        if (o.ctor === 'throws') throw new DOMException('too many contexts', 'NotSupportedError');
      }
      resume() {
        if (o.resume === 'rejects') return Promise.reject(new DOMException('not allowed', 'NotAllowedError'));
        this.state = 'running';
        return Promise.resolve();
      }
      suspend() {
        this.state = 'suspended';
        return Promise.resolve();
      }
      decodeAudioData() {
        return o.decode === 'rejects' ? Promise.reject(new DOMException('bad data', 'EncodingError')) : Promise.resolve({ duration: 1 });
      }
      createBufferSource() {
        const node = { buffer: null as unknown, loop: false, connect: (n: unknown) => n, start: () => started.push({ loop: node.loop }) };
        return node;
      }
      createGain() {
        const gain = { gain: { value: 1 }, connect: (n: unknown) => n };
        return gain;
      }
    }
    const win = {
      AudioContext: o.ctor === 'missing' ? undefined : FakeContext,
      fetch: () => (o.fetch === 'rejects' ? Promise.reject(new TypeError('network')) : Promise.resolve({ ok: o.fetch !== '404', arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) })),
      document: { addEventListener: (type: string) => listeners.push(type) },
    } as unknown as Window & typeof globalThis;
    return { win, started, listeners };
  }
  const urls = { ambient: '/a.wav', alert: '/b.wav', till: '/c.wav' };
  const settle = () => new Promise((r) => setTimeout(r, 0));

  it('gives no backend, and does not throw, when the browser has no Web Audio or refuses a context', () => {
    expect(createWebAudioBackend(fakeWindow({ ctor: 'missing' }).win, urls)).toBeNull();
    expect(() => createWebAudioBackend(fakeWindow({ ctor: 'throws' }).win, urls)).not.toThrow();
    expect(createWebAudioBackend(fakeWindow({ ctor: 'throws' }).win, urls)).toBeNull();
  });

  it('a refused context leaves the model working, silent, with the choice kept', () => {
    const { win } = fakeWindow({ ctor: 'throws' });
    const remembered: boolean[] = [];
    const sound = createSound({ enabled: true, on: false, backend: () => createWebAudioBackend(win, urls) ?? SILENT_BACKEND, remember: (on) => remembered.push(on) });
    sound.setLive(true);
    expect(() => sound.choose(true)).not.toThrow();
    expect(() => sound.play([ev('settlementRan')])).not.toThrow();
    expect(() => sound.setLive(false)).not.toThrow();
    expect(sound.on).toBe(true);
    expect(remembered).toEqual([true]);
  });

  for (const [what, o] of [
    ['a fetch that fails', { fetch: 'rejects' }],
    ['a file that is not found', { fetch: '404' }],
    ['a file that will not decode', { decode: 'rejects' }],
    ['a context that will not resume', { resume: 'rejects' }],
  ] as const) {
    it(`plays on past ${what}, with no unhandled rejection`, async () => {
      const unhandled: unknown[] = [];
      const onUnhandled = (e: unknown) => unhandled.push(e);
      process.on('unhandledRejection', onUnhandled);
      try {
        const { win, started } = fakeWindow(o);
        const backend = createWebAudioBackend(win, urls);
        expect(backend).not.toBeNull();
        backend!.setAudible(true);
        await settle();
        await settle();
        expect(() => backend!.cue('till')).not.toThrow();
        backend!.setAudible(false);
        await settle();
        // Whatever failed is left out; a working file still plays.
        if (o.fetch !== undefined || o.decode !== undefined) expect(started).toEqual([]);
        else expect(started).toEqual([{ loop: true }, { loop: false }]);
        expect(unhandled).toEqual([]);
      } finally {
        process.off('unhandledRejection', onUnhandled);
      }
    });
  }
});
