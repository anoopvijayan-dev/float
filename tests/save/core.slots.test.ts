// The current and backup slots, the meta record and loading (R65, R68): each save goes to the slot
// that does not hold the last good save, then the meta record points at it; a torn save leaves the
// last good save current; an unreadable current save gives way to the backup, said so; and when
// nothing can be read, the data comes back as a save code.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { loadGame, readUnreadableCode, unreadableCode, UNREADABLE_PREFIX } from '../../src/save/load.ts';
import { MAX_META_LENGTH, createSaver, freshPosition, parseMeta } from '../../src/save/slots.ts';
import { readHeader, serialiseSave } from '../../src/save/serialise.ts';
import { META_KEY, SLOT_KEYS } from '../../src/save/storage.ts';
import { tick } from '../../src/sim/core.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { MemoryStorage } from './memory-storage.ts';

const BUILD = 'test-build';
const DAY = PARAMS.clock.realMsPerBusinessDay;
const start = createInitialState(11, PARAMS);
/** The game `days` business days and `ms` on from the start. */
const at = (days: number, ms = 0): GameState => tick(start, days * DAY + ms, PARAMS).state;

const meta = (s: MemoryStorage) => JSON.parse(s.items.get(META_KEY) ?? 'null');
const slotGen = (s: MemoryStorage, slot: 'a' | 'b') => readHeader(s.items.get(SLOT_KEYS[slot]) ?? null)?.generation ?? null;
const damage = (s: MemoryStorage, slot: 'a' | 'b') => s.items.set(SLOT_KEYS[slot], (s.items.get(SLOT_KEYS[slot]) as string).slice(0, -5));

describe('parseMeta', () => {
  const good = { version: 1, build: 'b', generation: 4, current: 'b', day: 9 };
  it('reads a good record', () => expect(parseMeta(JSON.stringify(good))).toEqual(good));
  it('refuses anything else', () => {
    const bad: unknown[] = [
      { ...good, version: 2 },
      { ...good, build: 3 },
      { ...good, build: 'x'.repeat(65) },
      { ...good, generation: 0 },
      { ...good, generation: 2.5 },
      { ...good, current: 'c' },
      { ...good, day: 0 },
      { ...good, extra: true },
      [good],
      null,
    ];
    for (const value of bad) expect(parseMeta(JSON.stringify(value))).toBeNull();
    const short: Record<string, unknown> = { ...good };
    delete short.day;
    expect(parseMeta(JSON.stringify(short))).toBeNull();
    expect(parseMeta('{')).toBeNull();
    expect(parseMeta(null)).toBeNull();
    expect(parseMeta(JSON.stringify({ ...good, build: 'x'.repeat(64) }))).not.toBeNull();
    expect(parseMeta(JSON.stringify({ ...good, generation: 1, day: 1 }))).not.toBeNull();
    const long = JSON.stringify({ ...good, build: 'x'.repeat(MAX_META_LENGTH) });
    expect(parseMeta(long)).toBeNull();
    // A good record padded with whitespace: read at the limit, refused one past it.
    const padded = JSON.stringify(good).padEnd(MAX_META_LENGTH, ' ');
    expect(parseMeta(padded)).toEqual(good);
    expect(parseMeta(padded + ' ')).toBeNull();
  });
});

describe('createSaver', () => {
  it('alternates slots, one generation on each time, then points the meta record at the new save', () => {
    const s = new MemoryStorage();
    const saver = createSaver(s, BUILD, null);
    expect(saver.last).toBeNull();
    expect(saver.save(at(0, 1000))).toBe(true);
    expect(s.writes).toEqual([SLOT_KEYS.a, META_KEY]);
    expect(meta(s)).toEqual({ version: 1, build: BUILD, generation: 1, current: 'a', day: 1 });
    expect(saver.last).toEqual({ slot: 'a', generation: 1 });

    expect(saver.save(at(1, 5))).toBe(true);
    expect(s.writes).toEqual([SLOT_KEYS.a, META_KEY, SLOT_KEYS.b, META_KEY]);
    expect(meta(s)).toEqual({ version: 1, build: BUILD, generation: 2, current: 'b', day: 2 });
    // The first save is now the backup, untouched.
    expect(slotGen(s, 'a')).toBe(1);

    expect(saver.save(at(2))).toBe(true);
    expect(meta(s)).toMatchObject({ generation: 3, current: 'a', day: 3 });
    expect(slotGen(s, 'a')).toBe(3);
    expect(slotGen(s, 'b')).toBe(2);
  });

  it('a slot write that fails changes nothing, and the next save tries the same slot', () => {
    const s = new MemoryStorage();
    const saver = createSaver(s, BUILD, null);
    saver.save(at(0, 1000));
    const before = new Map(s.items);
    s.writesLeft = 0;
    expect(saver.save(at(1))).toBe(false);
    expect(s.items).toEqual(before);
    expect(saver.last).toEqual({ slot: 'a', generation: 1 });
    s.writesLeft = null;
    expect(saver.save(at(1))).toBe(true);
    expect(meta(s)).toMatchObject({ generation: 2, current: 'b' });
  });

  it('a save torn between the slot and the meta record leaves the last good save current, and the one before it as the backup', () => {
    const s = new MemoryStorage();
    const saver = createSaver(s, BUILD, null);
    saver.save(at(0, 1000));
    saver.save(at(1));
    // The slot write goes through, then the tab dies before the meta record.
    s.writesLeft = 1;
    expect(saver.save(at(2))).toBe(false);
    expect(meta(s)).toMatchObject({ generation: 2, current: 'b' });
    expect(saver.last).toEqual({ slot: 'b', generation: 2 });
    const loaded = loadGame(s);
    expect(loaded.kind).toBe('current');
    if (loaded.kind === 'current') expect(loaded.state).toStrictEqual(at(1));
  });

  it('after loading the backup, saves into the unreadable slot and keeps the good one', () => {
    const s = new MemoryStorage();
    const first = createSaver(s, BUILD, null);
    first.save(at(0, 1000));
    first.save(at(1));
    damage(s, 'b');
    const loaded = loadGame(s);
    expect(loaded.kind).toBe('backup');
    if (loaded.kind !== 'backup') return;
    expect(loaded.position).toEqual({ slot: 'a', generation: 1 });
    const saver = createSaver(s, BUILD, loaded.position);
    expect(saver.save(at(2))).toBe(true);
    expect(meta(s)).toMatchObject({ current: 'b', generation: 2 });
    expect(slotGen(s, 'a')).toBe(1);
    expect(loadGame(s)).toMatchObject({ kind: 'current', position: { slot: 'b', generation: 2 } });
  });

  it('with nothing readable known, writes above every stored generation into the older slot', () => {
    const s = new MemoryStorage();
    expect(freshPosition(s)).toEqual({ slot: 'b', generation: 0 });
    s.items.set(SLOT_KEYS.a, serialiseSave(start, { build: BUILD, generation: 7 }));
    s.items.set(SLOT_KEYS.b, serialiseSave(start, { build: BUILD, generation: 4 }));
    s.items.set(META_KEY, JSON.stringify({ version: 1, build: BUILD, generation: 9, current: 'a', day: 1 }));
    expect(freshPosition(s)).toEqual({ slot: 'a', generation: 9 });
    const saver = createSaver(s, BUILD, null);
    saver.save(at(3));
    expect(meta(s)).toMatchObject({ generation: 10, current: 'b' });
    expect(slotGen(s, 'a')).toBe(7);
    // The newer slot is b: the next fresh start goes to a.
    s.items.set(SLOT_KEYS.a, serialiseSave(start, { build: BUILD, generation: 12 }));
    expect(freshPosition(s)).toEqual({ slot: 'a', generation: 12 });
    s.items.set(SLOT_KEYS.b, serialiseSave(start, { build: BUILD, generation: 12 }));
    expect(freshPosition(s)).toEqual({ slot: 'b', generation: 12 });
  });

  it('with nothing readable, a torn save is retried into the same slot, so the other unreadable slot survives until a save succeeds', () => {
    // Found by the slots sweep in core.sweep.test.ts (seed 20261206, run 104): before the fix, the
    // second torn save went to the other slot and overwrote the rest of the unreadable data.
    const s = new MemoryStorage();
    const saver = createSaver(s, BUILD, null);
    saver.save(at(0, 1000));
    saver.save(at(1));
    damage(s, 'a');
    damage(s, 'b');
    const unreadable = loadGame(s);
    expect(unreadable.kind).toBe('unreadable');
    const fresh = createSaver(s, BUILD, null);
    const kept = s.items.get(SLOT_KEYS.b);
    s.writesLeft = 1;
    expect(fresh.save(at(2))).toBe(false);
    s.writesLeft = 1;
    expect(fresh.save(at(3))).toBe(false);
    s.writesLeft = null;
    expect(s.writes.slice(-2)).toEqual([SLOT_KEYS.a, SLOT_KEYS.a]);
    expect(s.items.get(SLOT_KEYS.b)).toBe(kept);
    expect(fresh.save(at(4))).toBe(true);
    expect(meta(s)).toMatchObject({ current: 'a', generation: 3 });
  });

  it('storage that refuses reads counts as empty when finding where to start', () => {
    const s = new MemoryStorage();
    s.failReads = true;
    expect(freshPosition(s)).toEqual({ slot: 'b', generation: 0 });
  });
});

describe('loadGame', () => {
  it('nothing saved, or no storage, is a new game', () => {
    expect(loadGame(new MemoryStorage())).toEqual({ kind: 'none' });
    expect(loadGame(null)).toEqual({ kind: 'none' });
    const refusing = new MemoryStorage();
    createSaver(refusing, BUILD, null).save(at(1));
    refusing.failReads = true;
    expect(loadGame(refusing)).toEqual({ kind: 'none' });
  });

  it('loads the current save, exactly as saved', () => {
    const s = new MemoryStorage();
    const saver = createSaver(s, BUILD, null);
    saver.save(at(0, 1000));
    saver.save(at(1, 2345));
    const loaded = loadGame(s);
    expect(loaded.kind).toBe('current');
    if (loaded.kind !== 'current') return;
    expect(loaded.state).toStrictEqual(at(1, 2345));
    expect(loaded.position).toEqual({ slot: 'b', generation: 2 });
    expect(loaded.header).toMatchObject({ generation: 2, day: 2, build: BUILD });
  });

  it('loads the backup made at the previous save when the current one cannot be read, and says why', () => {
    const s = new MemoryStorage();
    const saver = createSaver(s, BUILD, null);
    saver.save(at(0, 1000));
    saver.save(at(1));
    damage(s, 'b');
    const loaded = loadGame(s);
    expect(loaded).toMatchObject({ kind: 'backup', why: 'checksum mismatch', position: { slot: 'a', generation: 1 } });
    if (loaded.kind === 'backup') expect(loaded.state).toStrictEqual(at(0, 1000));
    // Loading never writes.
    expect(s.writes).toHaveLength(4);
  });

  it('loads the backup when the current slot is missing', () => {
    const s = new MemoryStorage();
    const saver = createSaver(s, BUILD, null);
    saver.save(at(0, 1000));
    saver.save(at(1));
    s.items.delete(SLOT_KEYS.b);
    expect(loadGame(s)).toMatchObject({ kind: 'backup', why: 'missing', position: { slot: 'a' } });
  });

  it('with no readable meta record, loads the newest readable slot and calls it the backup', () => {
    const s = new MemoryStorage();
    const saver = createSaver(s, BUILD, null);
    saver.save(at(0, 1000));
    saver.save(at(1));
    s.items.set(META_KEY, '{oops');
    const loaded = loadGame(s);
    expect(loaded).toMatchObject({ kind: 'backup', why: 'no save record', position: { slot: 'b', generation: 2 } });
    if (loaded.kind === 'backup') expect(loaded.state).toStrictEqual(at(1));
    damage(s, 'b');
    expect(loadGame(s)).toMatchObject({ kind: 'backup', position: { slot: 'a', generation: 1 } });
    s.items.delete(META_KEY);
    expect(loadGame(s)).toMatchObject({ kind: 'backup', position: { slot: 'a', generation: 1 } });
    // Generations order the slots, not their names.
    s.items.set(SLOT_KEYS.b, serialiseSave(at(3), { build: BUILD, generation: 5 }));
    expect(loadGame(s)).toMatchObject({ kind: 'backup', position: { slot: 'b', generation: 5 } });
  });

  it('when neither can be read, offers the data as a save code that carries it exactly', () => {
    const s = new MemoryStorage();
    const saver = createSaver(s, BUILD, null);
    saver.save(at(0, 1000));
    saver.save(at(1));
    damage(s, 'a');
    damage(s, 'b');
    const loaded = loadGame(s);
    expect(loaded.kind).toBe('unreadable');
    if (loaded.kind !== 'unreadable') return;
    expect(loaded.code.startsWith(UNREADABLE_PREFIX)).toBe(true);
    expect(loaded.code.slice(UNREADABLE_PREFIX.length)).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(readUnreadableCode(loaded.code)).toEqual({ meta: s.items.get(META_KEY), a: s.items.get(SLOT_KEYS.a), b: s.items.get(SLOT_KEYS.b) });
    // Without a meta record too.
    s.items.delete(META_KEY);
    const bare = loadGame(s);
    expect(bare.kind).toBe('unreadable');
    if (bare.kind === 'unreadable') expect(readUnreadableCode(bare.code)).toEqual({ meta: null, a: s.items.get(SLOT_KEYS.a), b: s.items.get(SLOT_KEYS.b) });
    // A meta record alone is data too.
    const only = new MemoryStorage();
    only.items.set(META_KEY, 'junk');
    const junk = loadGame(only);
    expect(junk.kind).toBe('unreadable');
    if (junk.kind === 'unreadable') expect(readUnreadableCode(junk.code)).toEqual({ meta: 'junk', a: null, b: null });
  });

  it('save codes for unreadable data keep any text, and other text is not one', () => {
    const raw = { meta: 'ü€😀', a: '<script>alert(1)</script>\n', b: null };
    expect(readUnreadableCode(unreadableCode(raw))).toEqual(raw);
    expect(readUnreadableCode('founder-unreadable-1.!!!')).toBeNull();
    expect(readUnreadableCode('something else')).toBeNull();
    expect(readUnreadableCode(UNREADABLE_PREFIX + btoa('{"meta":1,"a":null,"b":null}'))).toBeNull();
    expect(readUnreadableCode(UNREADABLE_PREFIX + btoa('null'))).toBeNull();
  });
});
