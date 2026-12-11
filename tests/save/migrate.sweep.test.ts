// Seeded sweeps over save versioning, each checked against a plain model. The seeds are fixed, so a
// failure names the run that found it.
//  - P9 over many games: states from bot playthroughs at random points, stored in each older test
//    format, load migrated with every ledger balance, the day, merchants, staff and rules unchanged,
//    and the stored text is never changed until a save of the migrated game succeeds, and then the
//    original is still in the other slot.
//  - R70 under random storage: whatever mix of newer and current saves the main slots hold, once any
//    of it is newer, no load or save of this build ever writes a main key.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { gameOf, loadGame, saveKeysFor } from '../../src/save/load.ts';
import { checksum, readSave, SAVE_FORMAT, SAVE_VERSION, serialiseSave } from '../../src/save/serialise.ts';
import type { Migration, Versioning } from '../../src/save/migrate.ts';
import { MAIN_KEYS, createSaver, separateKeys } from '../../src/save/slots.ts';
import { tick } from '../../src/sim/core.ts';
import { balances } from '../../src/sim/ledger.ts';
import type { GameState } from '../../src/sim/state.ts';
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

type Body = Record<string, unknown>;
type Line = { amount: number | string };
type Posting = { lines: Line[] };

// Test formats: format 1 kept the company name as `company`, format 2 posting amounts as strings,
// formats 3, 4 and 5 are passed on as they are, and format 6 is the running one's body.
const V6: Versioning = {
  version: 6,
  chain: [
    {
      from: 1,
      migrate: (b) => {
        const { company, ...rest } = b as Body;
        return { ...rest, companyName: company };
      },
    },
    {
      from: 2,
      migrate: (b) => {
        const body = b as Body & { ledger: { postings: Posting[] } };
        return { ...body, ledger: { ...body.ledger, postings: body.ledger.postings.map((p) => ({ ...p, lines: p.lines.map((l) => ({ ...l, amount: Number(l.amount) })) })) } };
      },
    },
    { from: 3, migrate: (b) => b },
    { from: 4, migrate: (b) => b },
    { from: 5, migrate: (b) => b },
  ] satisfies Migration[],
};

function asFormat(state: GameState, version: 1 | 2): Body {
  const b = JSON.parse(JSON.stringify(state)) as Body & { ledger: { postings: Posting[] }; companyName?: string };
  for (const p of b.ledger.postings) for (const l of p.lines) l.amount = String(l.amount);
  if (version === 2) return b;
  const { companyName, ...rest } = b;
  return { ...rest, company: companyName };
}

function stored(body: Body, version: number, generation: number, day: number): string {
  const text = JSON.stringify(body);
  return `${JSON.stringify({ format: SAVE_FORMAT, version, build: `build-${version}`, generation, day, checksum: checksum(text) })}\n${text}`;
}

const SEED = 20261207;

/** Game states from bot playthroughs: several seeds and styles, at random days and times. */
function states(count: number, r: () => number): GameState[] {
  const runs = [play(3, 'diligent', PARAMS, 8).state, play(11, 'prompted', PARAMS, 8).state, play(19, 'diligent', PARAMS, 8).state];
  return Array.from({ length: count }, (_, i) => {
    const base = runs[i % runs.length];
    return { ...tick(base, Math.floor(r() * PARAMS.clock.realMsPerBusinessDay), PARAMS).state, companyName: r() < 0.5 ? '' : `Co ${i}` };
  });
}

describe('P9 over many games: an older save loads migrated, with everything it held', () => {
  const RUNS = 60;
  it(`over ${RUNS} games (seed ${SEED})`, () => {
    const r = rng(SEED);
    let checks = 0;
    for (const state of states(RUNS, r)) {
      const version = r() < 0.5 ? 1 : 2;
      const generation = 1 + Math.floor(r() * 50);
      const slot = r() < 0.5 ? 'a' : 'b';
      const raw = stored(asFormat(state, version), version, generation, state.clock.day);
      const s = new MemoryStorage();
      s.items.set(MAIN_KEYS[slot], raw);
      s.items.set(MAIN_KEYS.meta, JSON.stringify({ version: 1, build: 'old', generation, current: slot, day: state.clock.day }));

      const loaded = loadGame(s, V6);
      expect(loaded).toMatchObject({ kind: 'current', migratedFrom: version, position: { slot, generation } });
      if (loaded.kind !== 'current') continue;
      expect([...balances(loaded.state.ledger)]).toEqual([...balances(state.ledger)]);
      expect(loaded.state.clock).toEqual(state.clock);
      expect(loaded.state.merchants).toEqual(state.merchants);
      expect(loaded.state.staff.members).toEqual(state.staff.members);
      expect(loaded.state.work.rules).toEqual(state.work.rules);
      expect(loaded.state).toEqual(state);
      expect(s.writes).toEqual([]);

      // Saves that fail leave the original as stored; the first that succeeds writes the other slot.
      // The saver of the test format 6 build, which writes format 6 (the text says format 1: fiction).
      const saver = createSaver(s, 'now', loaded.position, MAIN_KEYS, V6.version);
      const failures = Math.floor(r() * 3);
      for (let i = 0; i < failures; i++) {
        s.writesLeft = Math.floor(r() * 2);
        expect(saver.save(loaded.state)).toBe(false);
        expect(s.items.get(MAIN_KEYS[slot])).toBe(raw);
        expect(loadGame(s, V6)).toMatchObject({ kind: 'current', migratedFrom: version, position: { slot } });
      }
      s.writesLeft = null;
      expect(saver.save(loaded.state)).toBe(true);
      expect(s.items.get(MAIN_KEYS[slot])).toBe(raw);
      // The migrated save is in the other slot, in the running build's own format, and the meta record points at it.
      const other = slot === 'a' ? 'b' : 'a';
      expect(JSON.parse(s.items.get(MAIN_KEYS.meta) as string)).toMatchObject({ current: other, generation: generation + 1 });
      const written = readSave(s.items.get(MAIN_KEYS[other]) ?? null);
      expect(written).toMatchObject({ ok: true, header: { version: SAVE_VERSION, generation: generation + 1 } });
      expect(written.ok && written.state).toEqual(state);
      checks += 1;
    }
    expect(checks).toBe(RUNS);
  });
});

describe('R70 under random storage: a newer build’s save is never written over', () => {
  const RUNS = 300;
  it(`over ${RUNS} runs (seed ${SEED + 1})`, () => {
    const r = rng(SEED + 1);
    const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
    const base = play(5, 'prompted', PARAMS, 3).state;
    const at = (ms: number) => tick(base, ms, PARAMS).state;
    const current = (gen: number) => serialiseSave(at(gen * 1_000), { build: 'now', generation: gen });
    const newer = (gen: number, version: number) => current(gen).replace(`"version":${SAVE_VERSION},`, `"version":${version},`);
    const meta = (version: number, gen: number) => JSON.stringify({ version, build: 'x', generation: gen, current: pick(['a', 'b']), day: 1 });
    let newerRuns = 0;
    for (let run = 0; run < RUNS; run++) {
      const s = new MemoryStorage();
      // Each main key: missing, junk, a current save or meta, or a newer one.
      const v = () => SAVE_VERSION + 1 + Math.floor(r() * 5);
      const a = pick([null, 'junk', current(1 + Math.floor(r() * 9)), newer(1 + Math.floor(r() * 9), v())]);
      const b = pick([null, 'junk', current(1 + Math.floor(r() * 9)), newer(1 + Math.floor(r() * 9), v())]);
      const m = pick([null, 'junk', meta(1, 1 + Math.floor(r() * 9)), meta(2 + Math.floor(r() * 3), 1 + Math.floor(r() * 9))]);
      if (a !== null) s.items.set(MAIN_KEYS.a, a);
      if (b !== null) s.items.set(MAIN_KEYS.b, b);
      if (m !== null) s.items.set(MAIN_KEYS.meta, m);
      const isNewer = [a, b].some((x) => x !== null && x.includes('"version":') && !x.startsWith(`{"format":"${SAVE_FORMAT}","version":${SAVE_VERSION},`) && x !== 'junk') || (m !== null && m !== 'junk' && !m.startsWith('{"version":1,'));
      const before = new Map(s.items);

      // A few visits, each loading and saving a few times, as main.ts does.
      for (let visit = 0; visit < 3; visit++) {
        const loaded = loadGame(s);
        expect(loaded.kind === 'newer').toBe(isNewer);
        const game = gameOf(loaded);
        const saver = createSaver(s, 'now', game.kind === 'current' || game.kind === 'backup' ? game.position : null, saveKeysFor(loaded));
        const saves = Math.floor(r() * 3);
        for (let i = 0; i < saves; i++) {
          s.writesLeft = r() < 0.2 ? Math.floor(r() * 2) : null;
          saver.save(at(Math.floor(r() * 60_000)));
          s.writesLeft = null;
        }
      }
      if (isNewer) {
        newerRuns += 1;
        for (const key of [MAIN_KEYS.a, MAIN_KEYS.b, MAIN_KEYS.meta]) expect(s.items.get(key)).toBe(before.get(key));
        const keys = separateKeys(SAVE_VERSION);
        expect(s.writes.every((k) => k === keys.a || k === keys.b || k === keys.meta)).toBe(true);
      } else {
        expect(s.writes.every((k) => k === MAIN_KEYS.a || k === MAIN_KEYS.b || k === MAIN_KEYS.meta)).toBe(true);
      }
    }
    // The sweep reaches both sides.
    expect(newerRuns).toBeGreaterThan(RUNS / 3);
    expect(newerRuns).toBeLessThan(RUNS);
  });
});
