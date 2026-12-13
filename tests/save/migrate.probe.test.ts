// Hardening sweeps for save versioning, each against a simple independent check, with fixed seeds.
//  - readStoredSave on text of the running format agrees with readSave (the reader T23/T24 proved):
//    the same accept or refuse, the same state, and the same reason except that a newer version
//    is named as such, and an older one fails its migration. Over seeded mutations of real saves: cut, spliced, re-versioned, padded.
//  - loadGame over random contents of all six keys never writes, and says 'newer' exactly when a
//    main slot's first line states a newer version of this game's format, or the main meta record
//    states a newer version (the plain model below, written apart from load.ts).
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { loadGame, saveKeysFor } from '../../src/save/load.ts';
import { readStoredSave, statedVersion } from '../../src/save/migrate.ts';
import { MAX_SAVE_LENGTH, PACKED_FROM_VERSION, SAVE_FORMAT, SAVE_VERSION, checksum, readSave, serialiseSave } from '../../src/save/serialise.ts';
import { MAIN_KEYS, MAX_META_LENGTH, META_VERSION, createSaver, separateKeys } from '../../src/save/slots.ts';
import { tick } from '../../src/sim/core.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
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

const SEED = 20261206;
const base: GameState = { ...createInitialState(9, PARAMS), companyName: 'Probe Pay' };
const states = [0, 1, 3].map((d) => tick(base, d * PARAMS.clock.realMsPerBusinessDay + 1234, PARAMS).state);

/** Seeded damage to a stored save, of the kinds storage and hand edits make. */
function mutate(raw: string, r: () => number): string {
  const at = raw.indexOf('\n');
  const header = JSON.parse(raw.slice(0, at)) as Record<string, unknown>;
  const body = raw.slice(at + 1);
  const resum = (b: string, h: Record<string, unknown>) => `${JSON.stringify({ ...h, checksum: checksum(b) })}\n${b}`;
  switch (Math.floor(r() * 12)) {
    case 0:
      return raw.slice(0, Math.floor(r() * raw.length));
    case 1: {
      const i = Math.floor(r() * raw.length);
      return raw.slice(0, i) + String.fromCharCode(32 + Math.floor(r() * 90)) + raw.slice(i + 1);
    }
    case 2:
      return `${JSON.stringify({ ...header, version: [0, 1, 2, 3, 99, -1, 1.5, '2', null][Math.floor(r() * 9)] })}\n${body}`;
    case 3:
      return `${JSON.stringify({ ...header, day: (header.day as number) + (r() < 0.5 ? 1 : -1) })}\n${body}`;
    case 4:
      return resum(body.replace('"companyName":"Probe Pay"', `"companyName":"Probe Pay","x${Math.floor(r() * 9)}":1`), header);
    case 5:
      return resum(body.replace('{', '{"__proto__":{"polluted":1},'), header);
    case 6:
      return `${JSON.stringify({ ...header, extra: true })}\n${body}`;
    case 7:
      return `${JSON.stringify({ format: 'other', version: 1 })}\n${body}`;
    case 8:
      return raw.replace('\n', '');
    case 9:
      return resum(body.replace(/"amount":(\d+)/, (_m, n: string) => `"amount":${Number(n) + 1}`), header);
    case 10:
      return '';
    default:
      return raw;
  }
}

describe('readStoredSave agrees with readSave on the running format', () => {
  const RUNS = 2000;
  it(`over ${RUNS} seeded mutations (seed ${SEED})`, () => {
    const r = rng(SEED);
    let accepted = 0;
    for (let i = 0; i < RUNS; i++) {
      const raw = mutate(serialiseSave(states[i % states.length], { build: 'b', generation: 1 + (i % 7) }), r);
      const plain = readSave(raw);
      const stored = readStoredSave(raw);
      expect(stored.ok, `run ${i}`).toBe(plain.ok);
      if (plain.ok && stored.ok) {
        accepted += 1;
        expect(stored.state).toEqual(plain.state);
        expect(stored.header).toEqual(plain.header);
        expect(stored.migratedFrom).toBeNull();
      } else if (!plain.ok && !stored.ok) {
        const stated = statedVersion(raw);
        // An older version on a running-format body: readStoredSave reads its body as that version's.
        // A version from before packing (format 3) reads the packed body as plain JSON, which it is
        // not; a packed one is migrated, and a migration refuses a body not of its format. Either
        // way nothing half-migrated loads.
        const older = plain.reason === 'unsupported version' && stated !== null && stated < SAVE_VERSION;
        const expectedReason =
          stated !== null && stated > SAVE_VERSION ? 'newer version' : older ? (stated < PACKED_FROM_VERSION ? 'damaged body' : 'migration failed') : plain.reason;
        expect(stored.reason, `run ${i}: ${raw.slice(0, 120)}`).toBe(expectedReason);
      }
      expect(Object.prototype).not.toHaveProperty('polluted');
    }
    expect(accepted).toBeGreaterThan(RUNS / 20);
    expect(accepted).toBeLessThan(RUNS);
  });
});

/** The plain model of R70's test: does any main key say a newer build wrote it? */
function modelNewer(a: string | null, b: string | null, meta: string | null): boolean {
  const slotNewer = (x: string | null) => {
    if (x === null) return false;
    const line = x.split('\n', 1)[0];
    try {
      const h = JSON.parse(line) as { format?: unknown; version?: unknown };
      return h !== null && typeof h === 'object' && !Array.isArray(h) && h.format === SAVE_FORMAT && Number.isInteger(h.version) && (h.version as number) > SAVE_VERSION;
    } catch {
      return false;
    }
  };
  const metaNewer = () => {
    if (meta === null) return false;
    try {
      const m = JSON.parse(meta) as { version?: unknown };
      return m !== null && typeof m === 'object' && !Array.isArray(m) && Number.isInteger(m.version) && (m.version as number) > META_VERSION;
    } catch {
      return false;
    }
  };
  return slotNewer(a) || slotNewer(b) || metaNewer();
}

describe('loadGame over random storage', () => {
  const RUNS = 1500;
  it(`never writes, and says newer exactly when the model does (${RUNS} runs, seed ${SEED + 1})`, () => {
    const r = rng(SEED + 1);
    const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
    const save = (v: number, gen: number) => {
      const raw = serialiseSave(pick(states), { build: 'x', generation: gen });
      return v === SAVE_VERSION ? raw : raw.replace(`"version":${SAVE_VERSION},`, `"version":${v},`);
    };
    const slotValue = () =>
      pick([
        null,
        'junk',
        '',
        save(1, 1 + Math.floor(r() * 9)),
        save(SAVE_VERSION - 1 + Math.floor(r() * 3), 1 + Math.floor(r() * 9)),
        mutate(save(1, 3), r),
        `${JSON.stringify({ format: SAVE_FORMAT, version: 2, novel: [1] })}\n???`,
      ]);
    const metaValue = () =>
      pick([
        null,
        'junk',
        JSON.stringify({ version: 1, build: 'x', generation: 1 + Math.floor(r() * 9), current: pick(['a', 'b']), day: 1 }),
        JSON.stringify({ version: 2 + Math.floor(r() * 3), build: 'x', generation: 3, current: 'a', day: 1, tabs: [] }),
        JSON.stringify({ version: '2' }),
      ]);
    const sep = separateKeys(SAVE_VERSION);
    let newer = 0;
    for (let i = 0; i < RUNS; i++) {
      const s = new MemoryStorage();
      const values: Record<string, string | null> = {
        [MAIN_KEYS.a]: slotValue(),
        [MAIN_KEYS.b]: slotValue(),
        [MAIN_KEYS.meta]: metaValue(),
        [sep.a]: r() < 0.5 ? null : save(1, 1 + Math.floor(r() * 4)),
        [sep.b]: r() < 0.7 ? null : slotValue(),
        [sep.meta]: r() < 0.5 ? null : metaValue(),
      };
      for (const [k, v] of Object.entries(values)) if (v !== null) s.items.set(k, v);
      const before = new Map(s.items);
      const loaded = loadGame(s);
      expect(s.writes).toEqual([]);
      expect(new Map(s.items)).toEqual(before);
      const want = modelNewer(values[MAIN_KEYS.a], values[MAIN_KEYS.b], values[MAIN_KEYS.meta]);
      expect(loaded.kind === 'newer', `run ${i}`).toBe(want);
      if (want) newer += 1;
    }
    expect(newer).toBeGreaterThan(RUNS / 4);
    expect(newer).toBeLessThan(RUNS);
  });

  it('a newer save longer than this build allows is still taken for newer, so it is never written over', () => {
    const raw = serialiseSave(states[0], { build: 'next', generation: 4 }).replace(`"version":${SAVE_VERSION},`, `"version":${SAVE_VERSION + 1},`);
    const long = raw.padEnd(MAX_SAVE_LENGTH + 10, ' ');
    expect(statedVersion(long)).toBe(SAVE_VERSION + 1);
    const s = new MemoryStorage();
    s.items.set(MAIN_KEYS.a, long);
    const loaded = loadGame(s);
    expect(loaded).toMatchObject({ kind: 'newer', version: SAVE_VERSION + 1 });
    // Found by this sweep's author (2026-12-06): before the fix it loaded as unreadable, and the first
    // save of the new game wrote over it in the main slot.
    const saver = createSaver(s, 'now', null, saveKeysFor(loaded));
    expect(saver.save(states[1]) && saver.save(states[2])).toBe(true);
    expect(s.items.get(MAIN_KEYS.a)).toBe(long);
    expect(s.writes.some((k) => Object.values(MAIN_KEYS).includes(k))).toBe(false);
  });
  it('a newer meta record longer than this build writes is still taken for newer, and never written over', () => {
    const s = new MemoryStorage();
    const meta = JSON.stringify({ version: META_VERSION + 1, build: 'next', generation: 3, current: 'a', day: 1, tabs: Array.from({ length: 40 }, (_, i) => `tab-${i}-${'x'.repeat(10)}`) });
    expect(meta.length).toBeGreaterThan(MAX_META_LENGTH);
    s.items.set(MAIN_KEYS.meta, meta);
    s.items.set(MAIN_KEYS.a, serialiseSave(states[1], { build: 'next', generation: 3 }));
    const loaded = loadGame(s);
    expect(loaded).toMatchObject({ kind: 'newer', version: null });
    const saver = createSaver(s, 'now', null, saveKeysFor(loaded));
    expect(saver.save(states[2])).toBe(true);
    expect(s.items.get(MAIN_KEYS.meta)).toBe(meta);
    expect(s.writes.some((k) => Object.values(MAIN_KEYS).includes(k))).toBe(false);
  });
});
