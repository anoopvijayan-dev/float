// Fictional names only, and the last four digits of a card only (R76). The name lists hold no real
// card network, processor, bank or payment app; every merchant, applicant and candidate a game
// generates is built from those lists; and a card is only ever its last four digits, which the save
// schema enforces too, so a full card number can neither be generated nor loaded.
import { describe, expect, it } from 'vitest';
import { PARAMS, type MerchantTypeId } from '../../src/params/params.ts';
import { exportCode, importCode } from '../../src/save/code.ts';
import { validateState } from '../../src/save/validate.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { FAMILY_NAMES, GIVEN_NAMES, NAME_PREFIXES, NAME_SUFFIXES, cardLast4, merchantName, personName } from '../../src/sim/names.ts';
import { onboardingOf } from '../../src/sim/onboarding.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { createRng, type RngState } from '../../src/sim/rng.ts';
import { unlockHiring } from '../../src/sim/staff/hiring.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { cardNumberLikeRuns, realNamesIn } from './real-names.ts';

const TYPES = Object.keys(NAME_SUFFIXES) as MerchantTypeId[];

/** Every merchant name the lists can make, for every type. */
const ALL_MERCHANT_NAMES = new Set(TYPES.flatMap((t) => NAME_PREFIXES.flatMap((p) => NAME_SUFFIXES[t].map((s) => `${p} ${s}`))));
const ALL_PERSON_NAMES = new Set(GIVEN_NAMES.flatMap((g) => FAMILY_NAMES.map((f) => `${g} ${f}`)));

describe('the audit helpers', () => {
  it('find a real name as a whole word only, case-sensitively', () => {
    expect(realNamesIn('Paid by Visa debit')).toEqual(['Visa']);
    expect(realNamesIn('Barclays and Stripe')).toEqual(['Stripe', 'Barclays']);
    expect(realNamesIn('a visa to travel, Visalia, Revisa')).toEqual([]);
    expect(realNamesIn('Bramble Coffee House')).toEqual([]);
  });

  it('find card-number-like runs of 12 digits or more, grouped or not, and nothing shorter', () => {
    expect(cardNumberLikeRuns('card 4111111111111111 ok')).toEqual(['4111111111111111']);
    expect(cardNumberLikeRuns('4111 1111 1111 1111')).toEqual(['4111 1111 1111 1111']);
    expect(cardNumberLikeRuns('4111-1111-1111')).toEqual(['4111-1111-1111']);
    expect(cardNumberLikeRuns('123456789012')).toEqual(['123456789012']);
    expect(cardNumberLikeRuns('12345678901')).toEqual([]);
    expect(cardNumberLikeRuns('•••• 4242, £1,240.00, Day 6 · 16:52')).toEqual([]);
  });
});

describe('the fictional name lists (R76)', () => {
  it('hold no real payments name, alone or in any name they make', () => {
    const words = [...NAME_PREFIXES, ...TYPES.flatMap((t) => NAME_SUFFIXES[t]), ...GIVEN_NAMES, ...FAMILY_NAMES];
    expect(words.flatMap(realNamesIn)).toEqual([]);
    expect([...ALL_MERCHANT_NAMES, ...ALL_PERSON_NAMES].flatMap(realNamesIn)).toEqual([]);
  });

  it('make enough distinct names for the merchant cap and every candidate', () => {
    for (const t of TYPES) expect(NAME_PREFIXES.length * NAME_SUFFIXES[t].length).toBeGreaterThanOrEqual(PARAMS.onboarding.maxMerchants);
    expect(ALL_PERSON_NAMES.size).toBe(GIVEN_NAMES.length * FAMILY_NAMES.length);
  });
});

describe('merchantName and personName', () => {
  it('give a listed name not already taken, and the only free one when one is left', () => {
    const rng = createRng(7);
    for (const t of TYPES) {
      const all = NAME_PREFIXES.flatMap((p) => NAME_SUFFIXES[t].map((s) => `${p} ${s}`));
      const last = all[all.length - 1];
      expect(merchantName(rng, t, new Set(all.slice(0, -1))).value).toBe(last);
      expect(() => merchantName(rng, t, new Set(all))).toThrow(RangeError);
    }
    const people = [...ALL_PERSON_NAMES];
    expect(personName(rng, new Set(people.slice(1))).value).toBe(people[0]);
    expect(() => personName(rng, new Set(people))).toThrow(RangeError);
  });
});

describe('cardLast4', () => {
  it('is always exactly four digits, padded with zeros', () => {
    let rng: RngState = createRng(1);
    const seen = new Set<string>();
    for (let i = 0; i < 5000; i++) {
      const d = cardLast4(rng);
      rng = d.rng;
      expect(d.value).toMatch(/^\d{4}$/);
      seen.add(d.value);
    }
    // Spread across the whole range: a short or long value would have failed above.
    expect(seen.size).toBeGreaterThan(3000);
    expect([...seen].some((v) => v.startsWith('0'))).toBe(true);
  });
});

let ids = 0;
function approveAll(state: GameState): GameState {
  let s = state;
  for (const p of authorisationQueue(s)) s = applyCommand(s, { id: `names-${++ids}`, type: 'approvePayment', payload: { paymentId: p.id } } as Command, PARAMS).state;
  return s;
}

/** A game played `days` business days, approving every payment, with hiring unlocked on day 1. */
function played(seed: number, days: number): GameState {
  let s = createInitialState(seed, PARAMS);
  s = unlockHiring(s, { day: 1, minute: 540 }, 'coreJobs', PARAMS).state;
  while (s.clock.day <= days && s.bank.runEnd === null) s = approveAll(tick(s, 5000, PARAMS).state);
  return s;
}

describe('names and cards in generated games (R76)', () => {
  const games = [11, 2026, 90_001].map((seed) => played(seed, 6));

  it('name every merchant, applicant and candidate from the fictional lists only', () => {
    for (const s of games) {
      expect(s.merchants.length).toBeGreaterThan(0);
      expect(s.staff.candidates.length).toBeGreaterThan(0);
      for (const m of s.merchants) expect(ALL_MERCHANT_NAMES.has(m.name), m.name).toBe(true);
      for (const a of onboardingOf(s).applications) expect(ALL_MERCHANT_NAMES.has(a.name), a.name).toBe(true);
      for (const c of s.staff.candidates) expect(ALL_PERSON_NAMES.has(c.name), c.name).toBe(true);
    }
    // Onboarding brought applications in, so applicants were checked, not just the starting merchants.
    expect(games.some((s) => onboardingOf(s).applications.length > 0)).toBe(true);
  });

  it('hold each card as its last four digits only, and nothing in the state looks like a full card number', () => {
    for (const s of games) {
      const payments = s.payments.items;
      expect(payments.length).toBeGreaterThan(0);
      for (const p of payments) expect(p.signals.cardLast4).toMatch(/^\d{4}$/);
      const text = JSON.stringify(s);
      expect(cardNumberLikeRuns(text.replace(/"[^"]*":/g, ''))).toEqual([]);
      expect(realNamesIn(text)).toEqual([]);
    }
  });

  it('refuse a save whose card is more than four digits, so a full number cannot be loaded', async () => {
    const s = games[0];
    const [first, ...rest] = s.payments.items;
    const withPan = (last4: string): GameState => ({ ...s, payments: { ...s.payments, items: [{ ...first, signals: { ...first.signals, cardLast4: last4 } }, ...rest] } });
    expect(validateState(JSON.parse(JSON.stringify(withPan('4242'))))).toMatchObject({ ok: true });
    expect(validateState(JSON.parse(JSON.stringify(withPan('42424')))).ok).toBe(false);
    expect(validateState(JSON.parse(JSON.stringify(withPan('424')))).ok).toBe(false);
    expect(validateState(JSON.parse(JSON.stringify(withPan('4111111111111111')))).ok).toBe(false);
    expect(validateState(JSON.parse(JSON.stringify(withPan('4111 1111')))).ok).toBe(false);
    expect((await importCode(await exportCode(withPan('4111111111111111')))).ok).toBe(false);
  });
});
