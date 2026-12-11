// The save format after onboarding (R69, R70; design: Rollout, "Bad build"). Onboarding added a
// field to the game state, so this build writes save format 2. The build before it reads format 1
// with a schema that refuses unknown keys: had format 2 kept the number 1, that build would read
// every save written here as damaged, fall to the unreadable path (R68) and write over it. With the
// number raised, it sees a newer save, leaves it untouched and plays in separate slots (R70). A
// format 1 save is migrated to format 2 in memory (R69): only its state version changes. Format 3
// (D40) packs the body and keeps format 2's state, so the build before onboarding sees it as newer too.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { loadGame } from '../../src/save/load.ts';
import { CURRENT_VERSIONING, MIGRATIONS, chainProblem, migrateBody, readStoredSave, type Versioning } from '../../src/save/migrate.ts';
import { BUILD_ID, SAVE_VERSION, bodyText, checksum, readHeader, readSave, serialiseSave } from '../../src/save/serialise.ts';
import { createSaver, separateKeys } from '../../src/save/slots.ts';
import { META_KEY, SLOT_KEYS } from '../../src/save/storage.ts';
import { tick } from '../../src/sim/core.ts';
import { STATE_VERSION, createInitialState } from '../../src/sim/state.ts';
import { MemoryStorage } from '../save/memory-storage.ts';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '..', 'save', 'fixtures');
const DAY = PARAMS.clock.realMsPerBusinessDay;
/** The build before onboarding: format 1 and no migrations. */
const PREVIOUS: Versioning = { version: 1, chain: [] };

type Body = Record<string, unknown>;
const bodyOf = (raw: string): Body => JSON.parse(bodyText(raw.slice(raw.indexOf('\n') + 1), readHeader(raw)?.version ?? 1) as string) as Body;
const v1Body = (): Body => bodyOf(readFileSync(join(FIXTURES, 'v1-hired-with-rules.save'), 'utf8'));
const migrate = MIGRATIONS[0].migrate;

describe('the save format onboarding writes', () => {
  it('is written as format 6 (packed) with state version 5 since the office move, and the chain migrates formats 1, 2, 3, 4 and 5', () => {
    expect(SAVE_VERSION).toBe(6);
    expect(STATE_VERSION).toBe(5);
    expect(MIGRATIONS.map((m) => m.from)).toEqual([1, 2, 3, 4, 5]);
    expect(chainProblem(CURRENT_VERSIONING)).toBeNull();
    const raw = serialiseSave(createInitialState(5, PARAMS), { build: BUILD_ID, generation: 1 });
    expect(JSON.parse(raw.slice(0, raw.indexOf('\n')))).toMatchObject({ version: 6, build: BUILD_ID });
    expect(BUILD_ID.endsWith('.state-5')).toBe(true);
    expect(bodyOf(raw)).toMatchObject({ stateVersion: 5, onboarding: { enabled: true } });
  });

  it('the build before it sees a newer save, leaves both slots and the meta record untouched, and plays in its own slots (R70)', () => {
    const state = tick(createInitialState(9, PARAMS), DAY + 5_000, PARAMS).state;
    const s = new MemoryStorage();
    const saver = createSaver(s, BUILD_ID, null);
    // Two saves, so both slots hold this build's format.
    expect(saver.save(state)).toBe(true);
    expect(saver.save(state)).toBe(true);
    expect(s.items.has(SLOT_KEYS.a) && s.items.has(SLOT_KEYS.b)).toBe(true);
    const before = new Map(s.items);
    s.writes = [];

    expect(readStoredSave(s.items.get(SLOT_KEYS.a) ?? null, PREVIOUS)).toEqual({ ok: false, reason: 'newer version', version: SAVE_VERSION });
    const loaded = loadGame(s, PREVIOUS);
    expect(loaded).toEqual({ kind: 'newer', version: SAVE_VERSION, keys: separateKeys(1), game: { kind: 'none' } });
    // A new game there saves in the separate slots only.
    const keys = separateKeys(1);
    const old = createSaver(s, 'previous', null, keys, 1);
    expect(old.save(createInitialState(10, PARAMS))).toBe(true);
    expect(s.writes.every((k) => k === keys.a || k === keys.b || k === keys.meta)).toBe(true);
    for (const k of [SLOT_KEYS.a, SLOT_KEYS.b, META_KEY]) expect(s.items.get(k)).toBe(before.get(k));
    // And this build still continues its own game from the main slots.
    expect(loadGame(s)).toMatchObject({ kind: 'current', migratedFrom: null, state });
  });

  it('a format 1 save loads migrated to the running format, with only the state version changed and no onboarding added (R69)', () => {
    const raw = readFileSync(join(FIXTURES, 'v1-hired-with-rules.save'), 'utf8');
    const read = readStoredSave(raw);
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.migratedFrom).toBe(1);
    expect(read.state.stateVersion).toBe(STATE_VERSION);
    expect(read.state.onboarding).toBeUndefined();
    expect(read.state.recon).toBeUndefined();
    expect({ ...read.state, stateVersion: 1 }).toEqual(bodyOf(raw));
    // The running build's own reader refuses format 1 unmigrated.
    expect(readSave(raw)).toMatchObject({ ok: false, reason: 'unsupported version' });
  });
});

describe('the format 1 to 2 migration', () => {
  it('sets the state version to 2 and keeps every other field, without changing its input', () => {
    const body = v1Body();
    const copy = structuredClone(body);
    const out = migrate(body) as Body;
    expect(out).toEqual({ ...copy, stateVersion: 2 });
    expect(Object.keys(out)).toEqual(Object.keys(copy));
    expect(body).toEqual(copy);
  });

  it('refuses a body that is not a format 1 game: not an object, an array, null, or another state version', () => {
    const body = v1Body();
    for (const bad of [null, 1, 'x', [body]]) expect(() => migrate(bad)).toThrow('not a format 1 game state');
    for (const v of [0, 2, '1', undefined]) expect(() => migrate({ ...body, stateVersion: v })).toThrow('not a format 1 game state');
    expect(migrateBody({ ...body, stateVersion: 2 }, 1)).toEqual({ ok: false, problem: 'migration from format 1 failed: not a format 1 game state' });
  });

  it('refuses a format 1 body that already holds onboarding, which format 1 never wrote', () => {
    const body: Body = { ...v1Body(), onboarding: { enabled: true } };
    expect(() => migrate(body)).toThrow('format 1 has no onboarding');
    const text = JSON.stringify(body);
    const raw = `${JSON.stringify({ format: 'float.founder.save', version: 1, build: 'b', generation: 1, day: (body.clock as { day: number }).day, checksum: checksum(text) })}\n${text}`;
    expect(readStoredSave(raw)).toEqual({ ok: false, reason: 'migration failed', version: 1 });
  });
});
