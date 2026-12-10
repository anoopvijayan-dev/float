// The first-review report in the core (R62): raised by the first sponsor bank review held at or after
// the cutoff of the day the first staff mistake cost money (the first incident), once, and never
// while the run has ended; its figures are the ledger's up to that review's cutoff; the player keeps
// playing in the same run with one command. States are built by hand so every figure has an exact
// expected value; tests/bot/ plays whole games to it.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import type { BankReview, CollateralAssessment, RunEnd } from '../../src/sim/bank.ts';
import { applyCommand, type Command } from '../../src/sim/core.ts';
import type { Chargeback } from '../../src/sim/disputes.ts';
import { post, type PostingLine } from '../../src/sim/ledger.ts';
import type { Payment } from '../../src/sim/payments.ts';
import type { SettlementBatch } from '../../src/sim/settlement.ts';
import type { Incident, IncidentCost } from '../../src/sim/staff/incidents.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { costliestMistake, firstReviewOpen, firstReviewReport, keepPlayingError, lossesByReason, noteFirstReview, STORY_START } from '../../src/sim/story.ts';

const P = PARAMS;
const CUTOFF = P.clock.cutoffMinute;
const OPEN = P.clock.openMinute;

const base = (): GameState => createInitialState(1, P);

function review(period: number, day: number, over: Partial<BankReview> = {}): BankReview {
  return {
    period,
    fromDay: day - 2,
    toDay: day,
    chargebacks: 1,
    settled: 40,
    ratioBps: 250,
    applies: false,
    band: 'standard',
    day,
    minute: CUTOFF,
    outcome: 'pass',
    excessiveInARow: 0,
    thresholds: { earlyWarningBps: 65, excessiveBps: 90, minChargebacks: 5, terminateAfterExcessive: 2 },
    fine: 0,
    finePostingId: null,
    deferredFrom: null,
    ...over,
  };
}

function cost(cause: IncidentCost['cause'], amount: number, day = 2, minute = 600): IncidentCost {
  return { cause, decisionId: null, paymentId: null, chargebackId: null, settlementDay: null, day, minute, amount, fromCash: null, postingIds: [] };
}

function incident(id: string, day: number, costs: IncidentCost[] = [cost('chargedBack', 1_000, day)]): Incident {
  return { id, staffId: 'staff-1', station: 'authorisation', mistake: 'slip', source: null, rule: null, fallback: null, day, minute: 600, costs, status: 'open', response: null };
}

const withIncidents = (s: GameState, items: Incident[]): GameState => ({ ...s, incidents: { ...s.incidents, items } });
const withReviews = (s: GameState, reviews: BankReview[]): GameState => ({ ...s, bank: { ...s.bank, reviews } });

describe('when the first-review report is raised (R62)', () => {
  it('starts with no report', () => {
    expect(STORY_START.firstReview).toBeNull();
    expect(base().story.firstReview).toBeNull();
    expect(firstReviewOpen(base())).toBe(false);
  });

  it('raises none while no staff mistake has cost money, whatever reviews have ended', () => {
    const s = withReviews(base(), [review(1, 3), review(2, 6)]);
    const out = noteFirstReview(s);
    expect(out.state).toBe(s);
    expect(out.events).toEqual([]);
  });

  it('raises none while no review has ended since the first mistake', () => {
    const s = withReviews(withIncidents(base(), [incident('inc-1', 4)]), [review(1, 3)]);
    expect(noteFirstReview(s).state).toBe(s);
  });

  it('is raised by a review at the cutoff of the very day of the first mistake', () => {
    const s = withReviews(withIncidents(base(), [incident('inc-1', 3)]), [review(1, 3)]);
    const out = noteFirstReview(s);
    expect(out.events).toEqual([{ type: 'firstReviewReported', period: 1, incidentId: 'inc-1' }]);
    expect(out.state.story.firstReview?.review.period).toBe(1);
    expect(out.state.story.firstReview?.firstIncidentId).toBe('inc-1');
    expect(out.state.story.firstReview?.open).toBe(true);
    expect(firstReviewOpen(out.state)).toBe(true);
  });

  it('waits past a review before the mistake for the first one after it, not a later one', () => {
    const s = withReviews(withIncidents(base(), [incident('inc-1', 4), incident('inc-2', 7)]), [review(1, 3), review(2, 6), review(3, 9)]);
    const out = noteFirstReview(s);
    expect(out.state.story.firstReview?.review.period).toBe(2);
  });

  it('counts from the first incident, not a later one', () => {
    const s = withReviews(withIncidents(base(), [incident('inc-1', 2), incident('inc-2', 5)]), [review(1, 3), review(2, 6)]);
    const out = noteFirstReview(s);
    expect(out.state.story.firstReview?.review.period).toBe(1);
    expect(out.state.story.firstReview?.firstIncidentId).toBe('inc-1');
  });

  it('is raised once: a later review leaves the report as it is, open or closed', () => {
    const first = noteFirstReview(withReviews(withIncidents(base(), [incident('inc-1', 3)]), [review(1, 3)])).state;
    const later = withReviews(first, [review(1, 3), review(2, 6)]);
    const again = noteFirstReview(later);
    expect(again.state).toBe(later);
    expect(again.events).toEqual([]);
    const closed = applyCommand(first, { id: 'k1', type: 'keepPlaying', payload: {} }, P).state;
    const closedLater = withReviews(closed, [review(1, 3), review(2, 6)]);
    expect(noteFirstReview(closedLater).state).toBe(closedLater);
  });

  it('raises none once the run has ended', () => {
    const ended: RunEnd = { day: 3, minute: CUTOFF, cause: 'terminated', debit: null, period: 1, chain: [] };
    const s = withReviews(withIncidents(base(), [incident('inc-1', 3)]), [review(1, 3, { outcome: 'termination' })]);
    const out = noteFirstReview({ ...s, bank: { ...s.bank, runEnd: ended } });
    expect(out.events).toEqual([]);
    expect(out.state.story.firstReview).toBeNull();
  });
});

describe('the costliest staff mistake', () => {
  it('ranks by money lost and margin forgone together, not payouts delayed', () => {
    const items = [
      incident('inc-1', 2, [cost('chargedBack', 3_000)]),
      incident('inc-2', 2, [cost('falseDecline', 2_000), cost('chargebackAccepted', 1_500)]),
      incident('inc-3', 2, [cost('payoutsDelayed', 900_000)]),
    ];
    expect(costliestMistake(items, 3, CUTOFF)).toEqual({ incidentId: 'inc-2', lost: 1_500, forgone: 2_000 });
  });

  it('takes the earlier incident on a tie', () => {
    const items = [incident('inc-1', 2, [cost('chargedBack', 3_000)]), incident('inc-2', 2, [cost('deadlineMissed', 3_000)])];
    expect(costliestMistake(items, 3, CUTOFF)?.incidentId).toBe('inc-1');
    expect(costliestMistake([items[1], items[0]], 3, CUTOFF)?.incidentId).toBe('inc-2');
  });

  it('counts only costs up to the review: at its minute, not one after, nor the next day', () => {
    const items = [
      incident('inc-1', 3, [cost('chargedBack', 1_000, 3, CUTOFF), cost('chargedBack', 50_000, 4, OPEN)]),
      incident('inc-2', 3, [cost('chargedBack', 2_000, 3, CUTOFF - 1), cost('chargedBack', 60_000, 3, CUTOFF + 1)]),
    ];
    expect(costliestMistake(items, 3, CUTOFF)).toEqual({ incidentId: 'inc-2', lost: 2_000, forgone: 0 });
    expect(costliestMistake([items[0]], 3, CUTOFF)).toEqual({ incidentId: 'inc-1', lost: 1_000, forgone: 0 });
  });

  it('is null when nothing had cost anything by the review', () => {
    expect(costliestMistake([], 3, CUTOFF)).toBeNull();
    expect(costliestMistake([incident('inc-1', 2, [cost('payoutsDelayed', 5_000)])], 3, CUTOFF)).toBeNull();
    expect(costliestMistake([incident('inc-1', 4, [cost('chargedBack', 5_000, 4)])], 3, CUTOFF)).toBeNull();
  });
});

// A state whose books are posted by hand, so every figure in the report has an exact expected value.
function books(): { state: GameState; review: BankReview } {
  let s = base();
  const [m1, m2] = s.merchants;
  let ledger = s.ledger;
  const postAt = (day: number, minute: number, lines: PostingLine[]) => {
    const made = post(ledger, { day, minute, memo: 'test', lines });
    ledger = made.ledger;
    return made.posting.id;
  };
  // Margin: one at the review's minute (counted), one the next morning (not).
  postAt(3, CUTOFF, [{ account: 'cash', amount: 700 }, { account: 'margin', amount: -700 }]);
  postAt(4, OPEN, [{ account: 'cash', amount: 300 }, { account: 'margin', amount: -300 }]);
  // A fine, collateral and reserves held from two merchants (one later release not counted).
  postAt(2, CUTOFF, [{ account: 'fines', amount: 100_000 }, { account: 'cash', amount: -100_000 }]);
  postAt(1, CUTOFF, [{ account: 'collateral', amount: 50_000 }, { account: 'cash', amount: -50_000 }]);
  postAt(3, CUTOFF + 1, [{ account: 'collateral', amount: 9_999 }, { account: 'cash', amount: -9_999 }]);
  postAt(2, 600, [{ account: `merchant:${m1.id}:reserve`, amount: -2_000 }, { account: 'cash', amount: 2_000 }]);
  postAt(2, 600, [{ account: `merchant:${m2.id}:reserve`, amount: -1_500 }, { account: 'cash', amount: 1_500 }]);
  postAt(4, OPEN, [{ account: `merchant:${m2.id}:reserve`, amount: 1_500 }, { account: 'cash', amount: -1_500 }]);
  // A duplicate-processing chargeback, part recovered from the merchant by the review.
  const dupDebit = postAt(2, OPEN, [{ account: 'chargebackLosses', amount: 1_000 }, { account: 'chargebackFees', amount: 2_000 }, { account: 'cash', amount: -3_000 }]);
  const dupRecovery = postAt(3, 700, [
    { account: `merchant:${m1.id}:unsettled`, amount: 1_500 },
    { account: 'chargebackLosses', amount: -1_000 },
    { account: 'chargebackFees', amount: -500 },
  ]);
  // A fraud chargeback whose win comes after the review: all of it still out of the books then.
  const fraudDebit = postAt(3, OPEN, [{ account: 'chargebackLosses', amount: 4_000 }, { account: 'chargebackFees', amount: 2_000 }, { account: 'cash', amount: -6_000 }]);
  const fraudWin = postAt(5, OPEN, [{ account: 'cash', amount: 4_000 }, { account: 'chargebackLosses', amount: -4_000 }]);
  // A chargeback arriving after the review is not in it at all.
  const lateDebit = postAt(4, OPEN, [{ account: 'chargebackLosses', amount: 8_000 }, { account: 'chargebackFees', amount: 2_000 }, { account: 'cash', amount: -10_000 }]);
  const chargebacks = [
    { id: 'cb-1', reason: 'duplicate', debitPostingId: dupDebit, recovery: { postingId: dupRecovery }, outcome: null },
    { id: 'cb-2', reason: 'fraud', debitPostingId: fraudDebit, recovery: null, outcome: { returnPostingId: fraudWin } },
    { id: 'cb-3', reason: 'goodsNotReceived', debitPostingId: lateDebit, recovery: null, outcome: null },
  ] as unknown as Chargeback[];
  const payment = (id: string, amount: number) => ({ id, signals: { amount } }) as unknown as Payment;
  const amounts: Record<string, number> = { 'pay-1': 1_250, 'pay-2': 3_400, 'pay-3': 18_000, 'pay-4': 999 };
  // A batch's merchant line counts and sums the captures it settled: the report reads them from there.
  const batch = (id: string, day: number, minute: number, paymentIds: string[]) =>
    ({ id, day, minute, paymentIds, merchants: [{ merchantId: 'm1', captures: paymentIds.length, gross: paymentIds.reduce((n, p) => n + amounts[p], 0) }] }) as unknown as SettlementBatch;
  const assessment = (day: number, minute: number, required: number) => ({ day, minute, required }) as unknown as CollateralAssessment;
  s = {
    ...s,
    ledger,
    payments: { ...s.payments, items: Object.entries(amounts).map(([id, amount]) => payment(id, amount)) },
    settlement: { ...s.settlement, batches: [batch('b-1', 1, 960, ['pay-1', 'pay-2']), batch('b-2', 3, CUTOFF, ['pay-3']), batch('b-3', 4, 960, ['pay-4'])] },
    bank: { ...s.bank, assessments: [assessment(1, 960, 50_000), assessment(3, CUTOFF, 72_000), assessment(4, 960, 99_000)] },
    disputes: { ...s.disputes, items: chargebacks },
    incidents: { ...s.incidents, items: [incident('inc-1', 2, [cost('chargedBack', 3_000)])] },
  };
  return { state: s, review: review(1, 3) };
}

describe('the report’s figures, as at the review’s cutoff (R62)', () => {
  const { state, review: r } = books();
  const report = firstReviewReport(state, r, 'inc-1');

  it('keeps the review it reports and the first mistake behind it', () => {
    expect(report.review).toBe(r);
    expect(report.firstIncidentId).toBe('inc-1');
    expect(report.open).toBe(true);
  });

  it('counts the payments settled in every batch run by then, and their value', () => {
    expect(report.settledPayments).toBe(3);
    expect(report.settledVolume).toBe(1_250 + 3_400 + 18_000);
  });

  it('takes the margin earned by then, up to and including the review’s minute', () => {
    expect(report.margin).toBe(700);
  });

  it('gives the losses by cause: each reason category net of recoveries and wins by then, and fines', () => {
    expect(report.chargebackLosses).toEqual({ fraud: 6_000, goodsNotReceived: 0, notAsDescribed: 0, duplicate: 1_500, creditNotProcessed: 0 });
    expect(report.fines).toBe(100_000);
    expect(report.totalLosses).toBe(6_000 + 1_500 + 100_000);
  });

  it('holds the reserves and collateral held then, and the requirement at the last settlement by then', () => {
    expect(report.reservesHeld).toBe(3_500);
    expect(report.collateralHeld).toBe(50_000);
    expect(report.collateralRequired).toBe(72_000);
  });

  it('has no collateral requirement before any settlement', () => {
    const none = firstReviewReport({ ...state, bank: { ...state.bank, assessments: [] } }, r, 'inc-1');
    expect(none.collateralRequired).toBeNull();
  });

  it('names the costliest mistake by then', () => {
    expect(report.costliest).toEqual({ incidentId: 'inc-1', lost: 3_000, forgone: 0 });
  });

  it('refuses a posting that moves chargeback losses for no chargeback, rather than leave it out', () => {
    const stray = post(state.ledger, { day: 2, minute: 700, memo: 'stray', lines: [{ account: 'chargebackFees', amount: 5 }, { account: 'cash', amount: -5 }] });
    expect(() => lossesByReason({ ...state, ledger: stray.ledger }, stray.ledger.postings)).toThrow(/for no chargeback/);
  });
});

describe('keep playing (R62)', () => {
  const raised = () => noteFirstReview(withReviews(withIncidents(base(), [incident('inc-1', 3)]), [review(1, 3)])).state;
  const keep = (s: GameState, id: string) => applyCommand(s, { id, type: 'keepPlaying', payload: {} } as Command, P);

  it('closes the report and keeps it on record in the same run', () => {
    const s = raised();
    const out = keep(s, 'k1');
    expect(out.events).toEqual([{ type: 'commandApplied', id: 'k1', commandType: 'keepPlaying' }, { type: 'firstReviewClosed', period: 1 }]);
    expect(firstReviewOpen(out.state)).toBe(false);
    expect(out.state.story.firstReview).toEqual({ ...s.story.firstReview, open: false });
    expect(out.state.seed).toBe(s.seed);
    expect(out.state.ledger).toBe(s.ledger);
    expect(keepPlayingError(out.state)).toBe('no first-review report is showing');
  });

  it('is refused while no report shows, and once it is closed', () => {
    const none = keep(base(), 'k1');
    expect(none.events).toEqual([{ type: 'commandRejected', id: 'k1', reason: 'no first-review report is showing' }]);
    const closed = keep(raised(), 'k1').state;
    expect(keep(closed, 'k2').events).toEqual([{ type: 'commandRejected', id: 'k2', reason: 'no first-review report is showing' }]);
  });

  it('changes the game once for a repeated id (R21)', () => {
    const once = keep(raised(), 'k1').state;
    const twice = keep(once, 'k1');
    expect(twice.state).toBe(once);
    expect(twice.events).toEqual([{ type: 'commandIgnored', id: 'k1', reason: 'already applied' }]);
  });

  it('takes no options', () => {
    const out = applyCommand(raised(), { id: 'k1', type: 'keepPlaying', payload: { now: true } } as unknown as Command, P);
    expect(out.events).toEqual([{ type: 'commandRejected', id: 'k1', reason: 'keeping playing takes no options' }]);
  });
});
