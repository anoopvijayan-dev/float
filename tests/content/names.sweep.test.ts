// Seeded sweep for R76 over many generated games, not just the three seeds in names.test.ts.
// Seeds come from a fixed-seed generator, so a failure names its seed and reproduces. Each game is
// checked against an independent recount, not the code under test:
// - every merchant and application name is one of the prefix x suffix pairs for that merchant's type;
// - no two merchants, and no merchant and pending application, share a name;
// - every candidate and staff member is a given x family pair, and no two share a name;
// - every card the game holds is exactly four ASCII digits, and the serialised state holds no run of
//   digits as long as a card number and no real payments name.
// Onboarding on (applications to decide, all left pending or approved by default) and off
// (merchants arrive pre-approved, filling to the merchant cap) are both swept.
import { describe, expect, it } from 'vitest';
import { PARAMS, type MerchantTypeId } from '../../src/params/params.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { FAMILY_NAMES, GIVEN_NAMES, NAME_PREFIXES, NAME_SUFFIXES } from '../../src/sim/names.ts';
import { onboardingOf, pendingApplications } from '../../src/sim/onboarding.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { createRng, nextBelow, type RngState } from '../../src/sim/rng.ts';
import { unlockHiring } from '../../src/sim/staff/hiring.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { cardNumberLikeRuns, realNamesIn } from './real-names.ts';

const SWEEP_SEED = 37_076;
const GAMES = 300;
const DAYS = 5;

function namesFor(type: MerchantTypeId): Set<string> {
  const out = new Set<string>();
  for (const p of NAME_PREFIXES) for (const s of NAME_SUFFIXES[type]) out.add(`${p} ${s}`);
  return out;
}
const PEOPLE = new Set(GIVEN_NAMES.flatMap((g) => FAMILY_NAMES.map((f) => `${g} ${f}`)));

function seeds(): number[] {
  let rng: RngState = createRng(SWEEP_SEED);
  const out: number[] = [];
  for (let i = 0; i < GAMES; i++) {
    const d = nextBelow(rng, 2_147_483_647);
    rng = d.rng;
    out.push(d.value);
  }
  // Boundary seeds too.
  return [0, 1, 2_147_483_646, ...out];
}

let ids = 0;
function play(seed: number, onboarding: boolean): GameState {
  let s = createInitialState(seed, PARAMS, { onboarding, tutorial: false });
  s = unlockHiring(s, { day: 1, minute: 540 }, 'coreJobs', PARAMS).state;
  while (s.clock.day <= DAYS && s.bank.runEnd === null) {
    s = tick(s, 5000, PARAMS).state;
    for (const p of authorisationQueue(s)) s = applyCommand(s, { id: `sweep-${++ids}`, type: 'approvePayment', payload: { paymentId: p.id } } as Command, PARAMS).state;
  }
  return s;
}

/** Every R76 problem in one game, as readable strings; empty when the game is clean. */
function problems(s: GameState): string[] {
  const found: string[] = [];
  const merchantNames = s.merchants.map((m) => m.name);
  for (const m of s.merchants) if (!namesFor(m.type).has(m.name)) found.push(`merchant ${m.name} (${m.type}) not from the lists`);
  for (const a of onboardingOf(s).applications) if (!namesFor(a.type).has(a.name)) found.push(`application ${a.name} (${a.type}) not from the lists`);
  const live = [...merchantNames, ...pendingApplications(s).map((a) => a.name)];
  if (new Set(live).size !== live.length) found.push(`duplicate merchant names: ${live.join(', ')}`);
  const people = [...s.staff.candidates.map((c) => c.name), ...s.staff.members.map((m) => m.name)];
  for (const n of people) if (!PEOPLE.has(n)) found.push(`person ${n} not from the lists`);
  const members = s.staff.members.map((m) => m.name);
  if (new Set(members).size !== members.length) found.push(`duplicate staff names: ${members.join(', ')}`);
  for (const p of s.payments.items) if (!/^[0-9]{4}$/.test(p.signals.cardLast4)) found.push(`card ${JSON.stringify(p.signals.cardLast4)}`);
  const text = JSON.stringify(s);
  const runs = cardNumberLikeRuns(text.replace(/"[^"]*":/g, ''));
  if (runs.length > 0) found.push(`card-number-like runs: ${runs.slice(0, 3).join(', ')}`);
  const real = realNamesIn(text);
  if (real.length > 0) found.push(`real names: ${real.join(', ')}`);
  return found;
}

describe(`R76 sweep: ${GAMES + 3} seeds from ${SWEEP_SEED}, ${DAYS} business days each`, () => {
  for (const onboarding of [true, false]) {
    it(`names and cards stay fictional and last-four only with onboarding ${onboarding ? 'on' : 'off'}`, () => {
      const failures: Record<number, string[]> = {};
      let payments = 0;
      let merchants = 0;
      let candidates = 0;
      let applications = 0;
      for (const seed of seeds()) {
        const s = play(seed, onboarding);
        payments += s.payments.items.length;
        merchants += s.merchants.length;
        candidates += s.staff.candidates.length;
        applications += onboardingOf(s).applications.length;
        const p = problems(s);
        if (p.length > 0) failures[seed] = p;
      }
      expect(failures).toEqual({});
      // The sweep exercised what it claims to.
      expect(payments).toBeGreaterThan(GAMES * 10);
      expect(merchants).toBeGreaterThan(GAMES * 2);
      expect(candidates).toBeGreaterThan(GAMES);
      if (onboarding) expect(applications).toBeGreaterThan(0);
    }, 240_000);
  }

  it('the sweep catches a planted problem, so a clean result means something', () => {
    const s = play(seeds()[3], true);
    const [first, ...rest] = s.payments.items;
    const pan: GameState = { ...s, payments: { ...s.payments, items: [{ ...first, signals: { ...first.signals, cardLast4: '4111111111111111' } }, ...rest] } };
    expect(problems(pan).some((p) => p.startsWith('card '))).toBe(true);
    const twin: GameState = { ...s, merchants: [...s.merchants, { ...s.merchants[0] }] };
    expect(problems(twin).some((p) => p.startsWith('duplicate merchant'))).toBe(true);
    const real: GameState = { ...s, merchants: [{ ...s.merchants[0], name: 'Visa Coffee House' }, ...s.merchants.slice(1)] };
    expect(problems(real).length).toBeGreaterThan(0);
  });
});
