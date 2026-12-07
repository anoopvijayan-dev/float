// Two tabs on one save (R72): only the tab the player made active last saves. Each tab here is a
// saver and a tab saver over one shared storage, as two tabs share the browser's. A claim (play
// starting, a continue, a loaded code, "save this tab instead") writes one generation above every one
// stored; any other save first checks that the meta record still points at this tab's last save,
// and a tab that finds another's there stops saving and says so.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { loadGame } from '../../src/save/load.ts';
import { SAVE_VERSION, readHeader, serialiseSave } from '../../src/save/serialise.ts';
import { MAIN_KEYS, createSaver, currentPosition, separateKeys } from '../../src/save/slots.ts';
import { META_KEY, SLOT_KEYS } from '../../src/save/storage.ts';
import { createTabSaver, type SaveStatus } from '../../src/save/tabs.ts';
import { tick } from '../../src/sim/core.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { MemoryStorage } from './memory-storage.ts';

const BUILD = 'test-build';
const DAY = PARAMS.clock.realMsPerBusinessDay;
const start = createInitialState(21, PARAMS);
const at = (days: number, ms = 0): GameState => tick(start, days * DAY + ms, PARAMS).state;
const named = (name: string, days = 0): GameState => ({ ...at(days), companyName: name });

/** A save as a newer build would write it (R70). */
const newerSave = (raw: string) => raw.replace(`"version":${SAVE_VERSION},`, `"version":${SAVE_VERSION + 1},`);
const meta = (s: MemoryStorage) => JSON.parse(s.items.get(META_KEY) ?? 'null');
const slotGen = (s: MemoryStorage, slot: 'a' | 'b') => readHeader(s.items.get(SLOT_KEYS[slot]) ?? null)?.generation ?? null;

function tab(s: MemoryStorage) {
  const found = loadGame(s);
  const saver = createSaver(s, BUILD, found.kind === 'current' || found.kind === 'backup' ? found.position : null);
  const tabSaver = createTabSaver(s, saver);
  const seen: SaveStatus[] = [];
  tabSaver.onChange((status) => seen.push(status));
  return { saver, tabSaver, seen };
}

const continued = (s: MemoryStorage) => {
  const found = loadGame(s);
  return found.kind === 'current' ? found.state.companyName : null;
};

describe('currentPosition', () => {
  it('is the slot the meta record points at, at the highest generation stored', () => {
    const s = new MemoryStorage();
    expect(currentPosition(s)).toEqual({ slot: 'b', generation: 0 });
    s.items.set(SLOT_KEYS.a, serialiseSave(start, { build: BUILD, generation: 7 }));
    s.items.set(SLOT_KEYS.b, serialiseSave(start, { build: BUILD, generation: 8 }));
    s.items.set(META_KEY, JSON.stringify({ version: 1, build: BUILD, generation: 7, current: 'a', day: 1 }));
    // A save torn after its slot write (b, generation 8): the meta record still says a.
    expect(currentPosition(s)).toEqual({ slot: 'a', generation: 8 });
    s.items.set(META_KEY, JSON.stringify({ version: 1, build: BUILD, generation: 9, current: 'b', day: 1 }));
    expect(currentPosition(s)).toEqual({ slot: 'b', generation: 9 });
    // No readable meta record: as freshPosition.
    s.items.set(META_KEY, 'not a record');
    expect(currentPosition(s)).toEqual({ slot: 'b', generation: 8 });
  });

  it('when the save the meta record points at cannot be read and the other can, is the readable one, so a claim keeps it as the backup (R68)', () => {
    const s = new MemoryStorage();
    s.items.set(SLOT_KEYS.a, serialiseSave(start, { build: BUILD, generation: 3 }));
    s.items.set(SLOT_KEYS.b, serialiseSave(start, { build: BUILD, generation: 4 }).slice(0, -20));
    s.items.set(META_KEY, JSON.stringify({ version: 1, build: BUILD, generation: 4, current: 'b', day: 1 }));
    expect(currentPosition(s)).toEqual({ slot: 'a', generation: 4 });
    const good = s.items.get(SLOT_KEYS.a);
    expect(createSaver(s, BUILD, { slot: 'a', generation: 3 }).claim(named('Backup'))).toBe('saved');
    expect(s.items.get(SLOT_KEYS.a)).toBe(good);
    expect(meta(s)).toMatchObject({ generation: 5, current: 'b' });
    expect(continued(s)).toBe('Backup');
    // Neither readable: the slot the record points at, as before.
    s.items.set(SLOT_KEYS.a, 'damaged');
    s.items.set(SLOT_KEYS.b, 'damaged');
    expect(currentPosition(s)).toEqual({ slot: 'b', generation: 5 });
  });
});

describe('Saver.claim', () => {
  it('writes above every stored generation into the slot the meta record does not point at, whatever this saver last wrote', () => {
    const s = new MemoryStorage();
    const a = createSaver(s, BUILD, null);
    const b = createSaver(s, BUILD, null);
    expect(a.claim(named('A'))).toBe('saved');
    expect(meta(s)).toMatchObject({ generation: 1, current: 'a' });
    expect(b.claim(named('B'))).toBe('saved');
    expect(meta(s)).toMatchObject({ generation: 2, current: 'b' });
    expect(b.last).toEqual({ slot: 'b', generation: 2 });
    // A's own position is behind; a claim does not use it.
    expect(a.claim(named('A2'))).toBe('saved');
    expect(meta(s)).toMatchObject({ generation: 3, current: 'a' });
    expect(slotGen(s, 'b')).toBe(2);
    expect(a.write(named('A3'))).toBe('saved');
    expect(meta(s)).toMatchObject({ generation: 4, current: 'b' });
  });

  it('says why a save was not written: storage refused, or a newer build saved there', () => {
    const s = new MemoryStorage();
    const saver = createSaver(s, BUILD, null);
    s.writesLeft = 0;
    expect(saver.claim(at(0))).toBe('failed');
    expect(saver.write(at(0))).toBe('failed');
    s.writesLeft = null;
    s.items.set(SLOT_KEYS.b, newerSave(serialiseSave(start, { build: BUILD, generation: 1 })));
    expect(saver.write(at(0))).toBe('newer');
    expect(saver.claim(at(0))).toBe('newer');
    expect(s.writes).toEqual([]);
  });
});

describe('createTabSaver: two tabs (R72)', () => {
  it('the tab that claimed last is the only one that saves; the other stops, says so once, and writes nothing more', () => {
    const s = new MemoryStorage();
    const a = tab(s);
    expect(a.tabSaver.status).toBe('idle');
    expect(a.tabSaver.claim(named('Tab A'))).toBe(true);
    expect(a.tabSaver.status).toBe('saving');
    expect(a.tabSaver.save(named('Tab A', 1))).toBe(true);
    expect(meta(s)).toMatchObject({ generation: 2 });

    const b = tab(s);
    expect(b.tabSaver.claim(named('Code Co'))).toBe(true);
    expect(meta(s)).toMatchObject({ generation: 3 });

    const writes = s.writes.length;
    expect(a.tabSaver.save(named('Tab A', 2))).toBe(false);
    expect(a.tabSaver.status).toBe('other-tab');
    expect(a.seen).toEqual(['saving', 'other-tab']);
    // Stopped: later saves write nothing, and the status is not raised again.
    expect(a.tabSaver.save(named('Tab A', 3))).toBe(false);
    expect(a.seen).toEqual(['saving', 'other-tab']);
    expect(s.writes.length).toBe(writes);
    expect(continued(s)).toBe('Code Co');

    // B goes on saving.
    expect(b.tabSaver.save(named('Code Co', 1))).toBe(true);
    expect(meta(s)).toMatchObject({ generation: 4 });
    expect(b.tabSaver.status).toBe('saving');
  });

  it('a stopped tab saves again only when the player claims it, and then the other tab stops', () => {
    const s = new MemoryStorage();
    const a = tab(s);
    const b = tab(s);
    a.tabSaver.claim(named('A'));
    b.tabSaver.claim(named('B'));
    expect(a.tabSaver.save(named('A', 1))).toBe(false);
    expect(a.tabSaver.claim(named('A', 1))).toBe(true);
    expect(a.tabSaver.status).toBe('saving');
    expect(a.seen).toEqual(['saving', 'other-tab', 'saving']);
    expect(continued(s)).toBe('A');
    expect(b.tabSaver.save(named('B', 1))).toBe(false);
    expect(b.tabSaver.status).toBe('other-tab');
    // B's last save is kept as the backup, untouched by A's claim.
    expect(meta(s)).toMatchObject({ generation: 3, current: 'a' });
    expect(slotGen(s, 'b')).toBe(2);
  });

  it('a claim storage refused does not hold the save: if another tab saves first, this one stops without writing (hardening, sweep seed 1515769498)', () => {
    const s = new MemoryStorage();
    const a = tab(s);
    a.tabSaver.claim(named('A'));
    // B opens on A's save, and its claim is refused (storage full).
    const b = tab(s);
    s.writesLeft = 0;
    expect(b.tabSaver.claim(named('B'))).toBe(false);
    expect(b.tabSaver.status).toBe('unavailable');
    s.writesLeft = null;
    expect(a.tabSaver.save(named('A', 1))).toBe(true);
    const writes = s.writes.length;
    expect(b.tabSaver.save(named('B', 1))).toBe(false);
    expect(b.tabSaver.status).toBe('other-tab');
    expect(s.writes.length).toBe(writes);
    expect(continued(s)).toBe('A');
  });

  it('a claim storage refused is tried again at the next save while nobody else has saved, and then holds the save', () => {
    const s = new MemoryStorage();
    const a = tab(s);
    a.tabSaver.claim(named('A'));
    const b = tab(s);
    // Torn: the slot write goes through, the meta record's is refused.
    s.writesLeft = 1;
    expect(b.tabSaver.claim(named('B'))).toBe(false);
    s.writesLeft = null;
    expect(b.tabSaver.save(named('B', 1))).toBe(true);
    expect(b.tabSaver.status).toBe('saving');
    expect(continued(s)).toBe('B');
    // Above the torn write's generation 2 as well as the meta record's 1.
    expect(meta(s)).toMatchObject({ generation: 3 });
    expect(a.tabSaver.save(named('A', 1))).toBe(false);
    expect(a.tabSaver.status).toBe('other-tab');
  });

  it('a save with no claim yet is a claim', () => {
    const s = new MemoryStorage();
    const a = tab(s);
    const b = tab(s);
    a.tabSaver.claim(named('A'));
    expect(b.tabSaver.save(named('B'))).toBe(true);
    expect(b.tabSaver.status).toBe('saving');
    expect(meta(s)).toMatchObject({ generation: 2 });
  });

  it('one tab alone saves at every save, alternating slots as before', () => {
    const s = new MemoryStorage();
    const a = tab(s);
    a.tabSaver.claim(at(0));
    for (let day = 1; day <= 5; day++) expect(a.tabSaver.save(at(day))).toBe(true);
    expect(meta(s)).toMatchObject({ generation: 6, current: 'b', day: 6 });
    expect(slotGen(s, 'a')).toBe(5);
    expect(a.seen).toEqual(['saving']);
  });

  it('another tab saving is seen at once through the storage event, for the meta record only', () => {
    const s = new MemoryStorage();
    const a = tab(s);
    const b = tab(s);
    a.tabSaver.claim(named('A'));
    // A's own write, an unrelated key and a cleared storage are not another tab's claim.
    expect(a.tabSaver.storageChanged(META_KEY, s.items.get(META_KEY) ?? null)).toBe(false);
    expect(a.tabSaver.storageChanged('float.founder.settings', '{}')).toBe(false);
    expect(a.tabSaver.storageChanged(null, null)).toBe(false);
    expect(a.tabSaver.storageChanged(META_KEY, null)).toBe(false);
    expect(a.tabSaver.storageChanged(META_KEY, 'damaged')).toBe(false);
    expect(a.tabSaver.status).toBe('saving');
    b.tabSaver.claim(named('B'));
    expect(a.tabSaver.storageChanged(META_KEY, s.items.get(META_KEY) ?? null)).toBe(true);
    expect(a.tabSaver.status).toBe('other-tab');
    expect(a.seen).toEqual(['saving', 'other-tab']);
    // Already stopped: nothing more to say.
    expect(a.tabSaver.storageChanged(META_KEY, s.items.get(META_KEY) ?? null)).toBe(false);
  });

  it('a storage event that arrives late, for a claim older than this tab\'s own, does not stop it (hardening: tabs switched quickly)', () => {
    const s = new MemoryStorage();
    const a = tab(s);
    const b = tab(s);
    a.tabSaver.claim(named('A'));
    const aClaim = s.items.get(META_KEY) ?? null;
    // The player goes to B and straight back: B claims, then A claims back above it.
    b.tabSaver.claim(named('B'));
    const bClaim = s.items.get(META_KEY) ?? null;
    expect(a.tabSaver.claim(named('A', 1))).toBe(true);
    expect(meta(s)).toMatchObject({ generation: 3 });
    // B's claim reaches A only now (generation 2, below A's 3): A goes on saving.
    expect(a.tabSaver.storageChanged(META_KEY, bClaim)).toBe(false);
    expect(a.tabSaver.storageChanged(META_KEY, aClaim)).toBe(false);
    expect(a.tabSaver.status).toBe('saving');
    expect(a.tabSaver.save(named('A', 2))).toBe(true);
    // A record one generation above A's last is another tab's: A stops at once.
    expect(a.tabSaver.storageChanged(META_KEY, JSON.stringify({ ...meta(s), generation: meta(s).generation + 1 }))).toBe(true);
    expect(a.tabSaver.status).toBe('other-tab');
  });

  it('a storage event before this tab has claimed anything changes nothing', () => {
    const s = new MemoryStorage();
    const a = tab(s);
    const b = tab(s);
    b.tabSaver.claim(named('B'));
    expect(a.tabSaver.storageChanged(META_KEY, s.items.get(META_KEY) ?? null)).toBe(false);
    expect(a.tabSaver.status).toBe('idle');
  });

  it('a meta record cleared or damaged since this tab saved is no other tab: this tab saves on', () => {
    const s = new MemoryStorage();
    const a = tab(s);
    a.tabSaver.claim(named('A'));
    s.items.delete(META_KEY);
    expect(a.tabSaver.save(named('A', 1))).toBe(true);
    s.items.set(META_KEY, '{"broken"');
    expect(a.tabSaver.save(named('A', 2))).toBe(true);
    expect(a.tabSaver.status).toBe('saving');
    expect(continued(s)).toBe('A');
  });

  it('a tab of an older build saving into the slots without claiming also stops this tab', () => {
    const s = new MemoryStorage();
    const a = tab(s);
    a.tabSaver.claim(named('A'));
    // An older build's saver writes one generation on from where it loaded.
    const old = createSaver(s, 'old-build', { slot: 'a', generation: 1 });
    expect(old.save(named('Old'))).toBe(true);
    expect(a.tabSaver.save(named('A', 1))).toBe(false);
    expect(a.tabSaver.status).toBe('other-tab');
    expect(continued(s)).toBe('Old');
  });

  it('the separate slots of R70 are coordinated by their own meta record', () => {
    const s = new MemoryStorage();
    const keys = separateKeys(1);
    const mk = () => {
      const saver = createSaver(s, BUILD, null, keys);
      return createTabSaver(s, saver, keys);
    };
    const a = mk();
    const b = mk();
    a.claim(named('A'));
    b.claim(named('B'));
    expect(s.items.has(MAIN_KEYS.meta)).toBe(false);
    expect(a.storageChanged(MAIN_KEYS.meta, JSON.stringify({ version: 1, build: BUILD, generation: 50, current: 'a', day: 1 }))).toBe(false);
    expect(a.save(named('A', 1))).toBe(false);
    expect(a.status).toBe('other-tab');
    expect(JSON.parse(s.items.get(keys.meta) ?? 'null')).toMatchObject({ generation: 2, current: 'b' });
  });

  // The tab the player returns to (shown again or focused, during play) is the most recently active
  // one, so it must take the save over if it does not hold it (R72; verify-42 finding).
  describe('needsClaim: whether a tab the player returns to must take the save over', () => {
    it('is false before anything is claimed (the title screen)', () => {
      const s = new MemoryStorage();
      expect(tab(s).tabSaver.needsClaim()).toBe(false);
    });

    it('is false while this tab holds the save, so returning to it writes nothing', () => {
      const s = new MemoryStorage();
      const a = tab(s);
      a.tabSaver.claim(named('A'));
      const writes = s.writes.length;
      expect(a.tabSaver.needsClaim()).toBe(false);
      expect(s.writes.length).toBe(writes);
    });

    it('is true once another tab has claimed, and false again after this tab claims back', () => {
      const s = new MemoryStorage();
      const a = tab(s);
      const b = tab(s);
      a.tabSaver.claim(named('A'));
      b.tabSaver.claim(named('B'));
      expect(a.tabSaver.save(named('A', 1))).toBe(false);
      expect(a.tabSaver.status).toBe('other-tab');
      expect(a.tabSaver.needsClaim()).toBe(true);
      expect(a.tabSaver.claim(named('A', 1))).toBe(true);
      expect(a.tabSaver.needsClaim()).toBe(false);
      expect(b.tabSaver.save(named('B', 1))).toBe(false);
      expect(b.tabSaver.needsClaim()).toBe(true);
      expect(continued(s)).toBe('A');
    });

    it('is true while this tab still says it saves but the meta record is another tab\'s (the storage event not yet seen)', () => {
      const s = new MemoryStorage();
      const a = tab(s);
      const b = tab(s);
      a.tabSaver.claim(named('A'));
      b.tabSaver.claim(named('B'));
      expect(a.tabSaver.status).toBe('saving');
      expect(a.tabSaver.needsClaim()).toBe(true);
    });

    it('is false when the meta record is gone or damaged, which is no other tab', () => {
      const s = new MemoryStorage();
      const a = tab(s);
      a.tabSaver.claim(named('A'));
      s.items.delete(META_KEY);
      expect(a.tabSaver.needsClaim()).toBe(false);
      s.items.set(META_KEY, '{"broken"');
      expect(a.tabSaver.needsClaim()).toBe(false);
    });

    it('after a claim storage refused (R71), is true: going back tries the claim again, which full storage refuses harmlessly', () => {
      const full = new MemoryStorage();
      full.writesLeft = 0;
      const a = tab(full);
      expect(a.tabSaver.claim(named('A'))).toBe(false);
      expect(a.tabSaver.status).toBe('unavailable');
      expect(a.tabSaver.needsClaim()).toBe(true);
      expect(a.tabSaver.claim(named('A', 1))).toBe(false);
      expect(a.tabSaver.status).toBe('unavailable');
      expect(full.items.size).toBe(0);
    });

    it('a tab whose claim storage refused, gone back to after another tab saved, takes the save (hardening: return sweep)', () => {
      const s = new MemoryStorage();
      const a = tab(s);
      a.tabSaver.claim(named('A'));
      const b = tab(s);
      s.writesLeft = 0;
      expect(b.tabSaver.claim(named('B'))).toBe(false);
      s.writesLeft = null;
      expect(a.tabSaver.save(named('A', 1))).toBe(true);
      // The player goes back to B.
      expect(b.tabSaver.needsClaim()).toBe(true);
      expect(b.tabSaver.claim(named('B', 1))).toBe(true);
      expect(b.tabSaver.save(named('B', 2))).toBe(true);
      expect(continued(s)).toBe('B');
      expect(a.tabSaver.save(named('A', 2))).toBe(false);
      expect(a.tabSaver.status).toBe('other-tab');
    });

    it('a tab whose own save storage refused, gone back to after another tab claimed, takes the save back', () => {
      const s = new MemoryStorage();
      const a = tab(s);
      const b = tab(s);
      a.tabSaver.claim(named('A'));
      s.writesLeft = 0;
      expect(a.tabSaver.save(named('A', 1))).toBe(false);
      expect(a.tabSaver.status).toBe('unavailable');
      s.writesLeft = null;
      b.tabSaver.claim(named('B'));
      expect(a.tabSaver.needsClaim()).toBe(true);
      expect(a.tabSaver.claim(named('A', 2))).toBe(true);
      expect(continued(s)).toBe('A');
    });

    it('is false with no storage at all (R71)', () => {
      const none = createTabSaver(null, null);
      expect(none.claim(named('N'))).toBe(false);
      expect(none.needsClaim()).toBe(false);
    });

    it('is false after a newer build saved into the slots, which is never written over (R70)', () => {
      const s = new MemoryStorage();
      const a = tab(s);
      a.tabSaver.claim(named('A'));
      s.items.set(SLOT_KEYS.b, newerSave(s.items.get(SLOT_KEYS.a) as string));
      expect(a.tabSaver.save(named('A', 1))).toBe(false);
      expect(a.tabSaver.status).toBe('newer');
      expect(a.tabSaver.needsClaim()).toBe(false);
    });
  });

  it('a newer build saving into the slots stops this tab without a storage warning (R70)', () => {
    const s = new MemoryStorage();
    const a = tab(s);
    a.tabSaver.claim(named('A'));
    s.items.set(SLOT_KEYS.b, newerSave(s.items.get(SLOT_KEYS.a) as string));
    expect(a.tabSaver.save(named('A', 1))).toBe(false);
    expect(a.tabSaver.status).toBe('newer');
    // Stopped for good in this page: a save no longer even looks.
    s.items.delete(SLOT_KEYS.b);
    expect(a.tabSaver.save(named('A', 2))).toBe(false);
    expect(a.seen).toEqual(['saving', 'newer']);
  });
});
