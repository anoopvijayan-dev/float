// Two writers across versions (R70): this build's saver, made when the slots held only its own
// saves, and a newer build in another tab that saves into the same slots at random moments. Once
// anything in the slots states a newer version, this build's saver writes nothing more there, so the
// newer save, its backup and its meta record stay exactly as the newer build left them. Seeded; the
// model is the plain rule below, written apart from slots.ts.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { SAVE_VERSION, serialiseSave } from '../../src/save/serialise.ts';
import { MAIN_KEYS, META_VERSION, createSaver, newerStated, separateKeys } from '../../src/save/slots.ts';
import { tick } from '../../src/sim/core.ts';
import { createInitialState } from '../../src/sim/state.ts';
import { MemoryStorage } from './memory-storage.ts';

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

const base = createInitialState(23, PARAMS);
const states = [0, 1, 2].map((d) => tick(base, d * PARAMS.clock.realMsPerBusinessDay + 500, PARAMS).state);
const newerSave = (version: number, generation: number) =>
  serialiseSave(states[2], { build: 'next', generation }).replace(`"version":${SAVE_VERSION},`, `"version":${version},`);

describe('a saver of this build never writes over a newer build’s save that appears after it was made (R70)', () => {
  it('refuses when a newer save lands in the slot it would write, in the other slot, or a newer meta record lands', () => {
    for (const where of ['target', 'other', 'meta'] as const) {
      const s = new MemoryStorage();
      const saver = createSaver(s, 'now', null);
      expect(saver.save(states[0])).toBe(true);
      expect(saver.save(states[1])).toBe(true);
      // The last save is in slot b; the next would go to a.
      const target = saver.last?.slot === 'a' ? MAIN_KEYS.b : MAIN_KEYS.a;
      const other = target === MAIN_KEYS.a ? MAIN_KEYS.b : MAIN_KEYS.a;
      if (where === 'meta') s.items.set(MAIN_KEYS.meta, JSON.stringify({ version: META_VERSION + 1, build: 'next', generation: 9, current: 'a', day: 2, tabs: [] }));
      else s.items.set(where === 'target' ? target : other, newerSave(SAVE_VERSION + 1, 3));
      const before = new Map(s.items);
      s.writes = [];
      expect(saver.save(states[2]), where).toBe(false);
      expect(s.writes, where).toEqual([]);
      expect(new Map(s.items), where).toEqual(before);
    }
  });

  it('a saver in the separate slots is not stopped by the newer save in the main ones', () => {
    const s = new MemoryStorage();
    s.items.set(MAIN_KEYS.a, newerSave(SAVE_VERSION + 1, 4));
    const keys = separateKeys(SAVE_VERSION);
    const saver = createSaver(s, 'now', null, keys);
    expect(saver.save(states[0]) && saver.save(states[1])).toBe(true);
    expect(s.writes).toEqual([keys.a, keys.meta, keys.b, keys.meta]);
  });

  const RUNS = 1000;
  const SEED = 20261208;
  it(`over ${RUNS} seeded interleavings (seed ${SEED}), no main key the newer build wrote is ever changed by this build`, () => {
    const r = rng(SEED);
    let newerRuns = 0;
    let savesRefused = 0;
    for (let run = 0; run < RUNS; run++) {
      const s = new MemoryStorage();
      const saver = createSaver(s, 'now', null);
      // What the newer build last wrote to each key; this build may never change those.
      const newerWrote = new Map<string, string>();
      let newerSeen = false;
      const steps = 2 + Math.floor(r() * 12);
      for (let i = 0; i < steps; i++) {
        if (r() < 0.25) {
          // The newer build saves: a slot and its meta record, or a torn save (slot only), or just a meta record.
          const kind = Math.floor(r() * 3);
          const slot = r() < 0.5 ? MAIN_KEYS.a : MAIN_KEYS.b;
          const v = SAVE_VERSION + 1 + Math.floor(r() * 3);
          if (kind !== 2) {
            const text = newerSave(v, 1 + i);
            s.items.set(slot, text);
            newerWrote.set(slot, text);
          }
          if (kind !== 1) {
            const metaVersion = r() < 0.5 ? META_VERSION : META_VERSION + 1;
            const text = JSON.stringify({ version: metaVersion, build: 'next', generation: 1 + i, current: slot === MAIN_KEYS.a ? 'a' : 'b', day: 3 });
            s.items.set(MAIN_KEYS.meta, text);
            newerWrote.set(MAIN_KEYS.meta, text);
          }
        } else {
          s.writesLeft = r() < 0.15 ? Math.floor(r() * 2) : null;
          // The model: this build may save only while nothing in the slots states a newer version.
          const a = s.items.get(MAIN_KEYS.a) ?? null;
          const b = s.items.get(MAIN_KEYS.b) ?? null;
          const m = s.items.get(MAIN_KEYS.meta) ?? null;
          const modelNewer = [a, b].some((x) => x !== null && /^\{"format":"float\.founder\.save","version":(\d+),/.exec(x) !== null && Number(/"version":(\d+)/.exec(x)?.[1]) > SAVE_VERSION) || (m !== null && (JSON.parse(m) as { version: number }).version > META_VERSION);
          expect(newerStated(a, b, m, SAVE_VERSION) !== undefined, `run ${run} step ${i}`).toBe(modelNewer);
          const writesBefore = s.writes.length;
          const ok = saver.save(states[i % states.length]);
          if (modelNewer) {
            newerSeen = true;
            savesRefused += 1;
            expect(ok, `run ${run} step ${i}`).toBe(false);
            expect(s.writes.length, `run ${run} step ${i}`).toBe(writesBefore);
          }
          s.writesLeft = null;
        }
        // Slots holding a newer save are never written over by this build.
        for (const [key, text] of newerWrote) if (key !== MAIN_KEYS.meta) expect(s.items.get(key), `run ${run} step ${i}`).toBe(text);
      }
      if (newerSeen) newerRuns += 1;
    }
    // The sweep reaches both sides.
    expect(newerRuns).toBeGreaterThan(RUNS / 4);
    expect(newerRuns).toBeLessThan(RUNS);
    expect(savesRefused).toBeGreaterThan(100);
  });
});
