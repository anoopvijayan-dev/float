// Seeded sweep over the tab saver (R71, R72), against a simple model of what the player was promised:
// only the tab whose claim went through last ever writes; every write that goes through becomes what
// the next visit continues; a tab that is not the owner never writes and says so; storage that
// refuses or tears a save never throws and leaves the last good save current; the meta record's
// generation only rises. Several tabs share one storage, which is opened, filled, torn and freed at
// random, and storage events reach the other tabs late, as they do between real tabs.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { loadGame } from '../../src/save/load.ts';
import { createSaver, parseMeta } from '../../src/save/slots.ts';
import { META_KEY } from '../../src/save/storage.ts';
import { createTabSaver, type TabSaver } from '../../src/save/tabs.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { MemoryStorage } from './memory-storage.ts';

const SEED = 0x7a26;
const RUNS = 600;
const OPS = 60;
const base = createInitialState(5, PARAMS);
const named = (name: string): GameState => ({ ...base, companyName: name });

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

interface Tab {
  readonly id: number;
  readonly tabSaver: TabSaver;
}

function openTab(s: MemoryStorage, id: number): Tab {
  const found = loadGame(s);
  const saver = createSaver(s, 'sweep', found.kind === 'current' || found.kind === 'backup' ? found.position : null);
  return { id, tabSaver: createTabSaver(s, saver) };
}

/** Runs one random history; returns a description of the first broken promise, or null. */
function run(seed: number): string | null {
  const rnd = mulberry32(seed);
  const pick = (n: number) => Math.floor(rnd() * n);
  const s = new MemoryStorage();
  const tabs: Tab[] = [openTab(s, 0), openTab(s, 1)];
  let owner: number | null = null;
  let lastWritten: string | null = null;
  let lastGen = 0;
  let n = 0;
  // Successful writes so far, and for each tab whose last claim was refused, the count at that attempt.
  let writes = 0;
  const pendingAt = new Map<number, number>();
  const events: { to: number; value: string | null }[] = [];
  const log: string[] = [];
  for (let op = 0; op < OPS; op++) {
    const r = rnd();
    const before = s.writes.length;
    const metaBefore = s.items.get(META_KEY) ?? null;
    if (r < 0.08 && tabs.length < 4) {
      tabs.push(openTab(s, tabs.length));
      log.push(`open ${tabs.length - 1}`);
      continue;
    }
    if (r < 0.16) {
      // Storage fills (0), tears the next save (1), or frees.
      const k = pick(3);
      s.writesLeft = k === 2 ? null : k;
      log.push(`writesLeft=${s.writesLeft}`);
      continue;
    }
    if (r < 0.3 && events.length > 0) {
      const e = events.splice(pick(events.length), 1)[0];
      const t = tabs[e.to];
      const wasSaving = t.tabSaver.status;
      const stopped = t.tabSaver.storageChanged(META_KEY, e.value);
      log.push(`event->${e.to} stopped=${stopped}`);
      if (stopped && (wasSaving !== 'saving' || e.to === owner)) {
        // Only a late event about an earlier write by another tab may stop the owner; it is harmless
        // only if that write is already behind the owner's own (checked by the write rule below).
        const meta = parseMeta(e.value);
        const current = parseMeta(s.items.get(META_KEY) ?? null);
        if (e.to === owner && meta !== null && current !== null && meta.generation >= current.generation) {
          return `op ${op}: owner ${e.to} stopped by an event for the current save\n${log.join('\n')}`;
        }
      }
      continue;
    }
    const t = tabs[pick(tabs.length)];
    const name = `T${t.id}-${n++}`;
    if (r < 0.42) {
      // The player goes back to tab t during play (shown or focused): the page claims if needsClaim
      // says so. With storage that has room, t is then the one that saves (R72).
      const statusBefore = t.tabSaver.status;
      let ok: boolean | null = null;
      try {
        if (t.tabSaver.needsClaim()) ok = t.tabSaver.claim(named(name));
      } catch (e) {
        return `op ${op}: threw ${String(e)}\n${log.join('\n')}`;
      }
      log.push(`return ${t.id} ${name} -> ${ok} (${statusBefore} -> ${t.tabSaver.status})`);
      const metaAfter = s.items.get(META_KEY) ?? null;
      if (ok === true) {
        pendingAt.delete(t.id);
        writes++;
        owner = t.id;
        lastWritten = name;
        const gen = parseMeta(metaAfter)?.generation ?? -1;
        if (gen <= lastGen) return `op ${op}: generation did not rise on return (${lastGen} -> ${gen})\n${log.join('\n')}`;
        lastGen = gen;
      } else if (ok === false) {
        pendingAt.set(t.id, writes);
        if (metaAfter !== metaBefore) return `op ${op}: a refused return claim moved the meta record\n${log.join('\n')}`;
      }
      if (metaAfter !== metaBefore) for (const other of tabs) if (other.id !== t.id) events.push({ to: other.id, value: metaAfter });
      // Storage with room and a tab already playing (not idle, not stopped by a newer build): the tab
      // gone back to must now be the saver, or hold it with nobody else having saved since.
      if (s.writesLeft === null && statusBefore !== 'idle' && statusBefore !== 'newer' && owner !== null && owner !== t.id) {
        return `op ${op}: tab ${t.id} was gone back to but tab ${owner} still holds the save\n${log.join('\n')}`;
      }
      continue;
    }
    const claim = rnd() < 0.25;
    const statusBefore = t.tabSaver.status;
    const pendingBefore = pendingAt.get(t.id);
    let ok: boolean;
    try {
      ok = claim ? t.tabSaver.claim(named(name)) : t.tabSaver.save(named(name));
    } catch (e) {
      return `op ${op}: threw ${String(e)}\n${log.join('\n')}`;
    }
    log.push(`${claim ? 'claim' : 'save'} ${t.id} ${name} -> ${ok} (${statusBefore} -> ${t.tabSaver.status})`);
    const wrote = s.writes.length > before;
    const metaAfter = s.items.get(META_KEY) ?? null;
    if (ok) {
      const isClaim = claim || statusBefore === 'idle' || pendingBefore !== undefined;
      if (!isClaim && owner !== t.id) return `op ${op}: tab ${t.id} saved but tab ${owner} owns the save\n${log.join('\n')}`;
      // A refused claim tried again goes through only if nobody saved since it was refused.
      if (!claim && statusBefore !== 'idle' && pendingBefore !== undefined && pendingBefore !== writes) {
        return `op ${op}: tab ${t.id} retried a refused claim over a save made since\n${log.join('\n')}`;
      }
      pendingAt.delete(t.id);
      writes++;
      owner = t.id;
      lastWritten = name;
      const gen = parseMeta(metaAfter)?.generation ?? -1;
      if (gen <= lastGen) return `op ${op}: generation did not rise (${lastGen} -> ${gen})\n${log.join('\n')}`;
      lastGen = gen;
      if (t.tabSaver.status !== 'saving') return `op ${op}: saved but status ${t.tabSaver.status}\n${log.join('\n')}`;
    } else {
      if (claim || statusBefore === 'idle' || (pendingBefore !== undefined && t.tabSaver.status === 'unavailable')) pendingAt.set(t.id, pendingBefore !== undefined && !claim && statusBefore !== 'idle' ? pendingBefore : writes);
      if (t.tabSaver.status === 'other-tab') pendingAt.delete(t.id);
      if (metaAfter !== metaBefore) return `op ${op}: a refused save moved the meta record\n${log.join('\n')}`;
      if (!claim && owner !== null && owner !== t.id && statusBefore === 'saving' && wrote) {
        return `op ${op}: tab ${t.id}, not the owner, wrote a slot\n${log.join('\n')}`;
      }
      if (!claim && owner !== null && owner !== t.id && statusBefore !== 'idle' && t.tabSaver.status === 'saving') {
        return `op ${op}: tab ${t.id}, not the owner, still says it saves\n${log.join('\n')}`;
      }
    }
    if (metaAfter !== metaBefore) for (const other of tabs) if (other.id !== t.id) events.push({ to: other.id, value: metaAfter });
    // What the next visit continues is the last save that went through.
    const found = loadGame({ getItem: (k) => s.items.get(k) ?? null, setItem: () => {} });
    const continued = found.kind === 'current' ? found.state.companyName : null;
    if (continued !== lastWritten) return `op ${op}: next visit continues ${continued}, last save was ${lastWritten}\n${log.join('\n')}`;
  }
  return null;
}

describe('tab saver: seeded sweep (R71, R72)', () => {
  // Found by this sweep (seed 0x7a26, run 1 of 1500): a tab whose claim storage refused later saved
  // on the position it loaded, over the save of the tab whose claim had gone through.
  it('history seed 1515769498: a refused claim does not hold the save', () => {
    expect(run(1515769498)).toBeNull();
  });

  // Found by the return steps (seed 0x7a26, hardener-46): a tab whose claim storage had refused was
  // gone back to after another tab saved, did not claim, and was left not saving.
  it('history seed 707738360: a tab gone back to after a refused claim takes the save', () => {
    expect(run(707738360)).toBeNull();
  });

  it(`keeps every promise over ${RUNS} random histories of ${OPS} steps (seed ${SEED})`, () => {
    const rnd = mulberry32(SEED);
    const failures: string[] = [];
    for (let i = 0; i < RUNS; i++) {
      const seed = Math.floor(rnd() * 2 ** 31);
      const failure = run(seed);
      if (failure !== null) failures.push(`seed ${seed}: ${failure}`);
    }
    expect(failures.slice(0, 1)).toEqual([]);
    expect(failures.length).toBe(0);
  });
});
