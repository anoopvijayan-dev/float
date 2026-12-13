// Older saves under every build R81 must keep playable (src/app/flags.ts): every non-core system
// on, each one off alone, and all off. Two kinds of save are loaded under each build, through the
// slots as a returning player's would be, and played on with the build's flags as the shell does
// (withBuildFlags, from createRunEnd.restart):
// - every save a released build wrote (tests/save/fixtures, formats 1 to the current one), which
//   must keep what P9 says it keeps, play on, and save and load again;
// - saves this build writes with every system on and something of one system still open (a pending
//   application, an open reconciliation break, an open pre-arbitration case, a game in the office),
//   which a build with that system off must let go of exactly as the design says, without moving
//   money, and play on from.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { GAME_SYSTEMS, flagMatrix, newGameOptions, withBuildFlags, type FlagConfig, type GameFlags } from '../../src/app/flags.ts';
import { PARAMS } from '../../src/params/params.ts';
import { loadGame } from '../../src/save/load.ts';
import { BUILD_ID, readHeader } from '../../src/save/serialise.ts';
import { createSaver } from '../../src/save/slots.ts';
import { META_KEY, SLOT_KEYS } from '../../src/save/storage.ts';
import { trialRun } from '../../src/save/validate.ts';
import { tick } from '../../src/sim/core.ts';
import { balances, trialBalance } from '../../src/sim/ledger.ts';
import { onboardingOf, pendingApplications } from '../../src/sim/onboarding.ts';
import { prearbChargebacks, prearbOf, prearbQueue } from '../../src/sim/prearb.ts';
import { openBreaks, reconOf } from '../../src/sim/recon.ts';
import { inOffice, officeOf } from '../../src/sim/staff/milestone.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { playOn, STEP_MS } from '../bot/flags.player.ts';
import { summarise, type FixtureSummary } from './fixtures/summary.ts';
import { MemoryStorage } from './memory-storage.ts';

const P = PARAMS;
const DIR = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');
const files = readdirSync(DIR)
  .filter((f) => f.endsWith('.save'))
  .sort();
const expected = JSON.parse(readFileSync(join(DIR, 'expected.json'), 'utf8')) as Record<string, FixtureSummary>;
const matrix = flagMatrix();
/** Business days each loaded save is played on for. */
const PLAY_ON_DAYS = 3;

const gameFlags = (c: FlagConfig): GameFlags => ({ onboarding: c.flags.onboarding, reconciliationBreaks: c.flags.reconciliationBreaks, preArbitration: c.flags.preArbitration, officeMove: c.flags.officeMove });
const enabled = (s: GameState) => [onboardingOf(s).enabled, reconOf(s).enabled, prearbOf(s).enabled, officeOf(s).enabled];

/** Storage holding `raw` as the current save in slot a, as the build that wrote it left it. */
function storageWith(raw: string): MemoryStorage {
  const header = readHeader(raw);
  if (header === null) throw new Error('save has no header');
  const s = new MemoryStorage();
  s.items.set(SLOT_KEYS.a, raw);
  s.items.set(META_KEY, JSON.stringify({ version: 1, build: header.build, generation: header.generation, current: 'a', day: header.day }));
  return s;
}

/** The game in `storage`, as the shell continues it: loaded, migrated if older. */
function load(storage: MemoryStorage) {
  const loaded = loadGame(storage);
  if (loaded.kind !== 'current') throw new Error(`save did not load: ${loaded.kind}`);
  return loaded;
}

/** Saves `state` into fresh storage as this build does, and returns the raw save. */
function written(state: GameState): string {
  const s = new MemoryStorage();
  expect(createSaver(s, BUILD_ID, null).save(state)).toBe(true);
  const meta = JSON.parse(s.items.get(META_KEY)!) as { current: 'a' | 'b' };
  return s.items.get(SLOT_KEYS[meta.current])!;
}

/** Plays a loaded game on under `config`, and checks it stays playable and saves and loads again. */
function playsOnAndSavesAgain(state: GameState, config: FlagConfig): GameState {
  const on = playOn(state, P, state.clock.day + PLAY_ON_DAYS, 'flags');
  expect(on.rejected).toEqual([]);
  expect(trialBalance(on.state.ledger)).toBe(0n);
  if (on.state.bank.runEnd === null) expect(on.state.clock.day).toBe(state.clock.day + PLAY_ON_DAYS + 1);
  // Nothing of a system switched off waits for a panel the build does not show.
  if (!config.flags.onboarding) expect(pendingApplications(on.state)).toEqual([]);
  if (!config.flags.reconciliationBreaks) expect(openBreaks(on.state)).toEqual([]);
  if (!config.flags.preArbitration) expect(prearbQueue(on.state)).toEqual([]);
  if (!config.flags.officeMove) expect(inOffice(on.state)).toBe(false);
  // Saved by this build and loaded again under the same flags, it is the same game.
  const again = load(storageWith(written(on.state)));
  expect(withBuildFlags(again.state, gameFlags(config), P).state).toEqual(again.state);
  expect(trialRun(again.state, P)).toBeNull();
  return on.state;
}

describe.each(matrix)('released saves under the build with $name (R81, P9, R69)', (config: FlagConfig) => {
  for (const file of files) {
    it(`${file}: loads, keeps its books, day, merchants, staff and rules, plays on and saves again`, () => {
      const raw = readFileSync(join(DIR, file), 'utf8');
      const want = expected[file];
      const loaded = load(storageWith(raw));
      const played = withBuildFlags(loaded.state, gameFlags(config), P);
      const s = played.state;
      expect(enabled(s)).toEqual(GAME_SYSTEMS.map((x) => config.flags[x]));
      const got = summarise(s);
      expect(got.balances).toEqual(want.balances);
      expect(got.day).toBe(want.day);
      expect(got.clock).toEqual(want.clock);
      expect(got.companyName).toBe(want.companyName);
      // The merchants it was saved with, first and unchanged; switching onboarding off may add the pre-approved.
      expect((got.merchants as unknown[]).slice(0, (want.merchants as unknown[]).length)).toMatchObject(want.merchants as object);
      expect(got.staff).toMatchObject(want.staff as object);
      expect(got.rules).toMatchObject(want.rules as object);
      expect(trialRun(s, P)).toBeNull();
      playsOnAndSavesAgain(s, config);
    });
  }

  it('v6-in-the-office.save plays on in the office only where the office move is on', () => {
    const s = withBuildFlags(load(storageWith(readFileSync(join(DIR, 'v6-in-the-office.save'), 'utf8'))).state, gameFlags(config), P).state;
    expect(inOffice(s)).toBe(config.flags.officeMove);
    // The move is kept either way, so a build with the flag back on shows the office again.
    expect(officeOf(s).moved).not.toBeNull();
    expect(inOffice(withBuildFlags(s, gameFlags(matrix[0]), P).state)).toBe(true);
  });
});

// Saves this build writes with every system on, each holding something of one system still open.

/** Plays seeds with every system on until a step leaves `holds` true, and returns that state. */
function saveHolding(holds: (s: GameState) => boolean): GameState {
  for (let seed = 1; seed <= 60; seed++) {
    // The bot plays the core path and the systems to the report and beyond, then leaves the queues.
    let s = playOn(createInitialState(seed, P, newGameOptions(gameFlags(matrix[0]))), P, 6, 'setup').state;
    for (let steps = 0; steps < 8 * (P.clock.realMsPerBusinessDay / STEP_MS) && s.bank.runEnd === null; steps++) {
      if (holds(s)) return s;
      s = tick(s, STEP_MS, P).state;
    }
  }
  throw new Error('no seed held it');
}

const OPEN = {
  onboarding: saveHolding((s) => pendingApplications(s).length > 0),
  reconciliationBreaks: saveHolding((s) => openBreaks(s).length > 0),
  preArbitration: saveHolding((s) => prearbChargebacks(s).some((c) => c.prearb!.status === 'open' || c.prearb!.status === 'fighting')),
  officeMove: saveHolding((s) => inOffice(s)),
} satisfies Record<(typeof GAME_SYSTEMS)[number], GameState>;

describe.each(matrix)('saves holding open work of a non-core system, under the build with $name (R81)', (config: FlagConfig) => {
  it.each(GAME_SYSTEMS)('a save with %s open loads, lets go of it exactly when that system is off, moves no money, and plays on', (system) => {
    const loaded = load(storageWith(written(OPEN[system]))).state;
    const out = withBuildFlags(loaded, gameFlags(config), P);
    const s = out.state;
    expect(enabled(s)).toEqual(GAME_SYSTEMS.map((x) => config.flags[x]));
    // Switching a system off settles nothing with money: the books are as saved.
    expect(balances(s.ledger)).toEqual(balances(loaded.ledger));
    expect(s.ledger.postings.length).toBe(loaded.ledger.postings.length);
    expect(s.clock).toEqual(loaded.clock);

    if (system === 'onboarding') {
      const pending = pendingApplications(loaded);
      expect(pending.length).toBeGreaterThan(0);
      if (config.flags.onboarding) {
        expect(pendingApplications(s)).toEqual(pending);
        expect(s.merchants).toEqual(loaded.merchants);
      } else {
        // Each pending application is pre-approved, and its merchant added.
        expect(pendingApplications(s)).toEqual([]);
        expect(out.events.filter((e) => e.type === 'applicationApproved').map((e) => e.applicationId)).toEqual(pending.map((a) => a.id));
        for (const a of pending) expect(onboardingOf(s).applications.find((x) => x.id === a.id)!.decision!.by).toBe('preApproved');
        expect(s.merchants.length).toBe(loaded.merchants.length + pending.length);
        expect(s.merchants.slice(0, loaded.merchants.length)).toEqual(loaded.merchants);
      }
    }
    if (system === 'reconciliationBreaks') {
      const open = openBreaks(loaded);
      expect(open.length).toBeGreaterThan(0);
      if (config.flags.reconciliationBreaks) expect(openBreaks(s)).toEqual(open);
      else {
        // Each open break is resolved by the flag, so no payout stays held.
        expect(openBreaks(s)).toEqual([]);
        expect(out.events.filter((e) => e.type === 'breakResolved')).toEqual(open.map((b) => ({ type: 'breakResolved', breakId: b.id, merchantId: b.merchantId, by: 'flagOff' })));
      }
    }
    if (system === 'preArbitration') {
      const live = prearbChargebacks(loaded).filter((c) => c.prearb!.status === 'open' || c.prearb!.status === 'fighting');
      expect(live.length).toBeGreaterThan(0);
      if (config.flags.preArbitration) expect(prearbChargebacks(s)).toEqual(prearbChargebacks(loaded));
      else {
        // Each case open or being fought is withdrawn: the first win stands.
        for (const c of live) expect(s.disputes.items.find((x) => x.id === c.id)!.prearb!.status).toBe('withdrawn');
        expect(out.events.filter((e) => e.type === 'prearbWithdrawn').map((e) => e.caseId)).toEqual(live.map((c) => c.prearb!.id));
      }
    }
    if (system === 'officeMove') {
      expect(inOffice(loaded)).toBe(true);
      expect(inOffice(s)).toBe(config.flags.officeMove);
      expect(officeOf(s).moved).toEqual(officeOf(loaded).moved);
    }

    const after = playsOnAndSavesAgain(s, config);
    // And a build with every system back on picks the game up again.
    const back = withBuildFlags(load(storageWith(written(after))).state, gameFlags(matrix[0]), P).state;
    expect(enabled(back)).toEqual([true, true, true, true]);
    if (system === 'officeMove') expect(inOffice(back)).toBe(true);
    expect(trialRun(back, P)).toBeNull();
  });
});
