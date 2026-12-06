// Seeded sweeps over the save core (R65, R68, P7), each checked against a simple independent model
// rather than the code's own logic. The seeds are fixed, so a failure names the run that found it.
//  - Slots under faults: random saves, torn writes (slot written, meta record not), refused writes,
//    damaged or deleted slots and meta records, and reloads as main.ts does them.
//  - P7 over many seeds: save, load through the real slots and continue at a random point.
//  - Autosave over random frame sizes: never more than 60 s of play plus one frame unsaved.
import { describe, expect, it } from 'vitest';
import { AUTOSAVE_EVERY_MS, createAutosave, playedMs } from '../../src/app/autosave.ts';
import { createStore } from '../../src/app/dispatch.ts';
import { PARAMS } from '../../src/params/params.ts';
import { loadGame, readUnreadableCode } from '../../src/save/load.ts';
import { BUILD_ID, readSave, serialiseSave } from '../../src/save/serialise.ts';
import { createSaver, type Saver } from '../../src/save/slots.ts';
import { META_KEY, SLOT_KEYS, type SlotName } from '../../src/save/storage.ts';
import { tick } from '../../src/sim/core.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { play } from '../bot/player.ts';
import { MemoryStorage } from './memory-storage.ts';

/** mulberry32: a small seeded generator, independent of the game's own. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = PARAMS.clock.realMsPerBusinessDay;
const SWEEP_SEED = 20261206;

describe('slots under faults (seeded sweep)', () => {
  const RUNS = 1000;

  it(`over ${RUNS} runs (seed ${SWEEP_SEED}): loading never throws or writes, a save never overwrites the last good save, and what loads matches the model`, () => {
    const r = rng(SWEEP_SEED);
    const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
    const base = createInitialState(3, PARAMS);
    let checks = 0;
    for (let run = 0; run < RUNS; run++) {
      const s = new MemoryStorage();
      // Distinct states, so equality says which save was loaded.
      let clockMs = 0;
      const next = (): GameState => tick(base, (clockMs += 1 + Math.floor(r() * 50_000)), PARAMS).state;
      // The model: every state handed to a save, and the successful ones in order.
      const attempted: GameState[] = [];
      const ok: GameState[] = [];
      // The last good save of the game in play: the last successful save, or the save a reload loaded.
      let inPlay: GameState | undefined;
      // Saves whose slot write went through but whose meta record did not (torn), since the last
      // success; and the one slot such saves have written since the last success or reload.
      let tornSince: GameState[] = [];
      let tornSlot: string | null = null;
      // Whether the meta record, or the slot it points at, was damaged since the last successful save.
      let currentDamaged = false;
      let saver: Saver = createSaver(s, BUILD_ID, null);
      const ops = 1 + Math.floor(r() * 14);
      for (let op = 0; op < ops; op++) {
        const kind = r();
        if (kind < 0.55) {
          const state = next();
          attempted.push(state);
          const fault = pick(['none', 'none', 'none', 'slot refused', 'torn'] as const);
          s.writesLeft = fault === 'none' ? null : fault === 'slot refused' ? 0 : 1;
          // The slots holding the game in play's last good save, read straight from storage.
          const goodSlots = (['a', 'b'] as const).filter((slot) => {
            const read = readSave(s.items.get(SLOT_KEYS[slot]) ?? null);
            return inPlay !== undefined && read.ok && JSON.stringify(read.state) === JSON.stringify(inPlay);
          });
          const writesBefore = s.writes.length;
          const saved = saver.save(state);
          s.writesLeft = null;
          const written = s.writes.slice(writesBefore);
          // One slot, then the meta record; never the only slot holding the game in play's last good save.
          expect(written.length).toBeLessThanOrEqual(2);
          if (written.length > 0) expect([SLOT_KEYS.a, SLOT_KEYS.b]).toContain(written[0]);
          if (written.length === 2) expect(written[1]).toBe(META_KEY);
          if (goodSlots.length === 1) expect(written[0]).not.toBe(SLOT_KEYS[goodSlots[0]]);
          expect(saved).toBe(fault === 'none');
          if (fault === 'torn') {
            // Until a save succeeds, a failed save is retried into the same slot: the other is left alone.
            if (tornSlot !== null) expect(written[0]).toBe(tornSlot);
            tornSlot = written[0];
            tornSince.push(state);
          }
          if (saved) {
            tornSince = [];
            tornSlot = null;
            ok.push(state);
            inPlay = state;
            currentDamaged = false;
          }
        } else if (kind < 0.8) {
          const target = pick(['a', 'b', 'meta'] as const);
          const key = target === 'meta' ? META_KEY : SLOT_KEYS[target];
          const value = s.items.get(key);
          const how = pick(['truncate', 'flip', 'delete', 'garbage'] as const);
          if (how === 'delete' || value === undefined) s.items.delete(key);
          else if (how === 'truncate') s.items.set(key, value.slice(0, Math.floor(r() * value.length)));
          else if (how === 'garbage') s.items.set(key, '<b>x</b>\n{');
          else {
            const at = Math.floor(r() * value.length);
            s.items.set(key, value.slice(0, at) + (value[at] === 'x' ? 'y' : 'x') + value.slice(at + 1));
          }
          let pointed: SlotName | null;
          try {
            pointed = (JSON.parse(s.items.get(META_KEY) ?? 'null') as { current?: SlotName } | null)?.current ?? null;
          } catch {
            pointed = null;
          }
          if (target === 'meta' || target === pointed) currentDamaged = true;
        } else {
          // A reload, wired as main.ts wires it.
          const loaded = loadGame(s);
          tornSlot = null;
          inPlay = loaded.kind === 'current' || loaded.kind === 'backup' ? loaded.state : undefined;
          saver = createSaver(s, BUILD_ID, loaded.kind === 'current' || loaded.kind === 'backup' ? loaded.position : null);
        }

        // After every step, an independent look at what loads.
        const writes = s.writes.length;
        const before = new Map(s.items);
        const loaded = loadGame(s);
        expect(s.writes.length).toBe(writes);
        expect(s.items).toEqual(before);
        checks++;
        const last = ok.at(-1);
        if (loaded.kind === 'current') {
          // The current save is the last successful one, or a complete save torn after it (its slot
          // written, its meta record not) into the slot the meta record already points at.
          const allowed = [last, ...tornSince].filter((x) => x !== undefined).map((x) => JSON.stringify(x));
          expect(allowed).toContain(JSON.stringify(loaded.state));
        }
        if (loaded.kind === 'current' || loaded.kind === 'backup') {
          // Whatever loads is a game that was handed to a save: never invented, never mixed.
          expect(attempted.some((a) => JSON.stringify(a) === JSON.stringify(loaded.state))).toBe(true);
        }
        if (loaded.kind === 'none') expect(s.items.size).toBe(0);
        if (loaded.kind === 'unreadable') {
          const raw = readUnreadableCode(loaded.code);
          expect(raw).toEqual({ meta: s.items.get(META_KEY) ?? null, a: s.items.get(SLOT_KEYS.a) ?? null, b: s.items.get(SLOT_KEYS.b) ?? null });
        }
        // Nothing damaged since the last good save: that save loads as current.
        if (last !== undefined && !currentDamaged) expect(loaded.kind).toBe('current');
      }
    }
    expect(checks).toBeGreaterThan(RUNS * 3);
  });
});

describe('P7 over many seeds: save, reload and continue at a random point', () => {
  const SEEDS = 200;
  const STEPS = 300;

  it(`${SEEDS} seeds (sweep seed ${SWEEP_SEED}): the continued run equals the uninterrupted one, and serialising round-trips exactly`, () => {
    const r = rng(SWEEP_SEED + 1);
    for (let i = 0; i < SEEDS; i++) {
      const seed = Math.floor(r() * 2 ** 32);
      const stop = Math.floor(r() * STEPS);
      const days = 2 + Math.floor(r() * 4);
      // A bot that plays whole days, so staff, disputes and settlement appear; then a tick of odd size.
      const { state: played } = play(seed, i % 2 === 0 ? 'diligent' : 'prompted', PARAMS, days);
      const at = tick(played, stop * 997, PARAMS).state;
      const storage = new MemoryStorage();
      expect(createSaver(storage, BUILD_ID, null).save(at)).toBe(true);
      const loaded = loadGame(storage);
      expect(loaded.kind).toBe('current');
      if (loaded.kind !== 'current') return;
      expect(loaded.state).toStrictEqual(at);
      const after = 1 + Math.floor(r() * 3 * DAY);
      expect(tick(loaded.state, after, PARAMS).state).toStrictEqual(tick(at, after, PARAMS).state);
      expect(readSave(serialiseSave(at, { build: BUILD_ID, generation: 1 }))).toMatchObject({ ok: true });
    }
  });
});

describe('autosave against frame sizes (seeded sweep)', () => {
  const RUNS = 300;

  it(`${RUNS} runs (seed ${SWEEP_SEED}): every day end saves, no play goes unsaved past 60 s plus one frame, and no state is saved twice`, () => {
    const r = rng(SWEEP_SEED + 2);
    for (let run = 0; run < RUNS; run++) {
      const store = createStore(createInitialState(run, PARAMS), PARAMS);
      const saved: GameState[] = [];
      const failing = r() < 0.2;
      const autosave = createAutosave(store, PARAMS, (state) => {
        saved.push(state);
        return !failing;
      });
      autosave.start();
      let lastSavedAt = playedMs(store.state, PARAMS);
      let maxFrame = 0;
      const frames = 50 + Math.floor(r() * 400);
      for (let f = 0; f < frames; f++) {
        // Mostly frame-sized steps, sometimes a long one (a capped catch-up), sometimes a hide.
        const ms = r() < 0.9 ? 1 + Math.floor(r() * 250) : 1 + Math.floor(r() * 30_000);
        if (r() < 0.02 && autosave.saveNow('hidden') !== undefined) lastSavedAt = playedMs(store.state, PARAMS);
        const dayBefore = store.state.clock.day;
        const count = saved.length;
        store.advance(ms);
        maxFrame = Math.max(maxFrame, ms);
        const now = playedMs(store.state, PARAMS);
        if (store.state.clock.day > dayBefore) {
          expect(saved.length).toBe(count + 1);
          expect(saved.at(-1)).toBe(store.state);
        }
        if (saved.length > count) lastSavedAt = now;
        // A save is attempted at least every 60 s of play (successful or not), give or take one frame.
        expect(now - lastSavedAt).toBeLessThan(AUTOSAVE_EVERY_MS + maxFrame);
      }
      if (!failing) for (let i = 1; i < saved.length; i++) expect(saved[i]).not.toBe(saved[i - 1]);
    }
  });
});
