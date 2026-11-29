// The sponsor bank (R37, R38, R39, R40, P11): monitoring periods, the chargeback ratio and its
// bands, collateral sizing and top-ups from cash, period reviews and their outcomes, and the end of
// the run when cash cannot cover a debit or the bank terminates. Records are put in place directly
// where a test needs exact counts; the seeded bot in bank.properties.test.ts plays real games.
import { describe, expect, it } from 'vitest';
import { PARAMS, type BankParams, type Params } from '../../src/params/params.ts';
import {
  MAX_CHAIN_LINKS,
  checkCash,
  collateralReasons,
  collateralRequirement,
  currentRatio,
  periodOfDay,
  periodRatio,
  ratioBand,
  reviewOutcome,
  reviewPeriod,
  type CollateralRequirement,
} from '../../src/sim/bank.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { balance, merchantAccount, post } from '../../src/sim/ledger.ts';
import { settlementPreview, type SettledMerchant } from '../../src/sim/settlement.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
// The run can end only after the first hire (R41); these tests are about how it ends.
import { hired, review, setCash, withRecords, type Records } from './bank.fixtures.ts';

const P = PARAMS;
const DAY_MS = P.clock.realMsPerBusinessDay;
const start = hired(createInitialState(1, P));

function withBank(over: Partial<BankParams>): Params {
  return { ...P, bank: { ...P.bank, ...over } };
}

let ids = 0;
const settle = (state: GameState, params: Params = P) => applyCommand(state, { id: `s${ids++}`, type: 'runSettlement', payload: {} } as Command, params);

describe('monitoring periods (R38)', () => {
  it('splits business days into periods of the parameter length from day 1', () => {
    expect(P.bank.monitoringPeriodDays).toBe(3);
    expect(periodOfDay(1, P.bank)).toEqual({ period: 1, fromDay: 1, toDay: 3 });
    expect(periodOfDay(3, P.bank)).toEqual({ period: 1, fromDay: 1, toDay: 3 });
    expect(periodOfDay(4, P.bank)).toEqual({ period: 2, fromDay: 4, toDay: 6 });
    expect(periodOfDay(6, P.bank)).toEqual({ period: 2, fromDay: 4, toDay: 6 });
    expect(periodOfDay(7, P.bank)).toEqual({ period: 3, fromDay: 7, toDay: 9 });
    expect(periodOfDay(5, withBank({ monitoringPeriodDays: 4 }).bank)).toEqual({ period: 2, fromDay: 5, toDay: 8 });
    expect(() => periodOfDay(0, P.bank)).toThrow(RangeError);
    expect(() => periodOfDay(1.5, P.bank)).toThrow(RangeError);
  });
});

describe('the chargeback ratio band (R38)', () => {
  it('uses the default thresholds: 0.65%, 0.90%, applied from 5 chargebacks', () => {
    expect(P.bank).toMatchObject({ earlyWarningBps: 65, excessiveBps: 90, minChargebacks: 5 });
  });

  it('does not apply the thresholds below the minimum count, however high the ratio', () => {
    expect(ratioBand(4, 1, P.bank)).toBe('standard');
    expect(ratioBand(4, 0, P.bank)).toBe('standard');
    expect(ratioBand(5, 1, P.bank)).toBe('excessive');
    expect(ratioBand(5, 0, P.bank)).toBe('excessive');
  });

  it('puts a ratio at or above each threshold in its band, compared exactly', () => {
    // 5 / 555 = 0.9009%; 5 / 556 = 0.8993%; 5 / 769 = 0.6502%; 5 / 770 = 0.6494%.
    expect(ratioBand(5, 555, P.bank)).toBe('excessive');
    expect(ratioBand(5, 556, P.bank)).toBe('earlyWarning');
    expect(ratioBand(5, 769, P.bank)).toBe('earlyWarning');
    expect(ratioBand(5, 770, P.bank)).toBe('standard');
    const even = withBank({ earlyWarningBps: 50, excessiveBps: 100 }).bank;
    expect(ratioBand(10, 1_000, even)).toBe('excessive');
    expect(ratioBand(10, 1_001, even)).toBe('earlyWarning');
    expect(ratioBand(10, 2_000, even)).toBe('earlyWarning');
    expect(ratioBand(10, 2_001, even)).toBe('standard');
  });
});

describe('the ratio of a period, from the records (R38, P11)', () => {
  it('counts chargebacks that arrived and payments settled inside the period only', () => {
    const s = withRecords(start, {
      day: 5,
      chargebackDays: [3, 4, 4, 6, 7],
      batches: [
        { day: 3, payments: 10 },
        { day: 4, payments: 2 },
        { day: 6, payments: 4 },
        { day: 7, payments: 50 },
      ],
    });
    expect(currentRatio(s, P)).toEqual({ period: 2, fromDay: 4, toDay: 6, chargebacks: 3, settled: 6, ratioBps: 5_000, applies: false, band: 'standard' });
    expect(periodRatio(s, periodOfDay(1, P.bank), P)).toMatchObject({ chargebacks: 1, settled: 10, ratioBps: 1_000 });
    expect(periodRatio(s, periodOfDay(8, P.bank), P)).toMatchObject({ chargebacks: 1, settled: 50, ratioBps: 200 });
  });

  it('rounds the ratio shown half-up to a basis point, and shows none while nothing has settled', () => {
    const one = withRecords(start, { chargebackDays: [1], batches: [{ day: 1, payments: 3 }] });
    expect(currentRatio(one, P).ratioBps).toBe(3_333);
    const two = withRecords(start, { chargebackDays: [1, 2], batches: [{ day: 1, payments: 3 }] });
    expect(currentRatio(two, P).ratioBps).toBe(6_667);
    const none = withRecords(start, { chargebackDays: [1, 1, 2, 2, 3] });
    expect(currentRatio(none, P)).toMatchObject({ chargebacks: 5, settled: 0, ratioBps: null, applies: true, band: 'excessive' });
  });

  it('applies the thresholds from exactly the minimum count', () => {
    const four = withRecords(start, { chargebackDays: [1, 1, 1, 1], batches: [{ day: 1, payments: 10 }] });
    expect(currentRatio(four, P)).toMatchObject({ applies: false, band: 'standard' });
    const five = withRecords(four, { chargebackDays: [2] });
    expect(currentRatio(five, P)).toMatchObject({ chargebacks: 5, applies: true, band: 'excessive' });
  });
});

describe('collateral sizing (R37)', () => {
  const volume = (gross: number, extra: Records = {}) => withRecords(start, { day: 5, batches: [{ day: 2, payments: 1, gross: 9_000_000 }, { day: 3, payments: 1, gross: 200_000 }, { day: 5, payments: 1, gross }], ...extra });

  it('sizes on the volume settled over the last 3 business days at the standard rate, and at least the minimum', () => {
    expect(P.bank).toMatchObject({ collateralVolumeDays: 3, collateralBps: { standard: 1_000, earlyWarning: 2_000, excessive: 3_000 }, collateralMinPence: 50_000 });
    expect(collateralRequirement(volume(400_000), P)).toEqual({
      fromDay: 3,
      toDay: 5,
      volume: 600_000,
      ratioBand: 'standard',
      reviewBand: 'standard',
      band: 'standard',
      bps: 1_000,
      byVolume: 60_000,
      minimum: 50_000,
      required: 60_000,
    });
    // 10% of £5,000.04 is £500.004, below the minimum; of £5,000.05 it is £500.005, rounded half-up to £500.01.
    expect(collateralRequirement(volume(300_004), P)).toMatchObject({ byVolume: 50_000, required: 50_000 });
    expect(collateralRequirement(volume(300_005), P)).toMatchObject({ byVolume: 50_001, required: 50_001 });
    expect(collateralRequirement(volume(100), P)).toMatchObject({ volume: 200_100, byVolume: 20_010, required: 50_000 });
    expect(collateralRequirement(start, P)).toMatchObject({ fromDay: 1, toDay: 1, volume: 0, required: 50_000 });
  });

  it('sizes by the higher of this period’s band and the last review’s', () => {
    const warned = [review({ band: 'earlyWarning', outcome: 'warning' })];
    expect(collateralRequirement(volume(400_000, { reviews: warned }), P)).toMatchObject({ ratioBand: 'standard', reviewBand: 'earlyWarning', band: 'earlyWarning', bps: 2_000, required: 120_000 });
    const hot = { chargebackDays: [4, 4, 4, 5, 5] };
    expect(collateralRequirement(volume(400_000, hot), P)).toMatchObject({ ratioBand: 'excessive', reviewBand: 'standard', band: 'excessive', bps: 3_000, required: 180_000 });
    expect(collateralRequirement(volume(400_000, { ...hot, reviews: warned }), P)).toMatchObject({ band: 'excessive', required: 180_000 });
    const fined = [review({ band: 'excessive', outcome: 'fine' })];
    expect(collateralRequirement(volume(400_000, { reviews: fined }), P)).toMatchObject({ reviewBand: 'excessive', band: 'excessive', required: 180_000 });
    // Only the last review counts: a pass after a warning brings the rate back down.
    expect(collateralRequirement(volume(400_000, { reviews: [...warned, review({ period: 2 })] }), P)).toMatchObject({ band: 'standard', required: 60_000 });
  });

  it('says why the requirement rose since the last settlement', () => {
    const base: CollateralRequirement = collateralRequirement(volume(400_000), P);
    expect(collateralReasons(undefined, base)).toEqual([{ kind: 'first' }]);
    expect(collateralReasons(base, base)).toEqual([]);
    expect(collateralReasons(base, { ...base, volume: 600_001 })).toEqual([{ kind: 'volume', from: 600_000, to: 600_001 }]);
    expect(collateralReasons(base, { ...base, volume: 599_999 })).toEqual([]);
    const byReview = { ...base, reviewBand: 'earlyWarning' as const, band: 'earlyWarning' as const };
    expect(collateralReasons(base, byReview)).toEqual([{ kind: 'band', from: 'standard', to: 'earlyWarning', source: 'review' }]);
    const byRatio = { ...base, ratioBand: 'excessive' as const, band: 'excessive' as const, volume: 700_000 };
    expect(collateralReasons(base, byRatio)).toEqual([
      { kind: 'band', from: 'standard', to: 'excessive', source: 'ratio' },
      { kind: 'volume', from: 600_000, to: 700_000 },
    ]);
    // Both bands equal: the ratio rose with it, so the review is not the cause on its own.
    expect(collateralReasons(base, { ...base, ratioBand: 'earlyWarning', reviewBand: 'earlyWarning', band: 'earlyWarning' })).toEqual([
      { kind: 'band', from: 'standard', to: 'earlyWarning', source: 'ratio' },
    ]);
    expect(collateralReasons(byReview, base)).toEqual([]);
  });
});

describe('collateral top-up from cash at settlement (R37)', () => {
  it('takes the minimum from cash at the first settlement, with its reason', () => {
    const out = settle(start);
    const s = out.state;
    expect(balance(s.ledger, 'collateral')).toBe(50_000);
    expect(balance(s.ledger, 'cash')).toBe(450_000);
    const posting = s.ledger.postings.at(-1)!;
    expect(posting.lines).toEqual([
      { account: 'collateral', amount: 50_000 },
      { account: 'cash', amount: -50_000 },
    ]);
    expect(posting.memo).toBe('Collateral top-up to the sponsor bank at batch-1');
    expect(out.events.filter((e) => e.type === 'collateralToppedUp')).toEqual([
      { type: 'collateralToppedUp', batchId: 'batch-1', required: 50_000, heldBefore: 0, amount: 50_000, postingId: posting.id, reasons: [{ kind: 'first' }] },
    ]);
    expect(s.bank.assessments).toEqual([
      { ...collateralRequirement(s, P), day: 1, minute: 540, batchId: 'batch-1', heldBefore: 0, topUp: 50_000, postingId: posting.id, reasons: [{ kind: 'first' }] },
    ]);
  });

  it('takes the top-up once when the same settlement command arrives twice (R21)', () => {
    const command = { id: 'dup-1', type: 'runSettlement', payload: {} } as Command;
    const once = applyCommand(start, command, P);
    const twice = applyCommand(once.state, command, P);
    expect(twice).toEqual({ state: once.state, events: [{ type: 'commandIgnored', id: 'dup-1', reason: 'already applied' }] });
    expect(balance(twice.state.ledger, 'collateral')).toBe(50_000);
    expect(twice.state.bank.assessments).toHaveLength(1);
  });

  it('takes nothing when the collateral held covers the requirement, and records the assessment', () => {
    const first = settle(start).state;
    const day2 = tick(first, DAY_MS, P).state;
    const out = settle(day2);
    expect(out.events.some((e) => e.type === 'collateralToppedUp')).toBe(false);
    expect(balance(out.state.ledger, 'collateral')).toBe(50_000);
    expect(out.state.bank.assessments.at(-1)).toMatchObject({ day: 2, batchId: 'batch-2', heldBefore: 50_000, topUp: 0, postingId: null, reasons: [], required: 50_000 });
  });

  it('takes exactly the difference when volume pushes the requirement above the collateral held', () => {
    const first = settle(start).state;
    const day2 = withRecords(tick(first, DAY_MS, P).state, { batches: [{ day: 1, payments: 4, gross: 1_000_000 }] });
    const out = settle(day2);
    expect(out.state.bank.assessments.at(-1)).toMatchObject({ volume: 1_000_000, required: 100_000, heldBefore: 50_000, topUp: 50_000, reasons: [{ kind: 'volume', from: 0, to: 1_000_000 }] });
    expect(balance(out.state.ledger, 'collateral')).toBe(100_000);
    expect(balance(out.state.ledger, 'cash')).toBe(balance(day2.ledger, 'cash') - 50_000);
  });

  it('covers a top-up equal to cash, leaving cash at zero', () => {
    const out = settle(setCash(start, 50_000));
    expect(out.state.bank.runEnd).toBeNull();
    expect(balance(out.state.ledger, 'cash')).toBe(0);
    expect(balance(out.state.ledger, 'collateral')).toBe(50_000);
  });

  it('ends the run, taking nothing, when cash is a penny short of the top-up (R40)', () => {
    const before = setCash(start, 49_999);
    const out = settle(before);
    const s = out.state;
    expect(balance(s.ledger, 'cash')).toBe(49_999);
    expect(balance(s.ledger, 'collateral')).toBe(0);
    expect(s.bank.assessments.at(-1)).toMatchObject({ topUp: 50_000, postingId: null, reasons: [{ kind: 'first' }] });
    const debit = { what: 'collateral', memo: 'Collateral top-up to the sponsor bank at batch-1', amount: 50_000, cashBefore: 49_999, postingId: null };
    expect(s.bank.runEnd).toEqual({
      day: 1,
      minute: 540,
      cause: 'cashShortfall',
      debit,
      period: null,
      chain: [
        { kind: 'posting', postingId: before.ledger.postings.at(-1)!.id, day: 1, minute: 540, memo: 'Test: founder moves cash', cashChange: -450_001, cashAfter: 49_999 },
        { kind: 'uncovered', day: 1, minute: 540, debit },
      ],
    });
    expect(out.events.at(-1)).toEqual({ type: 'runEnded', cause: 'cashShortfall', day: 1, minute: 540 });
    // The batch itself ran; the command was applied once.
    expect(s.settlement.batches).toHaveLength(1);
    expect(s.appliedCommandIds).toHaveLength(1);
  });
});

describe('period reviews (R39)', () => {
  const hot = (day: number, n = 5) => Array.from({ length: n }, () => day);
  const at = (day: number, r: Records, params: Params = P) => reviewPeriod(withRecords(start, { day, ...r }), day, params);

  it('reviews only at the cutoff of a period’s last business day', () => {
    for (const day of [1, 2, 4, 5]) {
      const s = withRecords(start, { day });
      expect(reviewPeriod(s, day, P)).toEqual({ state: s, events: [] });
    }
    expect(at(3, {}).state.bank.reviews).toHaveLength(1);
    expect(at(6, {}).state.bank.reviews[0]).toMatchObject({ period: 2, fromDay: 4, toDay: 6 });
  });

  it('passes a period below the minimum count, with its figures', () => {
    const out = at(3, { chargebackDays: hot(2, 4), batches: [{ day: 1, payments: 10 }] });
    const r = out.state.bank.reviews[0];
    expect(r).toEqual(review({ chargebacks: 4, settled: 10, ratioBps: 4_000, applies: false, band: 'standard', outcome: 'pass' }));
    expect(out.events).toEqual([{ type: 'bankReviewed', period: 1, outcome: 'pass', chargebacks: 4, settled: 10, ratioBps: 4_000, band: 'standard', fine: 0, postingId: null }]);
    expect(out.state.ledger).toBe(start.ledger);
  });

  it('passes a period below the early-warning threshold', () => {
    expect(at(3, { chargebackDays: hot(2), batches: [{ day: 1, payments: 770 }] }).state.bank.reviews[0]).toMatchObject({ ratioBps: 65, band: 'standard', outcome: 'pass' });
  });

  it('warns at the early-warning threshold, which raises collateral until a period passes', () => {
    const out = at(3, { chargebackDays: hot(2), batches: [{ day: 1, payments: 600, gross: 400_000 }] });
    expect(out.state.bank.reviews[0]).toMatchObject({ chargebacks: 5, settled: 600, ratioBps: 83, applies: true, band: 'earlyWarning', outcome: 'warning', excessiveInARow: 0, fine: 0 });
    expect(out.state.ledger).toBe(start.ledger);
    const day4 = { ...out.state, clock: { day: 4, msIntoDay: 0 } };
    expect(collateralRequirement(day4, P)).toMatchObject({ ratioBand: 'standard', band: 'earlyWarning', bps: 2_000 });
  });

  it('fines the first excessive period from cash', () => {
    const out = at(3, { chargebackDays: hot(3), batches: [{ day: 1, payments: 100 }] });
    const r = out.state.bank.reviews[0];
    const posting = out.state.ledger.postings.at(-1)!;
    expect(r).toEqual(review({ chargebacks: 5, settled: 100, ratioBps: 500, applies: true, band: 'excessive', outcome: 'fine', excessiveInARow: 1, fine: 100_000, finePostingId: posting.id }));
    expect(posting).toMatchObject({ day: 3, minute: 1020, memo: 'Sponsor bank fine for monitoring period 1: chargeback ratio excessive' });
    expect(posting.lines).toEqual([
      { account: 'fines', amount: 100_000 },
      { account: 'cash', amount: -100_000 },
    ]);
    expect(balance(out.state.ledger, 'cash')).toBe(400_000);
    expect(out.events).toEqual([{ type: 'bankReviewed', period: 1, outcome: 'fine', chargebacks: 5, settled: 100, ratioBps: 500, band: 'excessive', fine: 100_000, postingId: posting.id }]);
    expect(out.state.bank.runEnd).toBeNull();
  });

  it('terminates after 2 excessive periods in a row, ending the run with the reviews that led there', () => {
    const first = at(3, { chargebackDays: hot(3), batches: [{ day: 1, payments: 100 }] }).state;
    const out = reviewPeriod(withRecords(first, { day: 6, chargebackDays: hot(5), batches: [{ day: 4, payments: 100 }] }), 6, P);
    const r = out.state.bank.reviews[1];
    expect(r).toMatchObject({ period: 2, outcome: 'termination', excessiveInARow: 2, fine: 0, finePostingId: null });
    expect(out.state.bank.runEnd).toEqual({
      day: 6,
      minute: 1020,
      cause: 'terminated',
      debit: null,
      period: 2,
      chain: [
        { kind: 'review', period: 1, day: 3, minute: 1020 },
        { kind: 'review', period: 2, day: 6, minute: 1020 },
      ],
    });
    expect(out.events.map((e) => e.type)).toEqual(['bankReviewed', 'runEnded']);
    // No fine is charged on termination.
    expect(balance(out.state.ledger, 'cash')).toBe(balance(first.ledger, 'cash'));
  });

  it('counts excessive periods only in an unbroken row', () => {
    let s = start;
    const play = (day: number, kind: 'excessive' | 'warning' | 'pass') => {
      const r = kind === 'excessive' ? { chargebackDays: hot(day), batches: [{ day, payments: 100 }] } : kind === 'warning' ? { chargebackDays: hot(day), batches: [{ day, payments: 600 }] } : {};
      s = reviewPeriod(withRecords(s, { day, ...r }), day, P).state;
      return s.bank.reviews.at(-1)!;
    };
    expect(play(3, 'excessive')).toMatchObject({ outcome: 'fine', excessiveInARow: 1 });
    expect(play(6, 'pass')).toMatchObject({ outcome: 'pass', excessiveInARow: 0 });
    expect(play(9, 'excessive')).toMatchObject({ outcome: 'fine', excessiveInARow: 1 });
    expect(play(12, 'warning')).toMatchObject({ outcome: 'warning', excessiveInARow: 0 });
    expect(play(15, 'excessive')).toMatchObject({ outcome: 'fine', excessiveInARow: 1 });
    expect(s.bank.runEnd).toBeNull();
    expect(play(18, 'excessive')).toMatchObject({ outcome: 'termination', excessiveInARow: 2 });
    expect(s.bank.runEnd).toMatchObject({ cause: 'terminated', period: 6 });
    // The chain is the run of reviews that were not a pass, back to the last pass.
    expect(s.bank.runEnd!.chain.map((l) => (l.kind === 'review' ? l.period : null))).toEqual([3, 4, 5, 6]);
    expect(balance(s.ledger, 'fines')).toBe(300_000);
  });

  it('takes the number of excessive periods before termination from the parameters', () => {
    const p3 = withBank({ terminateAfterExcessive: 3 });
    let s = start;
    for (const day of [3, 6, 9]) s = reviewPeriod(withRecords(s, { day, chargebackDays: hot(day), batches: [{ day, payments: 1 }] }), day, p3).state;
    expect(s.bank.reviews.map((r) => r.outcome)).toEqual(['fine', 'fine', 'termination']);
    expect(s.bank.reviews.map((r) => r.thresholds.terminateAfterExcessive)).toEqual([3, 3, 3]);
    expect(reviewOutcome('excessive', 2, p3.bank)).toBe('fine');
    expect(reviewOutcome('excessive', 3, p3.bank)).toBe('termination');
    expect(reviewOutcome('excessive', 1, P.bank)).toBe('fine');
    expect(reviewOutcome('excessive', 2, P.bank)).toBe('termination');
    expect(reviewOutcome('earlyWarning', 9, P.bank)).toBe('warning');
    expect(reviewOutcome('standard', 9, P.bank)).toBe('pass');
  });

  it('covers a fine equal to cash, and ends the run when cash is a penny short of it (R40)', () => {
    const exact = at(3, { chargebackDays: hot(3), batches: [{ day: 1, payments: 100 }], cash: 100_000 });
    expect(balance(exact.state.ledger, 'cash')).toBe(0);
    expect(exact.state.bank.runEnd).toBeNull();
    const short = at(3, { chargebackDays: hot(3), batches: [{ day: 1, payments: 100 }], cash: 99_999 });
    expect(balance(short.state.ledger, 'cash')).toBe(99_999);
    expect(balance(short.state.ledger, 'fines')).toBe(0);
    expect(short.state.bank.reviews[0]).toMatchObject({ outcome: 'fine', fine: 100_000, finePostingId: null });
    const debit = { what: 'fine', memo: 'Sponsor bank fine for monitoring period 1: chargeback ratio excessive', amount: 100_000, cashBefore: 99_999, postingId: null };
    expect(short.state.bank.runEnd).toMatchObject({ day: 3, minute: 1020, cause: 'cashShortfall', debit, period: null });
    // The chain runs from the start of the previous business day: the test's cash move, the review, then the fine not covered.
    expect(short.state.bank.runEnd!.chain).toEqual([
      { kind: 'posting', postingId: short.state.ledger.postings.at(-1)!.id, day: 3, minute: 540, memo: 'Test: founder moves cash', cashChange: -400_001, cashAfter: 99_999 },
      { kind: 'review', period: 1, day: 3, minute: 1020 },
      { kind: 'uncovered', day: 3, minute: 1020, debit },
    ]);
    expect(short.events.map((e) => e.type)).toEqual(['bankReviewed', 'runEnded']);
  });

  it('reviews at the cutoff in play, between the day’s end and the next day’s start', () => {
    const out = tick(start, 3 * DAY_MS, P);
    const types = out.events.map((e) => e.type).filter((t) => t === 'dayEnded' || t === 'dayStarted' || t === 'bankReviewed');
    expect(types).toEqual(['dayEnded', 'dayStarted', 'dayEnded', 'dayStarted', 'dayEnded', 'bankReviewed', 'dayStarted']);
    expect(out.state.bank.reviews).toEqual([review({ outcome: 'pass' })]);
  });
});

describe('the end of the run when cash cannot cover a debit that has to happen (R40)', () => {
  // A game on day 1 with one chargeback due at the open of day 2, and no settlement run.
  function withChargebackDue(): { state: GameState; amount: number } {
    for (let seed = 1; seed < 200; seed++) {
      let s = hired(createInitialState(seed, P));
      let n = 0;
      for (let ms = 0; ms < DAY_MS - 1_000; ms += 1_000) {
        s = tick(s, 1_000, P).state;
        for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = applyCommand(s, { id: `a${n++}`, type: 'approvePayment', payload: { paymentId: p.id } }, P).state;
      }
      if (s.disputes.scheduled.length === 0) continue;
      const first = s.disputes.scheduled[0];
      s = { ...s, disputes: { ...s.disputes, scheduled: [{ ...first, arrivalDay: 2 }] }, refunds: { ...s.refunds, scheduled: [] } };
      const amount = s.payments.items.find((p) => p.id === first.paymentId)!.signals.amount + P.payments.chargebackFeePence;
      return { state: s, amount };
    }
    throw new Error('no seed gave a chargeback');
  }

  it('keeps playing when a chargeback takes cash to exactly zero', () => {
    const { state, amount } = withChargebackDue();
    const out = tick(setCash(state, amount), 1_000, P);
    expect(out.state.clock.day).toBe(2);
    expect(balance(out.state.ledger, 'cash')).toBe(0);
    expect(out.state.bank.runEnd).toBeNull();
  });

  it('ends the run as a chargeback takes cash below zero, names the debit, and stops time and commands', () => {
    const { state, amount } = withChargebackDue();
    const before = setCash(state, amount - 1);
    const out = tick(before, 5_000, P);
    const s = out.state;
    expect(balance(s.ledger, 'cash')).toBe(-1);
    const posting = s.ledger.postings.find((p) => p.memo.startsWith('Chargeback cb-1'))!;
    const debit = { what: 'posting', memo: posting.memo, amount, cashBefore: amount - 1, postingId: posting.id };
    expect(s.bank.runEnd).toEqual({
      day: 2,
      minute: 540,
      cause: 'cashShortfall',
      debit,
      period: null,
      chain: [
        { kind: 'posting', postingId: before.ledger.postings.at(-1)!.id, day: 1, minute: 540, memo: 'Test: founder moves cash', cashChange: amount - 1 - 500_000, cashAfter: amount - 1 },
        { kind: 'posting', postingId: posting.id, day: 2, minute: 540, memo: posting.memo, cashChange: -amount, cashAfter: -1 },
      ],
    });
    expect(out.events.at(-1)).toEqual({ type: 'runEnded', cause: 'cashShortfall', day: 2, minute: 540 });
    // The rest of the 5 seconds is not played: the clock stays at the open.
    expect(s.clock).toEqual({ day: 2, msIntoDay: 0 });
    expect(tick(s, 1_000, P)).toEqual({ state: s, events: [] });
    expect(() => tick(s, -1, P)).toThrow(RangeError);
    const refused = applyCommand(s, { id: 'late-1', type: 'runSettlement', payload: {} }, P);
    expect(refused).toEqual({ state: s, events: [{ type: 'commandRejected', id: 'late-1', reason: 'the run has ended' }] });
  });

  it('names the first posting that took cash below zero, and ends only below zero', () => {
    const base = setCash(start, 1_000);
    const debit = (s: GameState, amount: number, memo: string) => ({
      ...s,
      ledger: post(s.ledger, { day: 1, minute: 600, memo, lines: [{ account: 'fines', amount }, { account: 'cash', amount: -amount }] }).ledger,
    });
    const atZero = debit(base, 1_000, 'to zero');
    expect(checkCash(base, atZero)).toEqual({ state: atZero, events: [] });
    const below = debit(debit(debit(base, 400, 'first'), 601, 'second'), 50, 'third');
    const ended = checkCash(base, below);
    expect(ended.state.bank.runEnd?.debit).toEqual({ what: 'posting', memo: 'second', amount: 601, cashBefore: 600, postingId: below.ledger.postings.at(-2)!.id });
    expect(ended.events).toEqual([{ type: 'runEnded', cause: 'cashShortfall', day: 1, minute: 600 }]);
    // Already ended: nothing more happens.
    expect(checkCash(base, ended.state)).toEqual({ state: ended.state, events: [] });
  });

  it('ends the run on a debit cash cannot cover even when a later posting in the same step brings cash back', () => {
    const base = setCash(start, 100);
    const move = (s: GameState, amount: number, memo: string) => ({
      ...s,
      ledger: post(s.ledger, { day: 1, minute: 540, memo, lines: [{ account: 'fines', amount: -amount }, { account: 'cash', amount }] }).ledger,
    });
    const after = move(move(base, -250, 'Payout to Test Shop for batch-1'), 200, 'Chargeback cb-1 won: amount returned');
    expect(balance(after.ledger, 'cash')).toBe(50);
    const ended = checkCash(base, after);
    expect(ended.state.bank.runEnd).toMatchObject({ cause: 'cashShortfall', day: 1, minute: 540 });
    expect(ended.state.bank.runEnd?.debit).toEqual({ what: 'posting', memo: 'Payout to Test Shop for batch-1', amount: 250, cashBefore: 100, postingId: after.ledger.postings.at(-2)!.id });
    // A dip below zero before `before` is not this step's: the step only added a credit.
    expect(checkCash(after, move(after, 10, 'credit')).events).toEqual([]);
  });

  // Day 1 played with only the second merchant's payments approved, a refund of `refund` pence made
  // by the first merchant, and the collateral the first settlement needs already held, so the batch
  // posts a cash debit for the first merchant before a cash credit for the second.
  function nettedBatch(refund: number): { state: GameState; net: number; refundLine: number } {
    let s = hired(createInitialState(1, P));
    const [m1, m2] = s.merchants;
    let n = 0;
    for (let ms = 0; ms < DAY_MS - 60_000; ms += 1_000) {
      s = tick(s, 1_000, P).state;
      for (const p of s.payments.items.filter((x) => x.status === 'pending')) {
        const type = p.merchantId === m2.id ? 'approvePayment' : 'declinePayment';
        s = applyCommand(s, { id: `nb${n++}`, type, payload: { paymentId: p.id } }, P).state;
      }
    }
    s = { ...s, disputes: { ...s.disputes, scheduled: [] }, refunds: { ...s.refunds, scheduled: [] } };
    const at = { day: 1, minute: minuteOfDay(s.clock, P.clock) };
    const made = post(s.ledger, {
      ...at,
      memo: 'Test: refund by the first merchant',
      lines: [
        { account: merchantAccount(m1.id, 'unsettled'), amount: refund },
        { account: 'networkSettlement', amount: -refund },
      ],
    });
    const item = { id: 'rf-t1', paymentId: 'pay-t1', merchantId: m1.id, amount: refund, ...at, postingId: made.posting.id, batchId: null };
    s = { ...s, ledger: made.ledger, refunds: { ...s.refunds, items: [...s.refunds.items, item] } };
    const held = post(s.ledger, { ...at, memo: 'Test: collateral held', lines: [{ account: 'collateral', amount: 50_000 }, { account: 'founderCapital', amount: -50_000 }] });
    s = { ...s, ledger: held.ledger };
    const lines = settlementPreview(s, P);
    expect(lines.map((l) => l.merchantId)).toEqual([m1.id, m2.id]);
    const cashOf = (l: (typeof lines)[number]) => l.gross - l.interchange - l.refunds;
    expect(cashOf(lines[0])).toBe(-refund);
    const net = cashOf(lines[0]) + cashOf(lines[1]);
    expect(collateralRequirement(s, P).required).toBe(50_000);
    return { state: s, net, refundLine: cashOf(lines[0]) };
  }

  it('judges a settlement batch on its net to cash, not merchant line by merchant line', () => {
    const { state, net, refundLine } = nettedBatch(5_000);
    expect(net).toBeGreaterThan(0);
    const before = setCash(state, 1_000);
    const out = settle(before);
    expect(out.state.bank.runEnd).toBeNull();
    expect(out.events.map((e) => e.type)).not.toContain('runEnded');
    expect(balance(out.state.ledger, 'cash')).toBe(1_000 + net);
    // The first merchant's line on its own took cash below zero.
    expect(1_000 + refundLine).toBeLessThan(0);
  });

  it('ends the run when a batch’s net debit is a penny more than cash, and not when it equals cash', () => {
    // A refund large enough that the batch as a whole takes cash.
    const { state, net } = nettedBatch(10_000_000);
    expect(net).toBeLessThan(0);
    const exact = settle(setCash(state, -net));
    expect(exact.state.bank.runEnd).toBeNull();
    expect(balance(exact.state.ledger, 'cash')).toBe(0);
    const short = settle(setCash(state, -net - 1));
    const s = short.state;
    const batch = s.settlement.batches.at(-1)!;
    const last = batch.merchants.at(-1)!.postingId!;
    expect(s.bank.runEnd?.debit).toEqual({ what: 'posting', memo: `Settlement ${batch.id}: 2 merchant lines netted`, amount: -net, cashBefore: -net - 1, postingId: last });
    expect(s.bank.runEnd?.chain.at(-1)).toEqual({ kind: 'posting', postingId: last, day: 1, minute: batch.minute, memo: `Settlement ${batch.id}: 2 merchant lines netted`, cashChange: net, cashAfter: -1 });
    expect(short.events.at(-1)).toEqual({ type: 'runEnded', cause: 'cashShortfall', day: 1, minute: batch.minute });
  });

  it('nets a batch across a posting that does not touch cash, and not across one that does', () => {
    const base = setCash(start, 100);
    const line = (s: GameState, account: 'cash' | 'fines', amount: number, memo: string) => {
      const made = post(s.ledger, { day: 1, minute: 600, memo, lines: [{ account, amount }, { account: account === 'cash' ? 'fines' : 'founderCapital', amount: -amount }] });
      return { state: { ...s, ledger: made.ledger }, id: made.posting.id };
    };
    const batchOf = (s: GameState, postingIds: string[]): GameState => ({
      ...s,
      settlement: {
        ...s.settlement,
        batches: [{ id: 'batch-t', day: 1, minute: 600, by: 'player', paymentIds: [], merchants: postingIds.map((postingId) => ({ postingId }) as unknown as SettledMerchant), payoutDay: 2, paidDay: null }],
      },
    });
    // Cash 100; the first line takes 250, a reserve hold moves no cash, the second line pays 200.
    const a = line(base, 'cash', -250, 'Settlement batch-t: first');
    const hold = line(a.state, 'fines', 30, 'Reserve hold');
    const b = line(hold.state, 'cash', 200, 'Settlement batch-t: second');
    expect(checkCash(base, batchOf(b.state, [a.id, b.id])).events).toEqual([]);
    // A payout from cash between the two lines is a movement of its own, so the first line stands alone.
    const payout = line(a.state, 'cash', -1, 'Payout');
    const c = line(payout.state, 'cash', 200, 'Settlement batch-t: second');
    const ended = checkCash(base, batchOf(c.state, [a.id, c.id]));
    expect(ended.state.bank.runEnd?.debit).toEqual({ what: 'posting', memo: 'Settlement batch-t: first', amount: 250, cashBefore: 100, postingId: a.id });
    // Two batches back to back are two movements: the first batch's debit stands alone.
    const two: GameState = { ...b.state, settlement: { ...b.state.settlement, batches: [{ ...batchOf(b.state, [a.id]).settlement.batches[0] }, { ...batchOf(b.state, [b.id]).settlement.batches[0], id: 'batch-u' }] } };
    expect(checkCash(base, two).state.bank.runEnd?.debit).toMatchObject({ memo: 'Settlement batch-t: first', amount: 250 });
  });

  it('ends the run in play when the open pays out more than cash before a won fight refills it (seed 5, found by a sweep)', () => {
    // Every fight wins and a third of payments are fraud, so fights resolve on the same open as payouts.
    const W: Params = {
      ...P,
      disputes: { ...P.disputes, baseWinBps: Object.fromEntries(Object.keys(P.disputes.baseWinBps).map((k) => [k, 10_000])) as Params['disputes']['baseWinBps'] },
      merchants: { ...P.merchants, types: Object.fromEntries(Object.entries(P.merchants.types).map(([k, t]) => [k, { ...t, fraudBps: { minBps: 3_000, maxBps: 3_000 } }])) as unknown as Params['merchants']['types'] },
    };
    let s = hired(createInitialState(5, W));
    let n = 0;
    for (;;) {
      for (let ms = 0; ms < DAY_MS - 1_000; ms += 1_000) {
        s = tick(s, 1_000, W).state;
        for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = applyCommand(s, { id: `w${n++}`, type: 'approvePayment', payload: { paymentId: p.id } }, W).state;
        for (const c of s.disputes.items.filter((x) => x.status === 'open' && x.available.length > 0)) {
          s = applyCommand(s, { id: `w${n++}`, type: 'fightChargeback', payload: { chargebackId: c.id, evidence: [c.available[0]] } }, W).state;
        }
      }
      s = settle(s, W).state;
      const next = s.clock.day + 1;
      const payouts = s.settlement.batches.filter((b) => b.paidDay === null && b.payoutDay <= next).flatMap((b) => b.merchants).reduce((a, m) => a + Math.max(0, m.payout - m.recovered), 0);
      const wins = s.disputes.items.filter((x) => x.status === 'fighting' && (x.response?.resolveDay ?? Infinity) <= next).length;
      if (payouts > 0 && wins > 0 && s.disputes.scheduled.every((x) => x.arrivalDay > next)) {
        expect(next).toBe(5);
        s = setCash(s, payouts - 1);
        break;
      }
      expect(s.clock.day).toBeLessThan(10);
    }
    const out = tick(s, DAY_MS - s.clock.msIntoDay + 1_000, W);
    expect(out.events.map((e) => e.type)).toContain('chargebackWon');
    // Cash ends above zero, but the payouts could not be covered when they were paid.
    expect(balance(out.state.ledger, 'cash')).toBeGreaterThan(0);
    expect(out.state.bank.runEnd).toMatchObject({ cause: 'cashShortfall', day: 5, minute: 540, debit: { what: 'posting' } });
    expect(out.state.bank.runEnd?.debit?.memo).toMatch(/^Payout to /);
  });

  it('chains the debits and the reviews that were not a pass from the start of the previous business day', () => {
    const debitOn = (st: GameState, day: number, minute: number, amount: number, memo: string): GameState => ({
      ...st,
      ledger: post(st.ledger, { day, minute, memo, lines: [{ account: 'fines', amount }, { account: 'cash', amount: -amount }] }).ledger,
    });
    let s = debitOn(start, 1, 600, 100_000, 'day 1 debit');
    s = debitOn(s, 2, 600, 100_000, 'day 2 debit');
    s = withRecords(s, { reviews: [review({ period: 1, day: 2, outcome: 'pass' }), review({ period: 2, day: 2, outcome: 'warning', band: 'earlyWarning' })] });
    s = debitOn(s, 3, 540, 100_000, 'day 3 debit');
    const before = s;
    const after = debitOn(before, 3, 700, 250_000, 'the last straw');
    const end = checkCash(before, after).state.bank.runEnd!;
    expect(end.chain.map((l) => (l.kind === 'posting' ? l.memo : l.kind === 'review' ? `review ${l.period}` : 'uncovered'))).toEqual(['day 2 debit', 'review 2', 'day 3 debit', 'the last straw']);
    expect(end.chain.at(-1)).toMatchObject({ cashChange: -250_000, cashAfter: -50_000 });
  });

  it('keeps only the latest links of a long chain', () => {
    let s = start;
    for (let i = 0; i < 30; i++) s = { ...s, ledger: post(s.ledger, { day: 1, minute: 600 + i, memo: `debit ${i}`, lines: [{ account: 'fines', amount: 10_000 }, { account: 'cash', amount: -10_000 }] }).ledger };
    const before = s;
    const after = { ...s, ledger: post(s.ledger, { day: 1, minute: 700, memo: 'last', lines: [{ account: 'fines', amount: 300_000 }, { account: 'cash', amount: -300_000 }] }).ledger };
    const chain = checkCash(before, after).state.bank.runEnd!.chain;
    expect(MAX_CHAIN_LINKS).toBe(20);
    expect(chain).toHaveLength(20);
    expect(chain[0]).toMatchObject({ memo: 'debit 11' });
    expect(chain.at(-1)).toMatchObject({ memo: 'last', cashAfter: -100_000 });
  });

  it('plays the same end from the same seed and commands (R20)', () => {
    const { state, amount } = withChargebackDue();
    const a = tick(setCash(state, amount - 1), 5_000, P);
    const b = tick(setCash(state, amount - 1), 5_000, P);
    expect(a).toEqual(b);
    const events: SimEvent[] = [...a.events];
    expect(events.filter((e) => e.type === 'runEnded')).toHaveLength(1);
  });
});
