// Save format 3 (owner's decision D40, R73 with onboarding's 8 merchants): the stored body is the
// game state's JSON packed, deflate-raw in URL-safe base64, while the header stays plain JSON. Format
// 2 saves migrate to it in memory and keep everything they held (R69); a build of format 2, or of
// format 1, reads a format 3 save's version, says it is newer and leaves it untouched (R70); and
// what the game writes to storage is that exact packed string, so R73's 512 KB is measured on it.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { loadGame } from '../../src/save/load.ts';
import { MIGRATIONS, migrateBody, readStoredSave, type Versioning } from '../../src/save/migrate.ts';
import { unpackBody } from '../../src/save/pack.ts';
import { BUILD_ID, MAX_UNPACKED_LENGTH, SAVE_VERSION, checksum, readHeader, serialiseSave } from '../../src/save/serialise.ts';
import { createSaver, separateKeys } from '../../src/save/slots.ts';
import { META_KEY, SLOT_KEYS } from '../../src/save/storage.ts';
import { tick } from '../../src/sim/core.ts';
import { STATE_VERSION, createInitialState } from '../../src/sim/state.ts';
import { play } from '../bot/player.ts';
import { MemoryStorage } from '../save/memory-storage.ts';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '..', 'save', 'fixtures');
const fixture = (name: string) => readFileSync(join(FIXTURES, name), 'utf8');
/** The build before packing: format 2, migrating format 1. */
const FORMAT_2: Versioning = { version: 2, chain: [MIGRATIONS[0]] };
const FORMAT_1: Versioning = { version: 1, chain: [] };
/** The build before reconciliation breaks: format 3, migrating formats 1 and 2. */
const FORMAT_3: Versioning = { version: 3, chain: [MIGRATIONS[0], MIGRATIONS[1]] };

describe('save format 3 stores the body packed', () => {
  it('writes a plain JSON header and a packed body, which unpacks to the state', () => {
    const { state } = play(3, 'diligent', PARAMS, 10);
    const raw = serialiseSave(state, { build: BUILD_ID, generation: 1 });
    const at = raw.indexOf('\n');
    const header = JSON.parse(raw.slice(0, at)) as Record<string, unknown>;
    const body = raw.slice(at + 1);
    expect(header).toMatchObject({ format: 'float.founder.save', version: SAVE_VERSION, checksum: checksum(body) });
    expect(body).toMatch(/^[A-Za-z0-9_-]+$/);
    const json = unpackBody(body, MAX_UNPACKED_LENGTH) as string;
    expect(readStoredSave(raw)).toMatchObject({ ok: true, migratedFrom: null });
    // Packing a played game's JSON makes it several times smaller.
    expect(body.length * 4).toBeLessThan(json.length);
  });

  it('migrates a format 2 save in memory, keeping all it held, and its migration refuses a body that is not format 2', () => {
    for (const name of ['v2-new-game.save', 'v2-hired-with-rules.save', 'v2-diligent-first-review.save']) {
      const raw = fixture(name);
      const read = readStoredSave(raw);
      expect(read.ok, name).toBe(true);
      if (!read.ok) continue;
      expect(read.migratedFrom).toBe(2);
      // Only the state version moves on, to the running one's, as later formats migrate it (R69).
      expect(read.state).toEqual({ ...JSON.parse(raw.slice(raw.indexOf('\n') + 1)), stateVersion: STATE_VERSION });
    }
    const step = MIGRATIONS[1];
    expect(step.from).toBe(2);
    const body = { stateVersion: 2, x: 1 };
    expect(step.migrate(body)).toBe(body);
    expect(() => step.migrate({ stateVersion: 1 })).toThrow('not a format 2 game state');
    expect(() => step.migrate({ stateVersion: 3 })).toThrow('not a format 2 game state');
    expect(() => step.migrate([])).toThrow('not a format 2 game state');
    expect(migrateBody({ stateVersion: 1 }, 2)).toMatchObject({ ok: false });
  });

  it('a format 2 save written by this build’s saver keeps its original in storage until the format 3 save is written (R69)', () => {
    const raw = fixture('v2-hired-with-rules.save');
    const header = readHeader(raw);
    if (header === null) throw new Error('no header');
    const s = new MemoryStorage();
    s.items.set(SLOT_KEYS.a, raw);
    s.items.set(META_KEY, JSON.stringify({ version: 1, build: header.build, generation: header.generation, current: 'a', day: header.day }));
    const loaded = loadGame(s);
    expect(loaded).toMatchObject({ kind: 'current', migratedFrom: 2 });
    if (loaded.kind !== 'current') return;
    expect(s.writes).toEqual([]);
    const saver = createSaver(s, BUILD_ID, loaded.position);
    expect(saver.save(loaded.state)).toBe(true);
    expect(s.items.get(SLOT_KEYS.a)).toBe(raw);
    expect(readHeader(s.items.get(SLOT_KEYS.b) ?? null)?.version).toBe(SAVE_VERSION);
    expect(loadGame(s)).toMatchObject({ kind: 'current', migratedFrom: null, state: loaded.state });
  });

  for (const [label, versioning] of [
    ['format 3', FORMAT_3],
    ['format 2', FORMAT_2],
    ['format 1', FORMAT_1],
  ] as const) {
    it(`a ${label} build sees a save of the running format as newer, not damaged, and leaves both slots and the meta record untouched (R70)`, () => {
      const state = tick(createInitialState(9, PARAMS), PARAMS.clock.realMsPerBusinessDay + 5_000, PARAMS).state;
      const s = new MemoryStorage();
      const saver = createSaver(s, BUILD_ID, null);
      expect(saver.save(state)).toBe(true);
      expect(saver.save(state)).toBe(true);
      const before = new Map(s.items);
      s.writes = [];
      expect(readStoredSave(s.items.get(SLOT_KEYS.a) ?? null, versioning)).toEqual({ ok: false, reason: 'newer version', version: SAVE_VERSION });
      expect(loadGame(s, versioning)).toEqual({ kind: 'newer', version: SAVE_VERSION, keys: separateKeys(versioning.version), game: { kind: 'none' } });
      const old = createSaver(s, 'older', null, separateKeys(versioning.version), versioning.version);
      expect(old.save(createInitialState(10, PARAMS))).toBe(true);
      for (const k of [SLOT_KEYS.a, SLOT_KEYS.b, META_KEY]) expect(s.items.get(k)).toBe(before.get(k));
      expect(loadGame(s)).toMatchObject({ kind: 'current', migratedFrom: null, state });
    });
  }

  it('a format 3 save whose packed body is damaged falls back to the backup (R68)', () => {
    const state = tick(createInitialState(9, PARAMS), PARAMS.clock.realMsPerBusinessDay + 5_000, PARAMS).state;
    const s = new MemoryStorage();
    const saver = createSaver(s, BUILD_ID, null);
    saver.save(state);
    const later = tick(state, 5_000, PARAMS).state;
    saver.save(later);
    const meta = JSON.parse(s.items.get(META_KEY) as string) as { current: 'a' | 'b' };
    const current = s.items.get(SLOT_KEYS[meta.current]) as string;
    const at = current.indexOf('\n');
    // A packed body that is whole base64 with a matching checksum, but not what was packed: cut short.
    const cut = current.slice(at + 1, at + 1 + 400);
    const header = { ...(JSON.parse(current.slice(0, at)) as Record<string, unknown>), checksum: checksum(cut) };
    s.items.set(SLOT_KEYS[meta.current], `${JSON.stringify(header)}\n${cut}`);
    expect(loadGame(s)).toMatchObject({ kind: 'backup', why: 'damaged body', state: { clock: state.clock } });
  });
});
