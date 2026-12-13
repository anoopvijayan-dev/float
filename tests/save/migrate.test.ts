// Save versioning (R69, R70). An older save is migrated in memory, one format at a time, and its
// original stays in storage until the migrated save has been written; a save from a newer build is
// left untouched, said so, and this build plays and saves in its own separate slots.
//
// The running build writes format 3 (the body packed, D40), with real migrations from format 1
// (onboarding, T29) and format 2, which tests/sim/onboarding.save.test.ts and
// tests/sim/onboarding.packed.test.ts prove. The chain itself is exercised here with test formats: a "format 3" build whose format 1 named the company
// `company`, and whose format 2 stored posting amounts as strings of pence. As every real one does,
// a test format from 3 on stores its body packed.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { gameOf, loadGame, saveKeysFor, readUnreadableCode } from '../../src/save/load.ts';
import { CURRENT_VERSIONING, MIGRATIONS, chainProblem, migrateBody, readStoredSave, statedVersion, type Migration, type Versioning } from '../../src/save/migrate.ts';
import { packBody } from '../../src/save/pack.ts';
import { BUILD_ID, MAX_SAVE_LENGTH, PACKED_FROM_VERSION, SAVE_FORMAT, SAVE_VERSION, checksum, readSave, serialiseSave } from '../../src/save/serialise.ts';
import { MAIN_KEYS, MAX_META_LENGTH, MAX_NEWER_META_LENGTH, META_VERSION, createSaver, freshPosition, metaStatedVersion, separateKeys, type SaveKeys } from '../../src/save/slots.ts';
import { META_KEY, SLOT_KEYS, type SaveStorage } from '../../src/save/storage.ts';
import { tick } from '../../src/sim/core.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { MemoryStorage } from './memory-storage.ts';

const BUILD = 'test-build';
const DAY = PARAMS.clock.realMsPerBusinessDay;
const named: GameState = { ...createInitialState(31, PARAMS), companyName: 'Old Pay' };
const at = (days: number, ms = 0): GameState => tick(named, days * DAY + ms, PARAMS).state;

type Body = Record<string, unknown>;
type Line = { account: string; amount: number | string };
type Posting = { lines: Line[] };

/** Format 1 to 2: `company` became `companyName`. */
const renameCompany: Migration = {
  from: 1,
  migrate: (body) => {
    const { company, ...rest } = body as Body;
    if (typeof company !== 'string') throw new Error('no company');
    return { ...rest, companyName: company };
  },
};
/** Format 2 to 3: posting amounts, stored as strings of pence, became numbers. */
const amountsToNumbers: Migration = {
  from: 2,
  migrate: (body) => {
    const b = body as Body & { ledger: { postings: Posting[] } };
    return { ...b, ledger: { ...b.ledger, postings: b.ledger.postings.map((p) => ({ ...p, lines: p.lines.map((l) => ({ ...l, amount: Number(l.amount) })) })) } };
  },
};
/** Formats 3 to 4, 4 to 5 and 5 to 6: nothing changed in the body. */
const keepBody: Migration = { from: 3, migrate: (body) => body };
const keepBody4: Migration = { from: 4, migrate: (body) => body };
const keepBody5: Migration = { from: 5, migrate: (body) => body };
const V6: Versioning = { version: 6, chain: [renameCompany, amountsToNumbers, keepBody, keepBody4, keepBody5] };

/** The body a format 2 build would have written for `state`. */
function asV2(state: GameState): Body {
  const b = JSON.parse(JSON.stringify(state)) as Body & { ledger: { postings: Posting[] } };
  for (const p of b.ledger.postings) for (const l of p.lines) l.amount = String(l.amount);
  return b;
}
/** The body a format 1 build would have written for `state`. */
function asV1(state: GameState): Body {
  const { companyName, ...rest } = asV2(state);
  return { ...rest, company: companyName };
}

/** Stored save text of format `version` with `body`, as that build would have written it. */
function stored(body: unknown, version: number, generation = 1, day = (body as GameState).clock.day): string {
  const text = version >= PACKED_FROM_VERSION ? packBody(JSON.stringify(body)) : JSON.stringify(body);
  return `${JSON.stringify({ format: SAVE_FORMAT, version, build: `build-${version}`, generation, day, checksum: checksum(text) })}\n${text}`;
}

const metaFor = (current: 'a' | 'b', generation: number, day = 1, version = META_VERSION) => JSON.stringify({ version, build: 'x', generation, current, day });

/** A save from the next format, which this build cannot read. */
const newerSave = (state: GameState, version = SAVE_VERSION + 1, generation = 1) => serialiseSave(state, { build: 'next', generation }).replace(`"version":${SAVE_VERSION},`, `"version":${version},`);

const snapshot = (s: MemoryStorage) => new Map(s.items);

describe('the migration chain', () => {
  it('the running build writes format 6, migrates formats 1, 2, 3, 4 and 5, and its chain is whole', () => {
    expect(SAVE_VERSION).toBe(6);
    expect(MIGRATIONS.map((m) => m.from)).toEqual([1, 2, 3, 4, 5]);
    expect(Object.isFrozen(MIGRATIONS)).toBe(true);
    expect(CURRENT_VERSIONING).toEqual({ version: SAVE_VERSION, chain: MIGRATIONS });
    expect(chainProblem(CURRENT_VERSIONING)).toBeNull();
    expect(chainProblem(V6)).toBeNull();
  });

  it('a chain must hold one migration from each earlier format, in order, and none beyond', () => {
    expect(chainProblem({ version: 0, chain: [] })).toBe('version 0 is not a format');
    expect(chainProblem({ version: 1.5, chain: [] })).toBe('version 1.5 is not a format');
    expect(chainProblem({ version: 3, chain: [renameCompany] })).toBe('1 migrations for format 3: expected 2');
    expect(chainProblem({ version: 2, chain: [renameCompany, amountsToNumbers] })).toBe('2 migrations for format 2: expected 1');
    expect(chainProblem({ version: 3, chain: [amountsToNumbers, renameCompany] })).toBe('migration 0 is from 2: expected 1');
    expect(chainProblem({ version: 3, chain: [renameCompany, renameCompany] })).toBe('migration 1 is from 1: expected 2');
    expect(chainProblem({ version: 1, chain: [] })).toBeNull();
    expect(chainProblem({ version: 2, chain: [renameCompany] })).toBeNull();
  });

  it('migrateBody runs every step from the format given, and none when it is already the running one', () => {
    const state = at(2, 5_000);
    expect(migrateBody(asV1(state), 1, V6)).toEqual({ ok: true, body: JSON.parse(JSON.stringify(state)) });
    expect(migrateBody(asV2(state), 2, V6)).toEqual({ ok: true, body: JSON.parse(JSON.stringify(state)) });
    const current = JSON.parse(JSON.stringify(state)) as unknown;
    const same = migrateBody(current, 6, V6);
    expect(same.ok && same.body).toBe(current);
    expect(migrateBody(current, SAVE_VERSION, CURRENT_VERSIONING)).toEqual({ ok: true, body: current });
  });

  it('migrateBody refuses a format it has no path from, a broken chain, and a step that throws, without throwing', () => {
    const body = asV1(at(0));
    expect(migrateBody(body, 7, V6)).toEqual({ ok: false, problem: 'format 7 is newer than 6' });
    expect(migrateBody(body, 0, V6)).toEqual({ ok: false, problem: 'format 0 is not a format' });
    expect(migrateBody(body, 1.5, V6)).toEqual({ ok: false, problem: 'format 1.5 is not a format' });
    expect(migrateBody(body, 1, { version: 3, chain: [renameCompany] })).toEqual({ ok: false, problem: '1 migrations for format 3: expected 2' });
    // A format 2 body read as format 1 has no `company`: the first step throws.
    expect(migrateBody(asV2(at(0)), 1, V6)).toEqual({ ok: false, problem: 'migration from format 1 failed: no company' });
    const throwsText: Versioning = { version: 2, chain: [{ from: 1, migrate: () => { throw 'boom'; } }] };
    expect(migrateBody(body, 1, throwsText)).toEqual({ ok: false, problem: 'migration from format 1 failed: boom' });
  });

  it('migrateBody does not change the body it is given when the steps copy, as the stored text is never touched', () => {
    const body = asV1(at(1));
    const before = JSON.stringify(body);
    migrateBody(body, 1, V6);
    expect(JSON.stringify(body)).toBe(before);
  });
});

describe('statedVersion and metaStatedVersion read a version loosely, to tell a newer save from damage', () => {
  it('reads the version of this game’s save whatever else the header holds', () => {
    const state = at(0);
    expect(statedVersion(serialiseSave(state, { build: 'b', generation: 1 }))).toBe(SAVE_VERSION);
    expect(statedVersion(newerSave(state, 7))).toBe(7);
    expect(statedVersion(`${JSON.stringify({ format: SAVE_FORMAT, version: 9, newField: [1] })}\nwhatever`)).toBe(9);
    expect(statedVersion(JSON.stringify({ format: SAVE_FORMAT, version: 2 }))).toBe(2);
  });

  it('says nothing for anything else', () => {
    const header = (h: unknown) => `${JSON.stringify(h)}\n{}`;
    for (const raw of [
      null,
      '',
      'not json\n{}',
      header({ format: 'other', version: 2 }),
      header({ version: 2 }),
      header({ format: SAVE_FORMAT, version: 0 }),
      header({ format: SAVE_FORMAT, version: 2.5 }),
      header({ format: SAVE_FORMAT, version: '2' }),
      header([SAVE_FORMAT, 2]),
      header(null),
      header(`${SAVE_FORMAT}`),
      `${JSON.stringify({ format: SAVE_FORMAT, version: 2, pad: 'x'.repeat(4096) })}\n{}`,
    ])
      expect(statedVersion(raw)).toBeNull();
    const atLimit = newerSave(at(0));
    expect(statedVersion(atLimit.padEnd(MAX_SAVE_LENGTH, ' '))).toBe(SAVE_VERSION + 1);
    // A newer build may allow longer saves: past this build's limit the first line still says newer (R70).
    expect(statedVersion(atLimit.padEnd(MAX_SAVE_LENGTH + 1, ' '))).toBe(SAVE_VERSION + 1);
  });

  it('reads a header line of up to 4,096 characters, and a meta record up to its limit', () => {
    const line = (length: number) => {
      const bare = JSON.stringify({ format: SAVE_FORMAT, version: 2, pad: '' });
      return JSON.stringify({ format: SAVE_FORMAT, version: 2, pad: 'x'.repeat(length - bare.length) });
    };
    expect(line(4096)).toHaveLength(4096);
    expect(statedVersion(`${line(4096)}\n{}`)).toBe(2);
    expect(statedVersion(`${line(4097)}\n{}`)).toBeNull();
    // Past this build's own limit, as a newer build may write a longer record, up to a bound of its own.
    const meta = JSON.stringify({ version: 2 }).padEnd(MAX_META_LENGTH + 1, ' ');
    expect(metaStatedVersion(meta)).toBe(2);
    const longest = JSON.stringify({ version: 2 }).padEnd(MAX_NEWER_META_LENGTH, ' ');
    expect(metaStatedVersion(longest)).toBe(2);
    expect(metaStatedVersion(`${longest} `)).toBeNull();
  });

  it('reads a meta record’s version, a newer build’s included', () => {
    expect(metaStatedVersion(metaFor('a', 1))).toBe(1);
    expect(metaStatedVersion(JSON.stringify({ version: 2, slots: ['x'] }))).toBe(2);
    for (const raw of [null, '{', '[2]', 'null', '2', JSON.stringify({ version: 0 }), JSON.stringify({ version: 1.5 }), JSON.stringify({ version: '2' }), JSON.stringify({ version: 2, pad: 'x'.repeat(MAX_NEWER_META_LENGTH) })])
      expect(metaStatedVersion(raw)).toBeNull();
  });
});

describe('readStoredSave', () => {
  it('reads a save of the running format exactly as readSave does, not migrated', () => {
    const state = at(3, 1_234);
    const raw = serialiseSave(state, { build: BUILD, generation: 4 });
    const read = readStoredSave(raw);
    const plain = readSave(raw);
    expect(read).toEqual({ ok: true, header: plain.ok && plain.header, state, migratedFrom: null });
  });

  it('migrates an older save in memory, keeping every ledger balance, the day, merchants, staff, rules and name (P9)', () => {
    for (const days of [0, 1, 4]) {
      const state = at(days, 777);
      for (const [version, body] of [[1, asV1(state)], [2, asV2(state)]] as const) {
        const raw = stored(body, version, 3);
        const read = readStoredSave(raw, V6);
        expect(read.ok).toBe(true);
        if (!read.ok) continue;
        expect(read.migratedFrom).toBe(version);
        expect(read.header).toMatchObject({ version, generation: 3, day: state.clock.day });
        expect(read.state).toEqual(state);
        // The text stays as it was stored.
        expect(raw).toBe(stored(body, version, 3));
      }
    }
  });

  it('a save of the running format is not migrated, whichever build wrote it', () => {
    const state = at(1);
    const read = readStoredSave(stored(JSON.parse(JSON.stringify(state)), 6), V6);
    expect(read).toMatchObject({ ok: true, migratedFrom: null, state });
  });

  it('leaves a newer save unread, even one whose header this build cannot parse', () => {
    const state = at(1);
    expect(readStoredSave(newerSave(state))).toEqual({ ok: false, reason: 'newer version', version: SAVE_VERSION + 1 });
    expect(readStoredSave(stored(state, 7), V6)).toEqual({ ok: false, reason: 'newer version', version: 7 });
    expect(readStoredSave(`${JSON.stringify({ format: SAVE_FORMAT, version: 7, novel: true })}\n???`)).toEqual({ ok: false, reason: 'newer version', version: 7 });
    // One format ahead is newer; the running format is not.
    expect(readStoredSave(stored(JSON.parse(JSON.stringify(state)), 6), V6).ok).toBe(true);
  });

  it('refuses what it cannot read, with the reason and the version it says it has', () => {
    const state = at(1);
    const v1 = stored(asV1(state), 1);
    expect(readStoredSave(null)).toEqual({ ok: false, reason: 'missing', version: null });
    expect(readStoredSave('x'.repeat(MAX_SAVE_LENGTH + 1))).toEqual({ ok: false, reason: 'too long', version: null });
    expect(readStoredSave('not a save')).toEqual({ ok: false, reason: 'not a save', version: null });
    // This game's save format and version, but a header missing its other fields.
    expect(readStoredSave(`${JSON.stringify({ format: SAVE_FORMAT, version: 1 })}\n{}`)).toEqual({ ok: false, reason: 'not a save', version: 1 });
    expect(readStoredSave(v1.slice(0, -3), V6)).toEqual({ ok: false, reason: 'checksum mismatch', version: 1 });
    const notJson = `${JSON.stringify({ format: SAVE_FORMAT, version: 1, build: 'b', generation: 1, day: 1, checksum: checksum('{') })}\n{`;
    expect(readStoredSave(notJson, V6)).toEqual({ ok: false, reason: 'damaged body', version: 1 });
    // A format 2 body labelled format 1: the migration fails, and nothing half-migrated loads.
    expect(readStoredSave(stored(asV2(state), 1), V6)).toEqual({ ok: false, reason: 'migration failed', version: 1 });
    // Migrated, but not a game this build's schema accepts.
    expect(readStoredSave(stored({ ...asV2(state), extra: 1 }, 2), V6)).toEqual({ ok: false, reason: 'wrong shape', version: 2 });
    // Migrated, but the header's day is not the game's.
    expect(readStoredSave(stored(asV1(state), 1, 1, state.clock.day + 1), V6)).toEqual({ ok: false, reason: 'wrong shape', version: 1 });
    expect(state.clock.day).toBe(2);
    expect(readStoredSave(stored(asV1(state), 1, 1, state.clock.day - 1), V6)).toEqual({ ok: false, reason: 'wrong shape', version: 1 });
    // An old format the running build has no chain for (a chain that is broken).
    expect(readStoredSave(v1, { version: 3, chain: [renameCompany] })).toEqual({ ok: false, reason: 'migration failed', version: 1 });
  });

  it('refuses a prototype key in an older body before any migration runs', () => {
    let ran = false;
    const spy: Versioning = { version: 2, chain: [{ from: 1, migrate: (b) => ((ran = true), b) }] };
    const body = JSON.stringify(at(0)).replace('{', '{"__proto__":{"x":1},');
    const raw = `${JSON.stringify({ format: SAVE_FORMAT, version: 1, build: 'b', generation: 1, day: 1, checksum: checksum(body) })}\n${body}`;
    expect(readStoredSave(raw, spy)).toEqual({ ok: false, reason: 'damaged body', version: 1 });
    expect(ran).toBe(false);
  });
});

describe('loading and saving an older save (R69): migrated in memory, the original kept until the migrated save is written', () => {
  function olderInSlotA(state: GameState): MemoryStorage {
    const s = new MemoryStorage();
    s.items.set(SLOT_KEYS.a, stored(asV1(state), 1, 5));
    s.items.set(META_KEY, metaFor('a', 5, state.clock.day));
    return s;
  }

  it('loads the migrated game as the current save, without writing anything', () => {
    const state = at(2, 9_000);
    const s = olderInSlotA(state);
    const before = snapshot(s);
    const loaded = loadGame(s, V6);
    expect(loaded).toMatchObject({ kind: 'current', migratedFrom: 1, position: { slot: 'a', generation: 5 } });
    expect(gameOf(loaded)).toBe(loaded);
    expect(loaded.kind === 'current' && loaded.state).toEqual(state);
    expect(saveKeysFor(loaded)).toBe(MAIN_KEYS);
    expect(s.writes).toEqual([]);
    expect(snapshot(s)).toEqual(before);
  });

  it('the save that writes the migrated game goes to the other slot; the original stays as stored until then and after', () => {
    const state = at(2, 9_000);
    const s = olderInSlotA(state);
    const original = s.items.get(SLOT_KEYS.a);
    const loaded = loadGame(s, V6);
    if (loaded.kind !== 'current') throw new Error('not loaded');
    const saver = createSaver(s, BUILD, loaded.position);

    // Storage refuses: nothing changes, and the original still loads.
    s.writesLeft = 0;
    expect(saver.save(loaded.state)).toBe(false);
    expect(s.items.get(SLOT_KEYS.a)).toBe(original);
    expect(loadGame(s, V6)).toMatchObject({ kind: 'current', migratedFrom: 1, position: { slot: 'a', generation: 5 } });

    // Torn: the slot is written but the meta record is not. The meta record still points at the original.
    s.writesLeft = 1;
    expect(saver.save(loaded.state)).toBe(false);
    expect(s.items.get(SLOT_KEYS.a)).toBe(original);
    expect(JSON.parse(s.items.get(META_KEY) as string)).toMatchObject({ current: 'a', generation: 5 });
    expect(loadGame(s, V6)).toMatchObject({ kind: 'current', migratedFrom: 1, position: { slot: 'a' } });

    // Written: the meta record points at the migrated save in the other slot, and the original is still the backup.
    s.writesLeft = null;
    s.writes = [];
    expect(saver.save(loaded.state)).toBe(true);
    expect(s.writes).toEqual([SLOT_KEYS.b, META_KEY]);
    expect(s.items.get(SLOT_KEYS.a)).toBe(original);
    expect(JSON.parse(s.items.get(META_KEY) as string)).toMatchObject({ current: 'b', generation: 6 });
    const migrated = readSave(s.items.get(SLOT_KEYS.b) ?? null);
    expect(migrated).toMatchObject({ ok: true, header: { version: SAVE_VERSION, generation: 6 } });
    expect(migrated.ok && migrated.state).toEqual(state);
    // The running build reads the migrated save as its own format.
    expect(loadGame(s)).toMatchObject({ kind: 'current', migratedFrom: null, position: { slot: 'b', generation: 6 } });
    // Should the migrated save be damaged, the original is the backup, migrated again.
    s.items.set(SLOT_KEYS.b, 'damaged');
    const fallback = loadGame(s, V6);
    expect(fallback).toMatchObject({ kind: 'backup', migratedFrom: 1, why: 'not a save', position: { slot: 'a', generation: 5 } });
    expect(fallback.kind === 'backup' && fallback.state).toEqual(state);
  });

  it('with no meta record, an older save is still found and migrated', () => {
    const state = at(1);
    const s = new MemoryStorage();
    s.items.set(SLOT_KEYS.b, stored(asV2(state), 2, 3));
    expect(loadGame(s, V6)).toMatchObject({ kind: 'backup', why: 'no save record', migratedFrom: 2, position: { slot: 'b', generation: 3 } });
  });

  it('an older save whose migration fails is not loaded; the backup is, and with none the data is kept as a code', () => {
    const state = at(1);
    const s = new MemoryStorage();
    const bad = stored(asV2(state), 1, 2);
    s.items.set(SLOT_KEYS.a, bad);
    s.items.set(META_KEY, metaFor('a', 2));
    expect(loadGame(s, V6)).toMatchObject({ kind: 'unreadable' });
    const unreadable = loadGame(s, V6);
    expect(unreadable.kind === 'unreadable' && readUnreadableCode(unreadable.code)).toEqual({ meta: metaFor('a', 2), a: bad, b: null });
    s.items.set(SLOT_KEYS.b, stored(asV1(at(0)), 1, 1));
    expect(loadGame(s, V6)).toMatchObject({ kind: 'backup', why: 'migration failed', migratedFrom: 1, position: { slot: 'b', generation: 1 } });
    expect(s.writes).toEqual([]);
  });
});

describe('a save from a newer build (R70): left untouched, and a new game played in separate slots', () => {
  const OWN_KEYS = separateKeys(SAVE_VERSION);
  const NEXT = SAVE_VERSION + 1;

  it('the separate slots are named by format, apart from the main ones', () => {
    expect(MAIN_KEYS).toEqual({ a: 'float.founder.save.a', b: 'float.founder.save.b', meta: 'float.founder.save.meta' });
    expect(separateKeys(1)).toEqual({ a: 'float.founder.save.v1.a', b: 'float.founder.save.v1.b', meta: 'float.founder.save.v1.meta' });
    expect(separateKeys(4).meta).toBe('float.founder.save.v4.meta');
    expect(Object.isFrozen(MAIN_KEYS) && Object.isFrozen(separateKeys(1))).toBe(true);
  });

  function newerInMain(): MemoryStorage {
    const s = new MemoryStorage();
    s.items.set(SLOT_KEYS.a, newerSave(at(3), NEXT, 8));
    s.items.set(META_KEY, metaFor('a', 8, 4));
    return s;
  }

  it('says the save is newer, with its version, and finds no game in the separate slots at first', () => {
    const s = newerInMain();
    const loaded = loadGame(s);
    expect(loaded).toEqual({ kind: 'newer', version: NEXT, keys: OWN_KEYS, game: { kind: 'none' } });
    expect(gameOf(loaded)).toEqual({ kind: 'none' });
    expect(saveKeysFor(loaded)).toEqual(OWN_KEYS);
    expect(s.writes).toEqual([]);
  });

  it('a new game saves only in the separate slots: the newer save, its backup and meta record stay as they were', () => {
    const s = newerInMain();
    s.items.set(SLOT_KEYS.b, newerSave(at(2), NEXT, 7));
    const before = snapshot(s);
    const loaded = loadGame(s);
    const game = gameOf(loaded);
    const saver = createSaver(s, BUILD, game.kind === 'current' || game.kind === 'backup' ? game.position : null, saveKeysFor(loaded));
    const fresh = createInitialState(77, PARAMS);
    expect(saver.save(fresh)).toBe(true);
    expect(saver.save(tick(fresh, 1_000, PARAMS).state)).toBe(true);
    expect(s.writes).toEqual([OWN_KEYS.a, OWN_KEYS.meta, OWN_KEYS.b, OWN_KEYS.meta]);
    for (const key of [SLOT_KEYS.a, SLOT_KEYS.b, META_KEY]) expect(s.items.get(key)).toBe(before.get(key));

    // The next visit still says so, and continues the game played here.
    const again = loadGame(s);
    expect(again).toMatchObject({ kind: 'newer', version: NEXT, keys: OWN_KEYS, game: { kind: 'current', migratedFrom: null, position: { slot: 'b', generation: 2 } } });
    expect(gameOf(again).kind === 'current' && (gameOf(again) as { state: GameState }).state).toEqual(tick(fresh, 1_000, PARAMS).state);
    // A save after that continues in the separate slots.
    const g = gameOf(again);
    const next = createSaver(s, BUILD, g.kind === 'current' ? g.position : null, saveKeysFor(again));
    s.writes = [];
    expect(next.save(fresh)).toBe(true);
    expect(s.writes).toEqual([OWN_KEYS.a, OWN_KEYS.meta]);
    for (const key of [SLOT_KEYS.a, SLOT_KEYS.b, META_KEY]) expect(s.items.get(key)).toBe(before.get(key));
  });

  it('is newer if either main slot is, whichever the meta record points at, and gives the newest version', () => {
    const current = serialiseSave(at(1), { build: BUILD_ID, generation: 3 });
    const s = new MemoryStorage();
    s.items.set(SLOT_KEYS.a, current);
    s.items.set(SLOT_KEYS.b, newerSave(at(1), SAVE_VERSION + 1, 2));
    s.items.set(META_KEY, metaFor('a', 3));
    expect(loadGame(s)).toMatchObject({ kind: 'newer', version: SAVE_VERSION + 1 });
    s.items.set(SLOT_KEYS.a, newerSave(at(1), SAVE_VERSION + 3, 4));
    expect(loadGame(s)).toMatchObject({ kind: 'newer', version: SAVE_VERSION + 3 });
    s.items.set(SLOT_KEYS.a, current);
    s.items.set(SLOT_KEYS.b, current.replace(`"generation":3`, `"generation":2`));
    expect(loadGame(s)).toMatchObject({ kind: 'current', position: { slot: 'a' } });
  });

  it('is newer when only the meta record is, with no version to give', () => {
    const s = new MemoryStorage();
    s.items.set(META_KEY, JSON.stringify({ version: META_VERSION + 1, slots: 3 }));
    expect(loadGame(s)).toEqual({ kind: 'newer', version: null, keys: OWN_KEYS, game: { kind: 'none' } });
    // A meta record of this build's version is not newer, even one this build cannot parse.
    s.items.set(META_KEY, JSON.stringify({ version: META_VERSION, junk: true }));
    expect(loadGame(s).kind).toBe('unreadable');
    s.items.set(SLOT_KEYS.a, serialiseSave(at(0), { build: BUILD_ID, generation: 1 }));
    expect(loadGame(s)).toMatchObject({ kind: 'backup', why: 'no save record' });
  });

  it('a damaged save or meta record is not taken for a newer one', () => {
    const s = new MemoryStorage();
    s.items.set(SLOT_KEYS.a, 'junk');
    s.items.set(META_KEY, 'junk');
    expect(loadGame(s).kind).toBe('unreadable');
  });

  it('the separate slots are read as any slots are: a backup when the current one is damaged', () => {
    const s = newerInMain();
    const keys = separateKeys(SAVE_VERSION);
    const saver = createSaver(s, BUILD, null, keys);
    saver.save(at(0));
    saver.save(at(1));
    s.items.set(keys.b, 'damaged');
    expect(loadGame(s)).toMatchObject({ kind: 'newer', game: { kind: 'backup', position: { slot: 'a', generation: 1 } } });
    s.items.set(keys.a, 'damaged');
    const lost = loadGame(s);
    expect(lost.kind === 'newer' && lost.game.kind).toBe('unreadable');
  });

  it('separate slots that refuse to be read leave a new game to start, and the newer save still untouched', () => {
    const s = newerInMain();
    const refusing: SaveStorage = {
      getItem: (key) => {
        if (key.startsWith('float.founder.save.v')) throw new Error('SecurityError');
        return s.getItem(key);
      },
      setItem: (key, value) => s.setItem(key, value),
    };
    expect(loadGame(refusing)).toEqual({ kind: 'newer', version: NEXT, keys: OWN_KEYS, game: { kind: 'none' } });
  });

  it('freshPosition and the saver look only at the keys they are given', () => {
    const s = new MemoryStorage();
    s.items.set(SLOT_KEYS.a, serialiseSave(at(0), { build: BUILD, generation: 9 }));
    s.items.set(META_KEY, metaFor('a', 9));
    const keys: SaveKeys = separateKeys(1);
    expect(freshPosition(s, keys)).toEqual({ slot: 'b', generation: 0 });
    expect(freshPosition(s)).toEqual({ slot: 'a', generation: 9 });
    s.items.set(keys.b, serialiseSave(at(0), { build: BUILD, generation: 4 }));
    expect(freshPosition(s, keys)).toEqual({ slot: 'b', generation: 4 });
    expect(createSaver(s, BUILD, null, keys).save(at(1))).toBe(true);
    expect(s.writes).toEqual([keys.a, keys.meta]);
    expect(JSON.parse(s.items.get(keys.meta) as string)).toMatchObject({ current: 'a', generation: 5 });
  });
});
