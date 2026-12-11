// Writes the save fixtures for P9: real saves as a released build wrote them, and the figures each
// must keep once migrated and loaded by any later build (ledger balances, day, merchants, staff and
// rules). A released format's fixtures are frozen: this script only adds files that are missing, so
// running it again never changes one. Each release that changes the save format runs it once, to add
// the fixtures of the format it releases.
//
//   node tests/save/fixtures/make-fixtures.ts
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PARAMS } from '../../../src/params/params.ts';
import { BUILD_ID, SAVE_VERSION, serialiseSave } from '../../../src/save/serialise.ts';
import { minuteOfDay } from '../../../src/sim/clock.ts';
import { applyCommand, tick, type Command } from '../../../src/sim/core.ts';
import type { RuleSet } from '../../../src/sim/staff/rules.ts';
import { createInitialState, type GameState } from '../../../src/sim/state.ts';
import { play } from '../../bot/player.ts';
import { summarise, type FixtureSummary } from './summary.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const P = PARAMS;
let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown) => {
  const r = applyCommand(s, { id: `fx${++ids}`, type, payload } as Command, P);
  return r.state;
};

/** A new game, the tutorial on and a company name typed, a few minutes in. */
function newGame(): GameState {
  // From format 4, with reconciliation breaks on, from format 5 pre-arbitration, and from format 6 the office move, as the shell's default build has them (R34, R29, R56).
  let s = createInitialState(101, P, { tutorial: true, reconciliationBreaks: true, preArbitration: true, officeMove: true });
  s = run(s, 'setCompanyName', { name: 'Fixture Pay' });
  s = run(s, 'dismissTutorialPrompt', { step: 'welcome' });
  for (let i = 0; i < 300; i++) s = tick(s, 1_000, P).state;
  return s;
}

const RULES: RuleSet = {
  rules: [
    { conditions: [{ signal: 'crossBorder', comparison: 'eq', value: 'yes' }], action: 'decline' },
    { conditions: [{ signal: 'riskScore', comparison: 'ge', value: 70 }], action: 'escalate' },
  ],
  fallback: { action: 'approve' },
};

/** Every core job done by hand until hiring unlocks, a payments analyst hired with two rules, two days and two hours on. */
function hiredWithRules(): GameState {
  let s = createInitialState(202, P, { reconciliationBreaks: true, preArbitration: true, officeMove: true });
  while (s.staff.unlocked === null) {
    for (const q of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: q.id });
    for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id });
    if (s.settlement.lastRunDay !== s.clock.day && minuteOfDay(s.clock, P.clock) >= 16 * 60) s = run(s, 'runSettlement', {});
    s = tick(s, 1_000, P).state;
  }
  const candidate = s.staff.candidates.find((c) => c.role === 'paymentsAnalyst');
  if (candidate === undefined) throw new Error('no payments analyst on offer');
  s = run(s, 'hire', { candidateId: candidate.id });
  s = run(s, 'setRules', { staffId: s.staff.members[0].id, rules: RULES });
  if (s.work.rules.length !== 1) throw new Error('the rules were refused');
  const until = s.clock.day + 2;
  while (s.clock.day < until && s.bank.runEnd === null) s = tick(s, 1_000, P).state;
  for (let i = 0; i < 30; i++) s = tick(s, 1_000, P).state;
  return s;
}

/** From format 6: the core jobs done until hiring unlocks, three hires, one per station, and the company moved into the office (R56). */
function inTheOffice(): GameState {
  let s = createInitialState(303, P, { reconciliationBreaks: true, preArbitration: true, officeMove: true });
  s = run(s, 'setCompanyName', { name: 'Office Pay' });
  while (s.staff.unlocked === null) {
    for (const q of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: q.id });
    for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id });
    if (s.settlement.lastRunDay !== s.clock.day && minuteOfDay(s.clock, P.clock) >= 16 * 60) s = run(s, 'runSettlement', {});
    s = tick(s, 1_000, P).state;
  }
  for (const role of ['paymentsAnalyst', 'disputesAnalyst', 'settlementAnalyst'] as const) {
    const candidate = s.staff.candidates.find((c) => c.role === role);
    if (candidate === undefined) throw new Error(`no ${role} on offer`);
    s = run(s, 'hire', { candidateId: candidate.id });
  }
  s = run(s, 'setRules', { staffId: s.staff.members[0].id, rules: RULES });
  s = run(s, 'moveToOffice', {});
  if (s.office?.moved === null || s.office?.moved === undefined) throw new Error('the move was refused');
  for (let i = 0; i < 600; i++) s = tick(s, 1_000, P).state;
  return s;
}

/** The diligent bot's game, played to the day after its first-review report: settlements, chargebacks, reserves and a hire. */
function diligentRun(): GameState {
  return play(7, 'diligent', P, 12).state;
}

const FIXTURES: Readonly<Record<string, () => GameState>> = {
  [`v${SAVE_VERSION}-new-game.save`]: newGame,
  [`v${SAVE_VERSION}-hired-with-rules.save`]: hiredWithRules,
  [`v${SAVE_VERSION}-diligent-first-review.save`]: diligentRun,
  // From format 6 (R56).
  [`v${SAVE_VERSION}-in-the-office.save`]: inTheOffice,
};

const expectedPath = join(HERE, 'expected.json');
const expected = (existsSync(expectedPath) ? JSON.parse(readFileSync(expectedPath, 'utf8')) : {}) as Record<string, FixtureSummary & { readonly build: string }>;
let added = 0;
for (const [name, make] of Object.entries(FIXTURES)) {
  const file = join(HERE, name);
  if (existsSync(file)) continue;
  const state = make();
  writeFileSync(file, serialiseSave(state, { build: BUILD_ID, generation: 1 }));
  expected[name] = { build: BUILD_ID, ...summarise(state) };
  added += 1;
  console.log(`wrote ${name}: day ${state.clock.day}`);
}
if (added > 0) writeFileSync(expectedPath, `${JSON.stringify(expected, null, 2)}\n`);
console.log(added === 0 ? 'every fixture exists; nothing written' : `${added} fixture(s) added`);
