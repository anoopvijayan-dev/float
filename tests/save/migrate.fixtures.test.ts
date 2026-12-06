// P9 over the saves released builds wrote (tests/save/fixtures): each, loaded by the running build
// through the slots as a returning player's would be, migrated if it is older, keeps the ledger
// balances, the day, the merchants, the staff and their rules it was saved with, and plays on. The
// fixtures are frozen once their format is released (make-fixtures.ts never changes one), so a
// change to the game state that needs a migration and has none fails here.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { loadGame } from '../../src/save/load.ts';
import { statedVersion } from '../../src/save/migrate.ts';
import { BUILD_ID, SAVE_VERSION, readHeader } from '../../src/save/serialise.ts';
import { createSaver } from '../../src/save/slots.ts';
import { META_KEY, SLOT_KEYS } from '../../src/save/storage.ts';
import { trialRun } from '../../src/save/validate.ts';
import { summarise, type FixtureSummary } from './fixtures/summary.ts';
import { MemoryStorage } from './memory-storage.ts';

const DIR = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');
const files = readdirSync(DIR)
  .filter((f) => f.endsWith('.save'))
  .sort();
const expected = JSON.parse(readFileSync(join(DIR, 'expected.json'), 'utf8')) as Record<string, FixtureSummary & { readonly build: string }>;

/** Storage holding `raw` as the current save in slot a, as the build that wrote it left it. */
function storageWith(raw: string): MemoryStorage {
  const header = readHeader(raw);
  if (header === null) throw new Error('fixture has no header');
  const s = new MemoryStorage();
  s.items.set(SLOT_KEYS.a, raw);
  s.items.set(META_KEY, JSON.stringify({ version: 1, build: header.build, generation: header.generation, current: 'a', day: header.day }));
  return s;
}

describe('released saves load with what they held (P9, R69)', () => {
  it('every released format has fixtures, and every fixture has its expected figures', () => {
    expect(files.length).toBeGreaterThanOrEqual(3);
    expect(Object.keys(expected).sort()).toEqual(files);
    const versions = new Set(files.map((f) => statedVersion(readFileSync(join(DIR, f), 'utf8'))));
    for (let v = 1; v <= SAVE_VERSION; v++) expect(versions.has(v)).toBe(true);
    // Each fixture says which format it is in its name, and was written by the build expected.json names.
    for (const f of files) {
      const raw = readFileSync(join(DIR, f), 'utf8');
      expect(f.startsWith(`v${statedVersion(raw)}-`)).toBe(true);
      expect(readHeader(raw)?.build).toBe(expected[f].build);
    }
  });

  it('the fixtures hold what P9 checks: staff with rules, several merchants, money beyond the starting capital', () => {
    const all = Object.values(expected);
    expect(all.some((e) => (e.rules as unknown[]).length > 0)).toBe(true);
    expect(all.some((e) => (e.staff as unknown[]).length > 0)).toBe(true);
    expect(all.every((e) => (e.merchants as unknown[]).length >= 2)).toBe(true);
    expect(all.some((e) => Object.keys(e.balances).length >= 10)).toBe(true);
    expect(all.some((e) => e.companyName !== '')).toBe(true);
    expect(new Set(all.map((e) => e.day)).size).toBeGreaterThanOrEqual(2);
  });

  for (const file of files) {
    it(`${file}: loads, migrated if older, with the same ledger balances, day, merchants, staff and rules, and plays on`, () => {
      const raw = readFileSync(join(DIR, file), 'utf8');
      const want = expected[file];
      const s = storageWith(raw);
      const loaded = loadGame(s);
      expect(loaded.kind).toBe('current');
      if (loaded.kind !== 'current') return;
      const version = statedVersion(raw) as number;
      expect(loaded.migratedFrom).toBe(version === SAVE_VERSION ? null : version);
      const got = summarise(loaded.state);
      // Every balance to the penny, and no account more or fewer.
      expect(got.balances).toEqual(want.balances);
      expect(got.day).toBe(want.day);
      expect(got.clock).toEqual(want.clock);
      expect(got.companyName).toBe(want.companyName);
      // Later formats may add fields to these; none may be lost or changed.
      expect(got.merchants).toMatchObject(want.merchants as object);
      expect(got.staff).toMatchObject(want.staff as object);
      expect(got.rules).toMatchObject(want.rules as object);
      expect(s.writes).toEqual([]);
      expect(trialRun(loaded.state, PARAMS)).toBeNull();

      // Saved by the running build and loaded again, it is the same game, and the original is untouched.
      const saver = createSaver(s, BUILD_ID, loaded.position);
      expect(saver.save(loaded.state)).toBe(true);
      expect(s.items.get(SLOT_KEYS.a)).toBe(raw);
      const again = loadGame(s);
      expect(again).toMatchObject({ kind: 'current', migratedFrom: null, position: { slot: 'b' } });
      expect(again.kind === 'current' && again.state).toEqual(loaded.state);
    });
  }
});
