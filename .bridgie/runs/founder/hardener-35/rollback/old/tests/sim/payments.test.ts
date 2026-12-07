// Payments (R22, R23, R24): merchants' hidden profiles, payment generation with imperfect signals,
// the authorisation queue, capture postings, false declines and held-payment abandonment.
import { describe, expect, it } from 'vitest';
import { MERCHANT_TYPE_IDS, PARAMS, type MerchantParams, type Params } from '../../src/params/params.ts';
import { steady } from './steady.ts';
import { applyCommand, replay, step, tick, type Command, type Input } from '../../src/sim/core.ts';
import { balance, merchantAccount, trialBalance } from '../../src/sim/ledger.ts';
import { createMerchant, createStartingMerchants, SATISFACTION_MAX, withSatisfaction, type Merchant } from '../../src/sim/merchants.ts';
import { COUNTRIES, NAME_PREFIXES, NAME_SUFFIXES } from '../../src/sim/names.ts';
import {
  authorisationQueue,
  dailyCountRange,
  decisionOutlook,
  generatePayment,
  largeAmountFrom,
  riskScore,
  scheduleDay,
  signalFlags,
  type Payment,
  type SignalFlags,
} from '../../src/sim/payments.ts';
import { createRng, nextBelow, type RngState } from '../../src/sim/rng.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const P = steady(PARAMS);
const DAY_MS = P.clock.realMsPerBusinessDay;

function cmd(id: string, type: 'approvePayment' | 'declinePayment' | 'holdPayment', paymentId: unknown): Command {
  return { id, type, payload: { paymentId } } as Command;
}

/** A game with exactly one queued payment, built on a generated one, and nothing else scheduled. */
function withOne(over: Partial<Omit<Payment, 'signals' | 'truth'>> & { signals?: Partial<Payment['signals']>; truth?: Partial<Payment['truth']> } = {}, merchant: Partial<Merchant> = {}): GameState {
  const base = createInitialState(1, P);
  const template = [...base.payments.items, ...base.payments.scheduled][0];
  const payment: Payment = {
    ...template,
    id: 'pay-t',
    merchantId: 'm1',
    day: 1,
    arrivalMs: 0,
    status: 'pending',
    decision: null,
    capturePostingId: null,
    ...over,
    signals: { ...template.signals, amount: 1234, ...over.signals },
    truth: { fraudulent: false, disputed: false, ...over.truth },
  };
  return {
    ...base,
    payments: { scheduled: [], items: [payment], nextSeq: 100 },
    merchants: base.merchants.map((m) => (m.id === 'm1' ? { ...m, ...merchant } : m)),
  };
}

const m1 = (s: GameState) => s.merchants.find((m) => m.id === 'm1')!;
const only = (s: GameState) => s.payments.items.find((p) => p.id === 'pay-t')!;

describe('merchants and their hidden profiles (R24)', () => {
  it('starts with the params’ starting merchants, active from day 1 at the starting satisfaction', () => {
    const { merchants } = createStartingMerchants(createRng(5), P.merchants, P.reserves);
    expect(merchants.map((m) => [m.id, m.type, m.firstPaymentDay, m.satisfaction, m.status])).toEqual([
      ['m1', 'cafe', 1, 80, 'active'],
      ['m2', 'electronics', 1, 80, 'active'],
    ]);
    expect(createInitialState(5, P).merchants).toEqual(merchants);
  });

  it('starts as many of each type as the params say, with distinct fictional names', () => {
    const many: MerchantParams = {
      ...P.merchants,
      types: { ...P.merchants.types, cafe: { ...P.merchants.types.cafe, startingCount: 12 }, subscriptions: { ...P.merchants.types.subscriptions, startingCount: 2 } },
    };
    const { merchants } = createStartingMerchants(createRng(9), many, P.reserves);
    expect(merchants.filter((m) => m.type === 'cafe')).toHaveLength(12);
    expect(merchants.filter((m) => m.type === 'electronics')).toHaveLength(1);
    expect(merchants.filter((m) => m.type === 'subscriptions')).toHaveLength(2);
    expect(merchants.map((m) => m.id)).toEqual(merchants.map((_, i) => `m${i + 1}`));
    expect(new Set(merchants.map((m) => m.name)).size).toBe(merchants.length);
    for (const m of merchants) {
      const [prefix, ...rest] = m.name.split(' ');
      expect(NAME_PREFIXES).toContain(prefix);
      expect(NAME_SUFFIXES[m.type]).toContain(rest.join(' '));
    }
  });

  it('draws each hidden rate and months trading within the type’s ranges, reaching both ends', () => {
    for (const type of MERCHANT_TYPE_IDS) {
      const t = P.merchants.types[type];
      const seen = { fraud: new Set<number>(), months: new Set<number>() };
      let rng = createRng(77);
      for (let i = 0; i < 3000; i++) {
        const made = createMerchant(rng, P.merchants, { id: 'm1', type, firstPaymentDay: 3, takenNames: new Set(), reserve: P.reserves.starting[type] });
        rng = made.rng;
        const { profile } = made.merchant;
        for (const [value, range] of [
          [profile.fraudBps, t.fraudBps],
          [profile.disputeBps, t.disputeBps],
          [profile.refundBps, t.refundBps],
          [profile.failureBps, t.failureBps],
        ] as const) {
          expect(value).toBeGreaterThanOrEqual(range.minBps);
          expect(value).toBeLessThanOrEqual(range.maxBps);
        }
        expect(made.merchant.monthsTrading).toBeGreaterThanOrEqual(P.merchants.monthsTrading.min);
        expect(made.merchant.monthsTrading).toBeLessThanOrEqual(P.merchants.monthsTrading.max);
        expect(made.merchant.firstPaymentDay).toBe(3);
        seen.fraud.add(profile.fraudBps);
        seen.months.add(made.merchant.monthsTrading);
      }
      expect(seen.fraud.has(t.fraudBps.minBps) && seen.fraud.has(t.fraudBps.maxBps)).toBe(true);
      expect(seen.months.has(P.merchants.monthsTrading.min) && seen.months.has(P.merchants.monthsTrading.max)).toBe(true);
    }
  });

  it('never repeats a taken name and says so when none is left', () => {
    const taken = new Set(NAME_PREFIXES.flatMap((p) => NAME_SUFFIXES.cafe.map((s) => `${p} ${s}`)));
    const last = [...taken].pop()!;
    taken.delete(last);
    expect(createMerchant(createRng(1), P.merchants, { id: 'm9', type: 'cafe', firstPaymentDay: 1, takenNames: taken, reserve: P.reserves.starting.cafe }).merchant.name).toBe(last);
    taken.add(last);
    expect(() => createMerchant(createRng(1), P.merchants, { id: 'm9', type: 'cafe', firstPaymentDay: 1, takenNames: taken, reserve: P.reserves.starting.cafe })).toThrow('no free merchant name left for type cafe');
  });

  it('keeps satisfaction from 0 to 100', () => {
    const m = createStartingMerchants(createRng(1), P.merchants, P.reserves).merchants[0];
    expect(withSatisfaction(m, -5).satisfaction).toBe(75);
    expect(withSatisfaction({ ...m, satisfaction: 3 }, -5).satisfaction).toBe(0);
    expect(withSatisfaction({ ...m, satisfaction: 5 }, -5).satisfaction).toBe(0);
    expect(withSatisfaction({ ...m, satisfaction: 98 }, 5).satisfaction).toBe(SATISFACTION_MAX);
    expect(withSatisfaction({ ...m, satisfaction: 95 }, 5).satisfaction).toBe(100);
    const floor = { ...m, satisfaction: 0 };
    expect(withSatisfaction(floor, -5)).toBe(floor);
  });
});

describe('visible signals and the risk score', () => {
  const p = P.payments;
  const base = { amount: 650, cardAgeDays: 400, cardCountry: 'GB', ipCountry: 'GB', threeDs: 'authenticated' as const, velocity24h: 1 };
  const none: SignalFlags = { crossBorder: false, notAuthenticated: false, attempted: false, newCard: false, highVelocity: false, largeAmount: false };

  it('reads each signal on both sides of its threshold', () => {
    expect(signalFlags(base, 650, p)).toEqual(none);
    expect(largeAmountFrom(650, p)).toBe(1300);
    expect(largeAmountFrom(18_001, p)).toBe(36_002);
    expect(largeAmountFrom(3, { ...p, largeAmountMultipleBps: 15_000 })).toBe(5); // 4.5 rounds half-up
    expect(signalFlags({ ...base, amount: 1299 }, 650, p).largeAmount).toBe(false);
    expect(signalFlags({ ...base, amount: 1300 }, 650, p).largeAmount).toBe(true);
    expect(signalFlags({ ...base, cardAgeDays: 29 }, 650, p).newCard).toBe(true);
    expect(signalFlags({ ...base, cardAgeDays: 30 }, 650, p).newCard).toBe(false);
    expect(signalFlags({ ...base, velocity24h: 3 }, 650, p).highVelocity).toBe(false);
    expect(signalFlags({ ...base, velocity24h: 4 }, 650, p).highVelocity).toBe(true);
    expect(signalFlags({ ...base, ipCountry: 'FR' }, 650, p).crossBorder).toBe(true);
    expect(signalFlags({ ...base, threeDs: 'attempted' }, 650, p)).toEqual({ ...none, attempted: true });
    expect(signalFlags({ ...base, threeDs: 'notAuthenticated' }, 650, p)).toEqual({ ...none, notAuthenticated: true });
  });

  it('adds each signal’s points, the hidden fraud uplift and the noise, kept from 0 to 99', () => {
    expect(riskScore(none, false, 0, p)).toBe(0);
    expect(riskScore(none, false, 7, p)).toBe(7);
    expect(riskScore(none, false, -1, p)).toBe(0);
    expect(riskScore(none, true, 0, p)).toBe(15);
    expect(riskScore({ ...none, crossBorder: true }, false, 0, p)).toBe(20);
    expect(riskScore({ ...none, notAuthenticated: true }, false, 0, p)).toBe(25);
    expect(riskScore({ ...none, attempted: true }, false, 0, p)).toBe(10);
    expect(riskScore({ ...none, newCard: true }, false, 0, p)).toBe(15);
    expect(riskScore({ ...none, highVelocity: true }, false, 0, p)).toBe(15);
    expect(riskScore({ ...none, largeAmount: true }, false, 0, p)).toBe(10);
    const worst = { ...none, crossBorder: true, notAuthenticated: true, newCard: true, highVelocity: true, largeAmount: true };
    expect(riskScore(worst, false, -1, p)).toBe(84);
    expect(riskScore(worst, false, 14, p)).toBe(99);
    expect(riskScore(worst, false, 15, p)).toBe(99);
    expect(riskScore(worst, true, -15, p)).toBe(85);
  });
});

describe('payment generation (R24): the truth comes from the hidden profile, the signals hint at it', () => {
  const merchant = (profile: Partial<Merchant['profile']>): Merchant => ({
    ...createStartingMerchants(createRng(1), P.merchants, P.reserves).merchants[0],
    profile: { fraudBps: 5000, disputeBps: 2000, refundBps: 100, failureBps: 10, ...profile },
  });
  const type = P.merchants.types.cafe;

  function sample(m: Merchant, n: number, params: Params = P): Payment[] {
    let rng: RngState = createRng(2024);
    const out: Payment[] = [];
    for (let i = 0; i < n; i++) {
      const made = generatePayment(rng, m, type, params.payments, { id: `pay-${i}`, day: 1, arrivalMs: i });
      rng = made.rng;
      out.push(made.payment);
    }
    return out;
  }

  it('makes every payment fraud at a 100% fraud rate and none at 0%, and never disputes a fraud', () => {
    expect(sample(merchant({ fraudBps: 10_000 }), 300).every((p) => p.truth.fraudulent && !p.truth.disputed)).toBe(true);
    const genuine = sample(merchant({ fraudBps: 0, disputeBps: 10_000 }), 300);
    expect(genuine.every((p) => !p.truth.fraudulent && p.truth.disputed)).toBe(true);
    expect(sample(merchant({ fraudBps: 0, disputeBps: 0 }), 300).some((p) => p.truth.disputed)).toBe(false);
  });

  const payments = sample(merchant({}), 20_000);
  const fraud = payments.filter((p) => p.truth.fraudulent);
  const genuine = payments.filter((p) => !p.truth.fraudulent);
  const flags = (p: Payment) => signalFlags(p.signals, type.averageTicketPence, P.payments);
  const rate = (group: Payment[], test: (p: Payment) => boolean) => (group.filter(test).length * 10_000) / group.length;

  it('draws fraud and disputes at the merchant’s rates', () => {
    expect(Math.abs(rate(payments, (p) => p.truth.fraudulent) - 5000)).toBeLessThan(250);
    expect(Math.abs(rate(genuine, (p) => p.truth.disputed) - 2000)).toBeLessThan(250);
  });

  const SIGNALS: readonly [keyof SignalFlags, { genuineBps: number; fraudBps: number }][] = [
    ['crossBorder', P.payments.crossBorder],
    ['newCard', P.payments.newCard],
    ['highVelocity', P.payments.highVelocity],
    ['largeAmount', P.payments.largeAmount],
  ];

  for (const [name, likelihood] of SIGNALS) {
    it(`shows ${name} at its likelihood for each truth, and it is wrong both ways sometimes`, () => {
      expect(Math.abs(rate(genuine, (p) => flags(p)[name]) - likelihood.genuineBps)).toBeLessThan(250);
      expect(Math.abs(rate(fraud, (p) => flags(p)[name]) - likelihood.fraudBps)).toBeLessThan(250);
      // No single signal is always right (R24): it flags some genuine payments and misses some fraud.
      expect(genuine.some((p) => flags(p)[name])).toBe(true);
      expect(fraud.some((p) => !flags(p)[name])).toBe(true);
    });
  }

  it('shows 3-D Secure results at their likelihoods, with authenticated fraud and unauthenticated genuine payments', () => {
    const tds = P.payments;
    for (const [group, key] of [
      [genuine, 'genuineBps'],
      [fraud, 'fraudBps'],
    ] as const) {
      expect(Math.abs(rate(group, (p) => p.signals.threeDs === 'authenticated') - tds.threeDsAuthenticated[key])).toBeLessThan(250);
      expect(Math.abs(rate(group, (p) => p.signals.threeDs === 'attempted') - tds.threeDsAttempted[key])).toBeLessThan(250);
      const rest = 10_000 - tds.threeDsAuthenticated[key] - tds.threeDsAttempted[key];
      expect(Math.abs(rate(group, (p) => p.signals.threeDs === 'notAuthenticated') - rest)).toBeLessThan(250);
    }
    expect(fraud.some((p) => p.signals.threeDs === 'authenticated')).toBe(true);
    expect(genuine.some((p) => p.signals.threeDs === 'notAuthenticated')).toBe(true);
  });

  it('gives a risk score that leans to the truth but is wrong both ways sometimes', () => {
    const mean = (g: Payment[]) => g.reduce((s, p) => s + p.signals.riskScore, 0) / g.length;
    expect(mean(fraud)).toBeGreaterThan(mean(genuine) + 20);
    expect(fraud.some((p) => p.signals.riskScore < 40)).toBe(true);
    expect(genuine.some((p) => p.signals.riskScore >= 60)).toBe(true);
    const scores = payments.map((p) => p.signals.riskScore);
    expect(Math.min(...scores)).toBe(0);
    expect(Math.max(...scores)).toBeLessThanOrEqual(99);
    for (const p of payments) {
      const f = flags(p);
      const points = riskScore(f, p.truth.fraudulent, 0, P.payments);
      // The score is the signals’ points plus noise from −15 to +15, kept from 0 to 99.
      expect(p.signals.riskScore).toBeGreaterThanOrEqual(Math.max(0, points - 15));
      expect(p.signals.riskScore).toBeLessThanOrEqual(Math.min(99, points + 15));
    }
  });

  it('keeps every signal in its range, with consistent countries and a four-digit card ending', () => {
    const large = largeAmountFrom(type.averageTicketPence, P.payments);
    for (const p of payments) {
      const s = p.signals;
      const f = flags(p);
      if (f.largeAmount) expect(s.amount).toBeLessThanOrEqual(2 * large);
      else expect(s.amount).toBeGreaterThanOrEqual(Math.floor(type.averageTicketPence / 4));
      expect(s.cardAgeDays).toBeGreaterThanOrEqual(0);
      expect(s.cardAgeDays).toBeLessThanOrEqual(P.payments.maxCardAgeDays);
      expect(s.velocity24h).toBeGreaterThanOrEqual(1);
      expect(s.velocity24h).toBeLessThanOrEqual(P.payments.maxVelocity);
      expect(s.cardLast4).toMatch(/^\d{4}$/);
      expect(s.cardCountry === 'GB' || s.cardCountry !== s.ipCountry || !f.crossBorder).toBe(true);
      expect(Number.isSafeInteger(s.amount)).toBe(true);
      expect(p.status).toBe('pending');
    }
    const amounts = payments.map((p) => p.signals.amount);
    expect(Math.min(...amounts)).toBe(Math.floor(type.averageTicketPence / 4));
    expect(amounts).toContain(large - 1);
    expect(amounts).toContain(large);
    expect(Math.max(...amounts)).toBe(2 * large);
    // With a short range, every card age is drawn, new (0 to 4) and old (5 to 8), and nothing else.
    const short = { ...P, payments: { ...P.payments, newCardDays: 5, maxCardAgeDays: 8 } };
    const shortAges = sample(merchant({}), 2000, short).map((p) => [p.signals.cardAgeDays, signalFlags(p.signals, type.averageTicketPence, short.payments).newCard]);
    expect(new Set(shortAges.map(([age]) => age))).toEqual(new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]));
    for (const [age, isNew] of shortAges) expect(isNew).toBe((age as number) < 5);
    const velocities = new Set(payments.map((p) => p.signals.velocity24h));
    for (let v = 1; v <= P.payments.maxVelocity; v++) expect(velocities.has(v)).toBe(true);
    for (const p of payments) {
      expect(COUNTRIES).toContain(p.signals.cardCountry);
      expect(COUNTRIES).toContain(p.signals.ipCountry);
    }
    const domestic = rate(payments, (p) => p.signals.cardCountry === 'GB');
    expect(Math.abs(domestic - P.payments.domesticCardBps)).toBeLessThan(250);
  });

  it('has no signal in the params that is ever certain', () => {
    for (const s of [P.payments.crossBorder, P.payments.threeDsAuthenticated, P.payments.threeDsAttempted, P.payments.newCard, P.payments.highVelocity, P.payments.largeAmount]) {
      for (const bps of [s.genuineBps, s.fraudBps]) {
        expect(bps).toBeGreaterThan(0);
        expect(bps).toBeLessThan(10_000);
      }
    }
    for (const key of ['genuineBps', 'fraudBps'] as const) {
      expect(P.payments.threeDsAuthenticated[key] + P.payments.threeDsAttempted[key]).toBeLessThan(10_000);
    }
    // Each risky value is likelier for fraud; authentication is likelier for genuine payments.
    for (const s of [P.payments.crossBorder, P.payments.newCard, P.payments.highVelocity, P.payments.largeAmount]) expect(s.fraudBps).toBeGreaterThan(s.genuineBps);
    expect(P.payments.threeDsAuthenticated.genuineBps).toBeGreaterThan(P.payments.threeDsAuthenticated.fraudBps);
  });
});

describe('scheduling a day’s payments', () => {
  it('sends from half to one and a half times the daily average', () => {
    expect(dailyCountRange(6)).toEqual({ min: 3, max: 9 });
    expect(dailyCountRange(5)).toEqual({ min: 3, max: 7 });
    expect(dailyCountRange(4)).toEqual({ min: 2, max: 6 });
    expect(dailyCountRange(1)).toEqual({ min: 1, max: 1 });
    expect(dailyCountRange(0)).toEqual({ min: 0, max: 0 });
  });

  it('spreads the day’s payments one to each equal slot, with ids in arrival order', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const state = createInitialState(seed, P);
      const all = [...state.payments.items, ...state.payments.scheduled];
      const n = all.length;
      const slot = Math.floor(DAY_MS / n);
      all.forEach((p, i) => {
        expect(p.id).toBe(`pay-${i + 1}`);
        expect(p.day).toBe(1);
        expect(p.arrivalMs).toBeGreaterThanOrEqual(i * slot);
        expect(p.arrivalMs).toBeLessThan((i + 1) * slot);
      });
      expect(state.payments.nextSeq).toBe(n + 1);
      const byMerchant = (id: string) => all.filter((p) => p.merchantId === id).length;
      expect(byMerchant('m1')).toBeGreaterThanOrEqual(3);
      expect(byMerchant('m1')).toBeLessThanOrEqual(9);
      expect(byMerchant('m2')).toBeGreaterThanOrEqual(2);
      expect(byMerchant('m2')).toBeLessThanOrEqual(6);
    }
  });

  it('schedules only active merchants whose first payment day has come', () => {
    const start = createInitialState(3, P);
    const empty = { ...start, payments: { scheduled: [], items: [], nextSeq: 1 } };
    const later = { ...empty, merchants: empty.merchants.map((m) => (m.id === 'm2' ? { ...m, firstPaymentDay: 4 } : m)) };
    expect(new Set(scheduleDay(later, 3, P).payments.scheduled.map((p) => p.merchantId))).toEqual(new Set(['m1']));
    expect(new Set(scheduleDay(later, 4, P).payments.scheduled.map((p) => p.merchantId))).toEqual(new Set(['m1', 'm2']));
    expect(scheduleDay({ ...empty, merchants: [] }, 2, P).payments.scheduled).toEqual([]);
  });
});

describe('the authorisation queue (R22)', () => {
  it('puts a payment in the queue in the step that passes its arrival time, and not before', () => {
    const start = createInitialState(1, P);
    const first = start.payments.scheduled[0];
    expect(start.payments.items).toEqual([]);
    expect(first.arrivalMs).toBeGreaterThan(0);
    const before = tick(start, first.arrivalMs, P);
    expect(authorisationQueue(before.state)).toEqual([]);
    expect(before.events.filter((e) => e.type === 'paymentArrived')).toEqual([]);
    const at = tick(before.state, 1, P);
    expect(authorisationQueue(at.state).map((p) => p.id)).toEqual(['pay-1']);
    expect(at.events).toEqual([{ type: 'paymentArrived', paymentId: 'pay-1', merchantId: first.merchantId }]);
  });

  it('brings every one of the day’s payments in before the cutoff and schedules the next day', () => {
    const start = createInitialState(4, P);
    const n = start.payments.scheduled.length;
    const before = tick(start, DAY_MS - 1, P);
    expect(before.state.payments.items).toHaveLength(n);
    expect(start.payments.items).toEqual([]);
    expect(before.state.payments.scheduled).toEqual([]);
    const next = tick(before.state, 1, P);
    const day2 = [...next.state.payments.items.filter((p) => p.day === 2), ...next.state.payments.scheduled];
    expect(day2.length).toBeGreaterThanOrEqual(5);
    expect(day2.every((p) => p.day === 2)).toBe(true);
    expect(day2[0].id).toBe(`pay-${n + 1}`);
    // Undecided payments wait in the queue into the next day.
    expect(authorisationQueue(next.state).filter((p) => p.day === 1)).toHaveLength(n);
    const types = next.events.map((e) => e.type);
    expect(types.indexOf('dayEnded')).toBeLessThan(types.indexOf('dayStarted'));
  });

  it('gives the same game for the same time however it is cut into ticks', () => {
    const start = createInitialState(6, P);
    let fine = start;
    for (let i = 0; i < (2 * DAY_MS) / 50; i++) fine = tick(fine, 50, P).state;
    const coarse = tick(tick(start, DAY_MS + 37, P).state, DAY_MS - 37, P).state;
    expect(coarse).toEqual(fine);
    expect(tick(start, 2 * DAY_MS, P).state).toEqual(fine);
  });

  it('says what approving and declining stand to earn or cost', () => {
    const state = withOne({ signals: { amount: 10_000 } });
    expect(decisionOutlook(only(state), m1(state), P)).toEqual({
      approveEarns: 60, // 1.50% charge 150p − 0.90% fees 90p
      approveRiskIfFraud: 12_000,
      declineEarns: 0,
      declineSatisfactionCostIfGenuine: 5,
    });
    // Each fee is rounded half-up on its own: 0.75p → 1p, 0.45p → 0p.
    expect(decisionOutlook(only(withOne({ signals: { amount: 50 } })), m1(state), P).approveEarns).toBe(1);
    const electronics = withOne({ merchantId: 'm2', signals: { amount: 10_000 } });
    expect(decisionOutlook(only(electronics), electronics.merchants[1], P).approveEarns).toBe(150);
  });
});

describe('deciding a payment (R23)', () => {
  it('approving captures it at once into the merchant’s unsettled funds, with one balanced posting', () => {
    const state = { ...withOne(), clock: { day: 1, msIntoDay: 30_000 } };
    const result = applyCommand(state, cmd('c1', 'approvePayment', 'pay-t'), P);
    const posting = result.state.ledger.postings.at(-1)!;
    expect(posting).toEqual({
      id: 'p2',
      seq: 2,
      currency: 'GBP',
      day: 1,
      minute: 660,
      memo: `Capture pay-t for ${m1(state).name}`,
      lines: [
        { account: 'networkSettlement', amount: 1234 },
        { account: 'merchant:m1:unsettled', amount: -1234 },
      ],
    });
    expect(result.events).toEqual([
      { type: 'commandApplied', id: 'c1', commandType: 'approvePayment' },
      { type: 'paymentCaptured', paymentId: 'pay-t', merchantId: 'm1', amount: 1234, postingId: 'p2' },
    ]);
    expect(only(result.state)).toMatchObject({
      status: 'captured',
      capturePostingId: 'p2',
      decision: { action: 'approve', by: 'player', reason: 'decided', day: 1, minute: 660 },
    });
    expect(trialBalance(result.state.ledger)).toBe(0n);
    expect(balance(result.state.ledger, merchantAccount('m1', 'unsettled'))).toBe(-1234);
    expect(balance(result.state.ledger, 'cash')).toBe(balance(state.ledger, 'cash'));
    expect(authorisationQueue(result.state)).toEqual([]);
    expect(m1(result.state).satisfaction).toBe(80);
  });

  it('declining a genuine payment earns nothing and is a false decline that lowers satisfaction', () => {
    const state = withOne({ truth: { fraudulent: false } });
    const result = applyCommand(state, cmd('c1', 'declinePayment', 'pay-t'), P);
    expect(result.state.ledger).toBe(state.ledger);
    expect(only(result.state)).toMatchObject({ status: 'declined', capturePostingId: null, decision: { action: 'decline', by: 'player', reason: 'decided', day: 1, minute: 540 } });
    expect(m1(result.state).satisfaction).toBe(75);
    expect(result.events).toEqual([
      { type: 'commandApplied', id: 'c1', commandType: 'declinePayment' },
      { type: 'paymentDeclined', paymentId: 'pay-t', merchantId: 'm1', reason: 'decided' },
      { type: 'merchantSatisfactionChanged', merchantId: 'm1', from: 80, to: 75, cause: 'falseDecline', paymentId: 'pay-t' },
    ]);
    expect(result.state.merchants[1]).toBe(state.merchants[1]);
  });

  it('declining a fraudulent payment earns nothing and costs no satisfaction', () => {
    const state = withOne({ truth: { fraudulent: true } });
    const result = applyCommand(state, cmd('c1', 'declinePayment', 'pay-t'), P);
    expect(m1(result.state).satisfaction).toBe(80);
    expect(result.state.merchants).toBe(state.merchants);
    expect(result.events.map((e) => e.type)).toEqual(['commandApplied', 'paymentDeclined']);
  });

  it('stops satisfaction at 0, with no change reported once it is there', () => {
    const low = applyCommand(withOne({}, { satisfaction: 3 }), cmd('c1', 'declinePayment', 'pay-t'), P);
    expect(m1(low.state).satisfaction).toBe(0);
    expect(low.events.at(-1)).toEqual({ type: 'merchantSatisfactionChanged', merchantId: 'm1', from: 3, to: 0, cause: 'falseDecline', paymentId: 'pay-t' });
    const zero = applyCommand(withOne({}, { satisfaction: 0 }), cmd('c1', 'declinePayment', 'pay-t'), P);
    expect(zero.events.map((e) => e.type)).toEqual(['commandApplied', 'paymentDeclined']);
  });

  it('a held payment stays in the queue and can still be approved or declined that day', () => {
    const held = applyCommand(withOne(), cmd('h', 'holdPayment', 'pay-t'), P);
    expect(held.events).toEqual([
      { type: 'commandApplied', id: 'h', commandType: 'holdPayment' },
      { type: 'paymentHeld', paymentId: 'pay-t', merchantId: 'm1' },
    ]);
    expect(only(held.state)).toMatchObject({ status: 'held', decision: null });
    expect(authorisationQueue(held.state).map((p) => p.id)).toEqual(['pay-t']);
    expect(only(applyCommand(held.state, cmd('a', 'approvePayment', 'pay-t'), P).state).status).toBe('captured');
    expect(only(applyCommand(held.state, cmd('d', 'declinePayment', 'pay-t'), P).state).status).toBe('declined');
    expect(applyCommand(held.state, cmd('h2', 'holdPayment', 'pay-t'), P).events).toEqual([{ type: 'commandRejected', id: 'h2', reason: 'payment pay-t is already held' }]);
  });

  it('at the end of the business day a held payment is declined as abandoned; a genuine one is a false decline', () => {
    const held = applyCommand(withOne({ truth: { fraudulent: false } }), cmd('h', 'holdPayment', 'pay-t'), P).state;
    const almost = tick(held, DAY_MS - 1, P);
    expect(only(almost.state).status).toBe('held');
    const ended = tick(almost.state, 1, P);
    expect(only(ended.state)).toMatchObject({ status: 'declined', decision: { action: 'decline', by: 'player', reason: 'abandoned', day: 1, minute: 1020 } });
    expect(m1(ended.state).satisfaction).toBe(75);
    const types = ended.events.map((e) => e.type);
    expect(types.slice(0, 4)).toEqual(['dayEnded', 'paymentDeclined', 'merchantSatisfactionChanged', 'dayStarted']);
    expect(ended.events[1]).toEqual({ type: 'paymentDeclined', paymentId: 'pay-t', merchantId: 'm1', reason: 'abandoned' });
    expect(authorisationQueue(ended.state).some((p) => p.id === 'pay-t')).toBe(false);
  });

  it('abandoning a held fraudulent payment costs no satisfaction, and an unheld payment is not abandoned', () => {
    const fraud = applyCommand(withOne({ truth: { fraudulent: true } }), cmd('h', 'holdPayment', 'pay-t'), P).state;
    const ended = tick(fraud, DAY_MS, P).state;
    expect(only(ended).status).toBe('declined');
    expect(m1(ended).satisfaction).toBe(80);
    const pending = tick(withOne(), DAY_MS, P).state;
    expect(only(pending)).toMatchObject({ status: 'pending', decision: null });
    // Held on day 2, it is abandoned at day 2's cutoff, not day 1's.
    const heldLater = applyCommand(pending, cmd('h', 'holdPayment', 'pay-t'), P).state;
    const day2End = tick(heldLater, DAY_MS, P).state;
    expect(only(day2End).decision).toMatchObject({ reason: 'abandoned', day: 2 });
  });

  it('refuses a decision on a payment that is not in the queue, without recording the command id', () => {
    const state = withOne();
    const approved = applyCommand(state, cmd('a', 'approvePayment', 'pay-t'), P).state;
    for (const type of ['approvePayment', 'declinePayment', 'holdPayment'] as const) {
      const again = applyCommand(approved, cmd('x', type, 'pay-t'), P);
      expect(again.state).toBe(approved);
      expect(again.events).toEqual([{ type: 'commandRejected', id: 'x', reason: 'payment pay-t is already decided' }]);
      expect(applyCommand(state, cmd('x', type, 'pay-nope'), P).events).toEqual([{ type: 'commandRejected', id: 'x', reason: 'no payment pay-nope in the queue' }]);
      expect(applyCommand(state, cmd('x', type, 7), P).events).toEqual([{ type: 'commandRejected', id: 'x', reason: 'payment id must be text' }]);
      expect(applyCommand(state, { id: 'x', type, payload: null } as unknown as Command, P).events).toEqual([{ type: 'commandRejected', id: 'x', reason: 'payment id must be text' }]);
    }
    // A payment not yet arrived cannot be decided either.
    const fresh = createInitialState(1, P);
    const later = fresh.payments.scheduled.at(-1)!;
    expect(applyCommand(fresh, cmd('x', 'approvePayment', later.id), P).events).toEqual([{ type: 'commandRejected', id: 'x', reason: `no payment ${later.id} in the queue` }]);
  });

  it('applies a repeated decision once (R21)', () => {
    const state = withOne();
    const once = applyCommand(state, cmd('c1', 'declinePayment', 'pay-t'), P);
    const twice = applyCommand(once.state, cmd('c1', 'declinePayment', 'pay-t'), P);
    expect(twice.state).toBe(once.state);
    expect(m1(twice.state).satisfaction).toBe(75);
    const approved = applyCommand(state, cmd('c2', 'approvePayment', 'pay-t'), P).state;
    expect(applyCommand(approved, cmd('c2', 'approvePayment', 'pay-t'), P).state.ledger.postings).toHaveLength(2);
  });
});

// Random play: ticks, and decisions on whatever is in the queue, with some ids repeated.
function play(seed: number, count: number): Input[] {
  let rng: RngState = createRng(seed);
  const pick = (n: number) => {
    const d = nextBelow(rng, n);
    rng = d.rng;
    return d.value;
  };
  const types = ['approvePayment', 'declinePayment', 'holdPayment'] as const;
  let state = createInitialState(seed, P);
  const inputs: Input[] = [];
  const used: Command[] = [];
  for (let i = 0; i < count; i++) {
    const queue = authorisationQueue(state);
    let input: Input;
    if (pick(3) === 0 || queue.length === 0) input = { kind: 'tick', ms: pick(40) * 250 + (pick(15) === 0 ? DAY_MS : 0) };
    else if (pick(6) === 0 && used.length > 0) input = { kind: 'command', command: used[pick(used.length)] };
    else {
      const command = cmd(`c-${i}`, types[pick(3)], queue[pick(queue.length)].id);
      used.push(command);
      input = { kind: 'command', command };
    }
    inputs.push(input);
    state = step(state, input, P).state;
  }
  return inputs;
}

describe('payments under random play', () => {
  for (const seed of [21, 22, 23]) {
    it(`keeps the ledger balanced and every capture accounted for (seed ${seed})`, () => {
      let state = createInitialState(seed, P);
      for (const input of play(seed, 400)) {
        const before = state;
        state = step(state, input, P).state;
        expect(trialBalance(state.ledger)).toBe(0n);
        // A crossed cutoff leaves nothing held.
        if (state.clock.day > before.clock.day) expect(state.payments.items.some((p) => p.status === 'held')).toBe(false);
      }
      expect(state.clock.day).toBeGreaterThan(2);
      const captured = state.payments.items.filter((p) => p.status === 'captured');
      expect(captured.length).toBeGreaterThan(5);
      // Refunds are netted by the network at the next settlement; none runs here (R26).
      const refunded = (id?: string) => state.refunds.items.filter((r) => id === undefined || r.merchantId === id).reduce((s, r) => s + r.amount, 0);
      expect(balance(state.ledger, 'networkSettlement')).toBe(captured.reduce((s, p) => s + p.signals.amount, 0) - refunded());
      for (const m of state.merchants) {
        const own = captured.filter((p) => p.merchantId === m.id).reduce((s, p) => s + p.signals.amount, 0);
        // Lost chargebacks are recovered from the merchant's unsettled funds first (R31).
        const recovered = state.disputes.items.filter((c) => c.merchantId === m.id).reduce((s, c) => s + (c.recovery?.fromUnsettled ?? 0), 0);
        expect(balance(state.ledger, merchantAccount(m.id, 'unsettled'))).toBe(-own + refunded(m.id) + recovered);
      }
      for (const p of state.payments.items) {
        expect(p.status === 'captured').toBe(p.capturePostingId !== null);
        expect(p.status === 'captured' || p.status === 'declined').toBe(p.decision !== null);
      }
      // Satisfaction fell by exactly the penalty for each genuine payment declined, down to 0 at most.
      for (const m of state.merchants) {
        const falseDeclines = state.payments.items.filter((p) => p.merchantId === m.id && p.status === 'declined' && !p.truth.fraudulent).length;
        expect(m.satisfaction).toBe(Math.max(0, 80 - 5 * falseDeclines));
      }
    });

    it(`replays identically, through JSON, and a doubled command applies once (seed ${seed})`, () => {
      const inputs = play(seed, 300);
      const a = replay(seed, inputs, P);
      expect(replay(seed, inputs, P)).toEqual(a);
      let state = createInitialState(seed, P);
      for (const [i, input] of inputs.entries()) {
        if (i === 150) state = JSON.parse(JSON.stringify(state)) as GameState;
        state = step(state, input, P).state;
      }
      expect(state).toEqual(a);
      const doubled = inputs.flatMap((input): Input[] => (input.kind === 'command' ? [input, input] : [input]));
      expect(replay(seed, doubled, P)).toEqual(a);
    });
  }
});
