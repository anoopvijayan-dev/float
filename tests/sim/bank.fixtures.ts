// Records for the sponsor bank tests: chargebacks and settlement batches put in place directly, a
// review record, and cash moved to an exact amount through the ledger.
import type { BankReview } from '../../src/sim/bank.ts';
import type { Chargeback } from '../../src/sim/disputes.ts';
import { balance, post } from '../../src/sim/ledger.ts';
import type { SettlementBatch } from '../../src/sim/settlement.ts';
import type { StaffMember } from '../../src/sim/staff/hiring.ts';
import type { GameState } from '../../src/sim/state.ts';

/** A chargeback record that arrived on `day` and is settled, so no daily step acts on it. */
function chargebackOn(state: GameState, day: number, n: number): Chargeback {
  return { id: `cb-f${n}`, arrivedDay: day, merchantId: state.merchants[0].id, status: 'won', response: null, outcome: null, recovery: null } as unknown as Chargeback;
}

/** A settlement batch run on `day` that settled `payments` payments worth `gross`, already paid out. */
function batchOn(state: GameState, day: number, payments: number, gross: number, n: number): SettlementBatch {
  return {
    id: `batch-f${n}`,
    day,
    minute: 600,
    by: 'player',
    paymentIds: Array.from({ length: payments }, (_, i) => `pay-f${n}-${i}`),
    merchants: [{ merchantId: state.merchants[0].id, gross } as unknown as SettlementBatch['merchants'][number]],
    payoutDay: day + 1,
    paidDay: day + 1,
  };
}

export interface Records {
  readonly day?: number;
  readonly chargebackDays?: readonly number[];
  readonly batches?: readonly { readonly day: number; readonly payments: number; readonly gross?: number }[];
  readonly reviews?: readonly BankReview[];
  readonly cash?: number;
}

/** `state` with these records in place, on `day` at the open, and cash set to `cash` by a posting. */
export function withRecords(state: GameState, r: Records): GameState {
  let next: GameState = {
    ...state,
    clock: r.day === undefined ? state.clock : { day: r.day, msIntoDay: 0 },
    disputes: { ...state.disputes, items: [...state.disputes.items, ...(r.chargebackDays ?? []).map((d, i) => chargebackOn(state, d, state.disputes.items.length + i))] },
    settlement: { ...state.settlement, batches: [...state.settlement.batches, ...(r.batches ?? []).map((b, i) => batchOn(state, b.day, b.payments, b.gross ?? 0, state.settlement.batches.length + i))] },
    bank: { ...state.bank, reviews: [...state.bank.reviews, ...(r.reviews ?? [])] },
  };
  if (r.cash !== undefined) next = setCash(next, r.cash);
  return next;
}

/** Moves cash to exactly `pence` through the ledger, against founder capital. */
export function setCash(state: GameState, pence: number): GameState {
  const change = pence - balance(state.ledger, 'cash');
  if (change === 0) return state;
  const { ledger } = post(state.ledger, {
    day: state.clock.day,
    minute: 540,
    memo: 'Test: founder moves cash',
    lines: [
      { account: 'cash', amount: change },
      { account: 'founderCapital', amount: -change },
    ],
  });
  return { ...state, ledger };
}

export const review = (over: Partial<BankReview>): BankReview => ({
  period: 1,
  fromDay: 1,
  toDay: 3,
  chargebacks: 0,
  settled: 0,
  ratioBps: null,
  applies: false,
  band: 'standard',
  day: 3,
  minute: 1020,
  outcome: 'pass',
  excessiveInARow: 0,
  thresholds: { earlyWarningBps: 65, excessiveBps: 90, minChargebacks: 5, terminateAfterExcessive: 2 },
  fine: 0,
  finePostingId: null,
  deferredFrom: null,
  ...over,
});


/** A member of staff, hired on `hiredDay`, for tests that need the first hire made: before it the run cannot end (R41). */
export const member = (over: Partial<StaffMember> = {}): StaffMember => ({
  id: 'staff-f1',
  role: 'paymentsAnalyst',
  name: 'Ada Ashcombe',
  skill: 3,
  salaryPence: 60_000,
  capacity: 40,
  hiredDay: 1,
  hiredMinute: 540,
  ...over,
});

/**
 * `state` with its first hire made, unpaid so no payroll posts, so the run can end as it could before
 * hiring existed. The hire is an underwriter whose queue the player has taken back, so no staff work
 * changes the game under test (no merchant they would take on starts sending payments).
 */
export function hired(state: GameState, over: Partial<StaffMember> = {}): GameState {
  const hire = member({ salaryPence: 0, role: 'underwriter', ...over });
  return {
    ...state,
    staff: { ...state.staff, members: [...state.staff.members, hire] },
    incidents: { ...state.incidents, benched: [...state.incidents.benched, hire.id as `staff-${number}`] },
  };
}
