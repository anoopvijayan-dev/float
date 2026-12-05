// The first-review report screen's words (R62, R59): each figure under its term, the losses by
// cause largest first, the costliest staff mistake with the rule behind it, and nothing while no
// report is open or once the run has ended. The figures come from the core's report (tested in
// tests/sim/first-review.test.ts); the screen in a browser is driven in report.e2e.ts.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import type { BankReview, RunEnd } from '../../src/sim/bank.ts';
import type { Incident } from '../../src/sim/staff/incidents.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import type { FirstReviewReport } from '../../src/sim/story.ts';
import { costliestText, lossLines, reportModel } from '../../src/ui/report.ts';
import { member } from '../sim/bank.fixtures.ts';

const P = PARAMS;
const ADA = member({ id: 'staff-1', name: 'Ada Ashcombe', role: 'paymentsAnalyst' });

const REVIEW: BankReview = {
  period: 2,
  fromDay: 4,
  toDay: 6,
  chargebacks: 3,
  settled: 120,
  ratioBps: 250,
  applies: false,
  band: 'standard',
  day: 6,
  minute: P.clock.cutoffMinute,
  outcome: 'pass',
  excessiveInARow: 0,
  thresholds: { earlyWarningBps: 65, excessiveBps: 90, minChargebacks: 5, terminateAfterExcessive: 2 },
  fine: 0,
  finePostingId: null,
  deferredFrom: null,
};

const REPORT: FirstReviewReport = {
  review: REVIEW,
  firstIncidentId: 'inc-1',
  settledPayments: 214,
  settledVolume: 1_234_567,
  margin: 18_250,
  chargebackLosses: { fraud: 20_000, goodsNotReceived: 0, notAsDescribed: 4_000, duplicate: 4_000, creditNotProcessed: 0 },
  fines: 100_000,
  totalLosses: 128_000,
  reservesHeld: 45_600,
  collateralHeld: 50_000,
  collateralRequired: 61_200,
  costliest: { incidentId: 'inc-1', lost: 20_000, forgone: 0 },
  open: true,
};

const INCIDENT: Incident = {
  id: 'inc-1',
  staffId: 'staff-1',
  station: 'authorisation',
  mistake: 'yourRule',
  source: { kind: 'rule', index: 0 },
  rule: { conditions: [{ signal: 'riskScore', comparison: 'lt', value: 70 }], action: 'approve' },
  fallback: null,
  day: 5,
  minute: 600,
  costs: [],
  status: 'open',
  response: null,
} as Incident;

function withReport(report: FirstReviewReport | null, incidents: Incident[] = [INCIDENT]): GameState {
  const s = createInitialState(1, P);
  return { ...s, staff: { ...s.staff, members: [ADA] }, incidents: { ...s.incidents, items: incidents }, story: { ...s.story, firstReview: report } };
}

describe('the first-review report screen (R62)', () => {
  it('shows nothing while no report is raised, once the player keeps playing, or once the run has ended', () => {
    expect(reportModel(withReport(null), P)).toBeNull();
    expect(reportModel(withReport({ ...REPORT, open: false }), P)).toBeNull();
    const ended: RunEnd = { day: 6, minute: P.clock.cutoffMinute, cause: 'terminated', debit: null, period: 2, chain: [] };
    const s = withReport(REPORT);
    expect(reportModel({ ...s, bank: { ...s.bank, runEnd: ended } }, P)).toBeNull();
  });

  it('covers volume, margin, losses by cause, the ratio, reserves, collateral and the costliest mistake, each under its term', () => {
    const model = reportModel(withReport(REPORT), P)!;
    expect(model.heading).toBe('Your first review: period 2, days 4–6');
    expect(model.intro).toBe('The sponsor bank has reviewed its first period since a staff mistake cost money. This is your run at Day 6 · 17:00. You can keep playing in the same run.');
    expect(model.rows).toEqual([
      { term: 'Volume', text: '214 payments settled, worth £12,345.67' },
      { term: 'Margin', text: '£182.50: the merchant service charge less interchange and scheme fees' },
      { term: 'Losses by cause', text: '£1,280.00 in all, net of what merchants’ funds recovered and fights won back' },
      {
        term: 'Chargeback ratio',
        text: 'Sponsor bank review of period 2 (days 4–6): 3 chargebacks over 120 payments settled is 2.50%. Fewer than 5 chargebacks arrived, so the thresholds do not apply. Outcome: pass.',
      },
      { term: 'Reserves held', text: '£456.00 of merchants’ money' },
      { term: 'Collateral held', text: '£500.00 of your money with the sponsor bank; £612.00 required at the last settlement' },
      { term: 'Costliest staff mistake', text: 'Ada Ashcombe (payments analyst), inc-1, a “your rule” mistake: £200.00 lost. The rule behind it: rule 1: “If the risk score is less than 70, approve it.”' },
    ]);
  });

  it('says so when nothing was lost and nothing has settled', () => {
    const none = { ...REPORT, chargebackLosses: { fraud: 0, goodsNotReceived: 0, notAsDescribed: 0, duplicate: 0, creditNotProcessed: 0 }, fines: 0, totalLosses: 0, collateralRequired: null, settledPayments: 1, settledVolume: 650 };
    const rows = reportModel(withReport(none), P)!.rows;
    expect(rows[0].text).toBe('1 payment settled, worth £6.50');
    expect(rows[2].text).toBe('Nothing lost');
    expect(rows[5].text).toBe('£500.00 of your money with the sponsor bank; none required yet, as nothing has settled');
    expect(reportModel(withReport(none), P)!.losses).toEqual([]);
  });

  it('lists each cause that lost money, largest first, in the causes’ order on a tie', () => {
    expect(lossLines(REPORT)).toEqual(['Sponsor bank fines: £1,000.00', 'Chargebacks: fraud: £200.00', 'Chargebacks: not as described: £40.00', 'Chargebacks: duplicate processing: £40.00']);
  });
});

describe('the costliest staff mistake, in words', () => {
  it('names the fallback when no rule matched, and margin forgone beside money lost', () => {
    const fallback = { ...INCIDENT, mistake: 'judgement', source: { kind: 'fallback' }, rule: null, fallback: { action: 'judgement' } } as Incident;
    const text = costliestText(withReport(REPORT, [fallback]), { ...REPORT, costliest: { incidentId: 'inc-1', lost: 2_000, forgone: 350 } }, P);
    expect(text).toBe('Ada Ashcombe (payments analyst), inc-1, a “judgement” mistake: £20.00 lost and £3.50 of margin forgone. The rule behind it: the fallback: “For any payment no rule matches, use your judgement.”');
  });

  it('says no rule was behind a deadline nobody worked, and names margin forgone alone', () => {
    const missed = { ...INCIDENT, mistake: 'slip', source: null, rule: null, fallback: null } as Incident;
    const text = costliestText(withReport(REPORT, [missed]), { ...REPORT, costliest: { incidentId: 'inc-1', lost: 0, forgone: 350 } }, P);
    expect(text).toBe('Ada Ashcombe (payments analyst), inc-1, a “slip” mistake: £3.50 of margin forgone. No rule was behind it: nobody worked the item before its deadline.');
  });

  it('says so when no mistake had cost money by the review', () => {
    expect(costliestText(withReport(REPORT), { ...REPORT, costliest: null }, P)).toBe('No staff mistake had cost money by the review.');
  });
});
