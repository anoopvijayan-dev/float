// Sound (R14, R81). The game starts muted; one tap or click on a sound control turns it on or off,
// and the choice is kept in the settings record on this device. While it is on and the world is
// live (in play, no menu, the page showing), a quiet room tone loops and a few of the game's events
// play a cue: an alert when a chargeback arrives, a deadline is missed, a staff mistake raises an
// incident or the run ends, and a till when settlement runs. The audio is the game's own, served
// from its own origin (public/audio/), and nothing is fetched or set up until the sound is first
// turned on, so a muted game downloads none of it (R3, R74). With the sound flag off (R81) there is
// no sound and no control, and a stored choice is ignored.

import type { SimEvent } from '../sim/core.ts';
import alertUrl from '../../public/audio/alert.wav?url';
import ambientUrl from '../../public/audio/ambient.wav?url';
import tillUrl from '../../public/audio/till.wav?url';

export type Cue = 'alert' | 'till';

/** The events that play a cue, and which. */
export const CUE_FOR: Readonly<Partial<Record<SimEvent['type'], Cue>>> = Object.freeze({
  chargebackArrived: 'alert',
  chargebackLostByDefault: 'alert',
  incidentRaised: 'alert',
  runEnded: 'alert',
  settlementRan: 'till',
});

/** The cues a batch of events plays: each kind once, in the order first met. */
export function cuesFor(events: readonly SimEvent[]): Cue[] {
  const cues: Cue[] = [];
  for (const e of events) {
    const cue = CUE_FOR[e.type];
    if (cue !== undefined && !cues.includes(cue)) cues.push(cue);
  }
  return cues;
}

/** What actually makes the noise, so the model can be tested without a browser. */
export interface AudioBackend {
  /** Audible: the room tone plays and cues can be heard. Silent: everything stops. */
  setAudible(on: boolean): void;
  /** Plays a cue now, if the audio has loaded. */
  cue(cue: Cue): void;
}

export interface SoundOptions {
  /** The sound flag (R81). */
  readonly enabled: boolean;
  /** The stored choice: off unless the player turned it on before on this device. */
  readonly on: boolean;
  /** Sets the audio up; called once, the first time the sound is on. */
  readonly backend: () => AudioBackend;
  /** Keeps the player's choice on this device. */
  readonly remember: (on: boolean) => void;
}

export interface Sound {
  readonly enabled: boolean;
  readonly on: boolean;
  /** The player's choice, from a sound control: applied and remembered. */
  choose(on: boolean): void;
  toggle(): void;
  /** A choice made elsewhere (another tab's): applied, not remembered again. */
  follow(on: boolean): void;
  /** Whether the world is live: in play, with nothing holding it but a tutorial prompt. */
  setLive(live: boolean): void;
  /** Plays the cues for a batch of the game's events. */
  play(events: readonly SimEvent[]): void;
  onChange(listener: (on: boolean) => void): void;
}

export function createSound(options: SoundOptions): Sound {
  let on = options.enabled && options.on;
  let live = false;
  let backend: AudioBackend | null = null;
  // What the backend was last told, so it hears only of changes.
  let audible = false;
  const listeners: ((on: boolean) => void)[] = [];
  const sync = () => {
    const want = on && live;
    if (backend === null) {
      // Nothing is set up while muted.
      if (!on) return;
      backend = options.backend();
      audible = want;
      backend.setAudible(want);
      return;
    }
    if (want !== audible) {
      audible = want;
      backend.setAudible(want);
    }
  };
  const set = (next: boolean) => {
    if (!options.enabled) return false;
    const changed = next !== on;
    on = next;
    sync();
    if (changed) for (const l of listeners) l(on);
    return true;
  };
  const sound: Sound = {
    enabled: options.enabled,
    get on() {
      return on;
    },
    choose(next) {
      if (set(next)) options.remember(next);
    },
    toggle() {
      sound.choose(!on);
    },
    follow(next) {
      set(next);
    },
    setLive(next) {
      live = next;
      sync();
    },
    play(events) {
      if (!on || !live || backend === null) return;
      for (const cue of cuesFor(events)) backend.cue(cue);
    },
    onChange(listener) {
      listeners.push(listener);
    },
  };
  return sound;
}

/** The game's own audio files, built into its assets with hashed names. */
export const AUDIO_URLS: Readonly<{ ambient: string } & Record<Cue, string>> = Object.freeze({ ambient: ambientUrl, alert: alertUrl, till: tillUrl });

/** How loud each sound plays, 0 to 1: the room tone sits well under the cues. */
const GAIN = Object.freeze({ ambient: 0.5, alert: 0.9, till: 0.8 });

/**
 * Web Audio, as browsers allow it: the context is made and resumed in the tap or click that turns
 * the sound on, and if the browser still holds it (a remembered choice on a fresh page, before any
 * tap) it is resumed at the player's next tap, click or key. Silent suspends the context, so nothing
 * plays and nothing runs. Each file is fetched once, from this origin, and a failure to fetch or
 * decode leaves that sound out rather than stopping the game, as does a browser that refuses the context.
 */
export function createWebAudioBackend(win: Window & typeof globalThis, urls: typeof AUDIO_URLS = AUDIO_URLS): AudioBackend | null {
  const Context = win.AudioContext ?? (win as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (Context === undefined) return null;
  let ctx: AudioContext;
  try {
    ctx = new Context();
  } catch {
    // Refused (too many contexts, or audio blocked by policy): the game plays on silent.
    return null;
  }
  let audible = false;
  const buffers = new Map<keyof typeof urls, AudioBuffer>();
  const load = async (name: keyof typeof urls) => {
    try {
      const res = await win.fetch(urls[name]);
      if (!res.ok) return;
      buffers.set(name, await ctx.decodeAudioData(await res.arrayBuffer()));
    } catch {
      // Left out: the game plays on without it.
    }
  };
  const voice = (name: keyof typeof urls, loop: boolean) => {
    const buffer = buffers.get(name);
    if (buffer === undefined) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    const gain = ctx.createGain();
    gain.gain.value = GAIN[name];
    source.connect(gain).connect(ctx.destination);
    source.start();
  };
  const apply = () => {
    const pending = audible ? ctx.resume() : ctx.suspend();
    pending.catch(() => {});
  };
  // A browser that would not start the context without a gesture gets one at the next tap or key.
  for (const type of ['pointerdown', 'keydown', 'touchend'] as const) {
    win.document.addEventListener(
      type,
      () => {
        if (audible && ctx.state !== 'running') apply();
      },
      { capture: true, passive: true },
    );
  }
  void load('ambient').then(() => voice('ambient', true));
  void load('alert');
  void load('till');
  return {
    setAudible(on) {
      audible = on;
      apply();
    },
    cue(cue) {
      if (audible) voice(cue, false);
    },
  };
}

/** A backend that does nothing, where the browser has no Web Audio. */
export const SILENT_BACKEND: AudioBackend = Object.freeze({ setAudible() {}, cue() {} });
