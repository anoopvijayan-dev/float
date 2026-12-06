// The layout unit (R84) and the warning mark's figures (R87). The viewport alone picks the layout,
// at exactly the limits R84 sets; the warning states are tested on both sides of each limit.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { collateralRequirement, currentRatio } from '../../src/sim/bank.ts';
import type { Chargeback } from '../../src/sim/disputes.ts';
import { post } from '../../src/sim/ledger.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { COMPACT_BELOW_HEIGHT, COMPACT_BELOW_WIDTH, layoutFor, statusWarnings, warningLabel } from '../../src/ui/layout.ts';
import { withRecords } from '../sim/bank.fixtures.ts';

describe('layoutFor (R84)', () => {
  it('is compact under 800 CSS px wide or under 500 tall, and full otherwise', () => {
    expect([COMPACT_BELOW_WIDTH, COMPACT_BELOW_HEIGHT]).toEqual([800, 500]);
    expect(layoutFor(799, 900)).toBe('compact');
    expect(layoutFor(800, 900)).toBe('full');
    expect(layoutFor(1280, 499)).toBe('compact');
    expect(layoutFor(1280, 500)).toBe('full');
    expect(layoutFor(800, 500)).toBe('full');
    expect(layoutFor(799.5, 500)).toBe('compact');
    expect(layoutFor(800, 499.5)).toBe('compact');
    // Phones in both orientations, and a narrow desktop window.
    expect(layoutFor(360, 640)).toBe('compact');
    expect(layoutFor(844, 390)).toBe('compact');
    expect(layoutFor(1280, 720)).toBe('full');
  });
});

describe('warningLabel (R87)', () => {
  it('names one figure, counts several, and is empty for none', () => {
    expect(warningLabel([])).toBe('');
    expect(warningLabel(['Collateral'])).toBe('Collateral');
    expect(warningLabel(['Next deadline'])).toBe('Next deadline');
    expect(warningLabel(['Next deadline', 'Collateral'])).toBe('2 figures');
    expect(warningLabel(['Next deadline', 'Collateral', 'Chargeback ratio'])).toBe('3 figures');
  });
});

const start = createInitialState(7, PARAMS);

/** `state` with `pence` of collateral held, moved from cash. */
function holdCollateral(state: GameState, pence: number): GameState {
  const { ledger } = post(state.ledger, {
    day: state.clock.day,
    minute: 540,
    memo: 'Test: collateral',
    lines: [
      { account: 'collateral', amount: pence },
      { account: 'cash', amount: -pence },
    ],
  });
  return { ...state, ledger };
}

/** `state` with its collateral requirement met exactly, so only the other figures can warn. */
const covered = (state: GameState) => holdCollateral(state, collateralRequirement(state, PARAMS).required);

/** An open chargeback whose evidence deadline is the cutoff of `deadlineDay`. */
function openChargeback(state: GameState, deadlineDay: number): GameState {
  const cb = { id: 'cb-open', arrivedDay: 1, deadlineDay, merchantId: state.merchants[0].id, status: 'open', response: null, outcome: null, recovery: null } as unknown as Chargeback;
  return { ...state, disputes: { ...state.disputes, items: [...state.disputes.items, cb] } };
}

describe('statusWarnings (R87)', () => {
  it('warns of collateral while held is below required, and not once held meets it', () => {
    const required = collateralRequirement(start, PARAMS).required;
    expect(required).toBe(50_000);
    expect(statusWarnings(start, PARAMS)).toEqual(['Collateral']);
    expect(statusWarnings(holdCollateral(start, required - 1), PARAMS)).toEqual(['Collateral']);
    expect(statusWarnings(holdCollateral(start, required), PARAMS)).toEqual([]);
    expect(statusWarnings(holdCollateral(start, required + 1), PARAMS)).toEqual([]);
  });

  it('warns of an evidence deadline that falls before the end of today, not one on a later day', () => {
    const day2 = covered(withRecords(start, { day: 2 }));
    expect(statusWarnings(day2, PARAMS)).toEqual([]);
    expect(statusWarnings(openChargeback(day2, 2), PARAMS)).toEqual(['Next deadline']);
    expect(statusWarnings(openChargeback(day2, 1), PARAMS)).toEqual(['Next deadline']);
    expect(statusWarnings(openChargeback(day2, 3), PARAMS)).toEqual([]);
  });

  it('ignores a deadline today on a chargeback already answered', () => {
    const day2 = covered(withRecords(start, { day: 2 }));
    const answered = openChargeback(day2, 2);
    const items = answered.disputes.items.map((c) => ({ ...c, status: 'won' as const }));
    expect(statusWarnings({ ...answered, disputes: { ...answered.disputes, items } }, PARAMS)).toEqual([]);
  });

  it('warns of the ratio at the early-warning threshold once the thresholds apply, not just below it', () => {
    const fiveChargebacks = [1, 1, 1, 1, 1];
    // 5 over 769 is 0.6502%, at the threshold; 5 over 770 is 0.6494%, below it although it shows
    // as 0.65% once rounded. The mark follows the band the sponsor bank and the full status use.
    const at = covered(withRecords(start, { day: 2, chargebackDays: fiveChargebacks, batches: [{ day: 1, payments: 769 }] }));
    expect(currentRatio(at, PARAMS)).toMatchObject({ applies: true, ratioBps: 65, band: 'earlyWarning' });
    expect(PARAMS.bank.earlyWarningBps).toBe(65);
    expect(statusWarnings(at, PARAMS)).toEqual(['Chargeback ratio']);
    const below = covered(withRecords(start, { day: 2, chargebackDays: fiveChargebacks, batches: [{ day: 1, payments: 770 }] }));
    expect(currentRatio(below, PARAMS)).toMatchObject({ applies: true, ratioBps: 65, band: 'standard' });
    expect(statusWarnings(below, PARAMS)).toEqual([]);
    // Enough chargebacks with nothing settled is excessive to the bank, so it warns as well.
    const none = covered(withRecords(start, { day: 2, chargebackDays: fiveChargebacks }));
    expect(currentRatio(none, PARAMS)).toMatchObject({ applies: true, ratioBps: null, band: 'excessive' });
    expect(statusWarnings(none, PARAMS)).toEqual(['Chargeback ratio']);
  });

  it('does not warn of a high ratio while too few chargebacks have arrived for the thresholds to apply', () => {
    const four = covered(withRecords(start, { day: 2, chargebackDays: [1, 1, 1, 1], batches: [{ day: 1, payments: 10 }] }));
    expect(currentRatio(four, PARAMS)).toMatchObject({ applies: false, ratioBps: 4000 });
    expect(statusWarnings(four, PARAMS)).toEqual([]);
  });

  it('lists every figure in warning, in the order of the full status', () => {
    const all = openChargeback(withRecords(start, { day: 2, chargebackDays: [1, 1, 1, 1, 1], batches: [{ day: 1, payments: 100 }] }), 2);
    expect(statusWarnings(all, PARAMS)).toEqual(['Next deadline', 'Collateral', 'Chargeback ratio']);
    expect(warningLabel(statusWarnings(all, PARAMS))).toBe('3 figures');
  });
});
