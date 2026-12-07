// The sponsor bank on screen (R17, R37, R39, R40): the HUD's reserve, collateral, ratio and
// deadline rows, the bank's latest word with its figures, the end-of-run screen's cause and chain,
// and the rewind to the start of the previous business day. The DOM is driven in bank.e2e.ts.
import { describe, expect, it } from 'vitest';
import { createCommandFactory, createStore } from '../../src/app/dispatch.ts';
import { KEPT_DAY_STARTS, createDayStarts, rewindDay } from '../../src/app/rewind.ts';
import { PARAMS } from '../../src/params/params.ts';
import { checkCash, type CollateralAssessment } from '../../src/sim/bank.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import type { Chargeback } from '../../src/sim/disputes.ts';
import { merchantAccount, post } from '../../src/sim/ledger.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
// The run can end only after the first hire (R41); these tests are about how it ends.
import { gameOverModel } from '../../src/ui/gameover.ts';
import { bankNote, collateralText, hudModel, reviewText } from '../../src/ui/hud.ts';
import { hired, review, setCash, withRecords } from './bank.fixtures.ts';

const P = PARAMS;
const DAY_MS = P.clock.realMsPerBusinessDay;
const start = hired(createInitialState(1, P));
let ids = 0;
const settle = (state: GameState) => applyCommand(state, { id: `h${ids++}`, type: 'runSettlement', payload: {} } as Command, P).state;

describe('HUD rows (R17)', () => {
  it('shows the total reserve held across merchants, from the ledger', () => {
    let ledger = start.ledger;
    for (const [i, m] of start.merchants.entries()) {
      const amount = [12_345, 50][i] ?? 1;
      ledger = post(ledger, {
        day: 1,
        minute: 540,
        memo: 'Test: reserve hold',
        lines: [
          { account: merchantAccount(m.id, 'unsettled'), amount },
          { account: merchantAccount(m.id, 'reserve'), amount: -amount },
        ],
      }).ledger;
    }
    expect(start.merchants).toHaveLength(2);
    expect(hudModel({ ...start, ledger }, P).reserve).toBe('£123.95');
  });

  it('shows collateral required against held, and what the next settlement will take', () => {
    const settled = settle(start);
    expect(hudModel(settled, P).collateral).toBe('£500.00 required · £500.00 held');
    const busy = withRecords(settled, { batches: [{ day: 1, payments: 3, gross: 600_000 }] });
    expect(hudModel(busy, P).collateral).toBe('£600.00 required · £500.00 held · £100.00 more taken from cash at the next settlement');
    expect(hudModel(withRecords(settled, { batches: [{ day: 1, payments: 3, gross: 500_000 }] }), P).collateral).toBe('£500.00 required · £500.00 held');
  });

  it('shows this period’s ratio against the thresholds, and whether they apply yet', () => {
    const four = withRecords(start, { day: 2, chargebackDays: [1, 1, 2, 2], batches: [{ day: 1, payments: 600 }] });
    expect(hudModel(four, P)).toMatchObject({
      ratio: '0.67% · 4 chargebacks / 600 settled · period 1, days 1–3',
      thresholds: 'Early warning 0.65% · excessive 0.90% · from 5 chargebacks: not applied yet (4 of 5)',
    });
    const five = withRecords(four, { chargebackDays: [2] });
    expect(hudModel(five, P)).toMatchObject({ ratio: '0.83% · 5 chargebacks / 600 settled · period 1, days 1–3', thresholds: 'Early warning 0.65% · excessive 0.90% · from 5 chargebacks: now early warning' });
    expect(hudModel(withRecords(five, { chargebackDays: [2] }), P).thresholds).toBe('Early warning 0.65% · excessive 0.90% · from 5 chargebacks: now excessive');
    expect(hudModel(withRecords(five, { batches: [{ day: 2, payments: 300 }] }), P).thresholds).toBe('Early warning 0.65% · excessive 0.90% · from 5 chargebacks: now below both thresholds');
    const single = withRecords(start, { day: 4, chargebackDays: [4], batches: [{ day: 4, payments: 1 }] });
    expect(hudModel(single, P).ratio).toBe('100.00% · 1 chargeback / 1 settled · period 2, days 4–6');
  });

  it('shows the earliest evidence deadline of the chargebacks still open', () => {
    const open = (id: string, deadlineDay: number, status = 'open') => ({ id, deadlineDay, status, arrivedDay: 1, merchantId: start.merchants[0].id }) as unknown as Chargeback;
    const s = { ...start, disputes: { ...start.disputes, items: [open('cb-1', 2, 'accepted'), open('cb-2', 5), open('cb-3', 4), open('cb-4', 4)] } };
    expect(hudModel(s, P).deadline).toBe('Evidence for cb-3: Day 4 · 17:00');
  });
});

describe('the sponsor bank’s word, with its figures (R37, R39)', () => {
  it('explains the first top-up', () => {
    const s = settle(start);
    expect(bankNote(s)).toBe(
      'Collateral required rose to £500.00 (10.00% of £0.00 settled over day 1 at the standard rate, and at least £500.00) against £0.00 held, so £500.00 was taken from cash. ' +
        'Why: the sponsor bank holds collateral from your first settlement.',
    );
  });

  it('explains a rise from volume and from the band, and a top-up cash could not cover', () => {
    const a = {
      fromDay: 2,
      toDay: 4,
      volume: 1_200_000,
      band: 'earlyWarning',
      bps: 2_000,
      minimum: 50_000,
      required: 240_000,
      heldBefore: 60_000,
      topUp: 180_000,
      postingId: 'p9',
      reasons: [
        { kind: 'band', from: 'standard', to: 'earlyWarning', source: 'review' },
        { kind: 'volume', from: 600_000, to: 1_200_000 },
      ],
    } as unknown as CollateralAssessment;
    expect(collateralText(a)).toBe(
      'Collateral required rose to £2,400.00 (20.00% of £12,000.00 settled over days 2–4 at the early-warning rate, and at least £500.00) against £600.00 held, so £1,800.00 was taken from cash. ' +
        'Why: the chargeback ratio band rose from below both thresholds to early warning after the last sponsor bank review; payments settled over days 2–4 rose from £6,000.00 to £12,000.00.',
    );
    const ratio = { ...a, band: 'excessive', bps: 3_000, postingId: null, reasons: [{ kind: 'band', from: 'earlyWarning', to: 'excessive', source: 'ratio' }] } as unknown as CollateralAssessment;
    expect(collateralText(ratio)).toBe(
      'Collateral required rose to £2,400.00 (30.00% of £12,000.00 settled over days 2–4 at the excessive rate, and at least £500.00) against £600.00 held, so cash could not cover the £1,800.00 more it needs. ' +
        'Why: the chargeback ratio band rose from early warning to excessive as this period’s chargeback ratio rose.',
    );
  });

  it('explains every review outcome with the figures that produced it', () => {
    expect(reviewText(review({ chargebacks: 4, settled: 10, ratioBps: 4_000 }))).toBe(
      'Sponsor bank review of period 1 (days 1–3): 4 chargebacks over 10 payments settled is 40.00%. Fewer than 5 chargebacks arrived, so the thresholds do not apply. Outcome: pass.',
    );
    expect(reviewText(review({ chargebacks: 0, settled: 0 }))).toBe(
      'Sponsor bank review of period 1 (days 1–3): 0 chargebacks and no payments settled. Fewer than 5 chargebacks arrived, so the thresholds do not apply. Outcome: pass.',
    );
    expect(reviewText(review({ chargebacks: 5, settled: 1_000, ratioBps: 50, applies: true }))).toBe(
      'Sponsor bank review of period 1 (days 1–3): 5 chargebacks over 1,000 payments settled is 0.50%. That is below the early-warning threshold of 0.65%. Outcome: pass.',
    );
    expect(reviewText(review({ chargebacks: 5, settled: 600, ratioBps: 83, applies: true, band: 'earlyWarning', outcome: 'warning' }))).toBe(
      'Sponsor bank review of period 1 (days 1–3): 5 chargebacks over 600 payments settled is 0.83%. That is at or above the early-warning threshold of 0.65%, below the excessive 0.90%. ' +
        'Outcome: warning. Collateral is sized at the early-warning rate until a period passes.',
    );
    const fine = review({ period: 2, fromDay: 4, toDay: 6, chargebacks: 6, settled: 100, ratioBps: 600, applies: true, band: 'excessive', outcome: 'fine', excessiveInARow: 1, fine: 100_000, finePostingId: 'p7' });
    expect(reviewText(fine)).toBe(
      'Sponsor bank review of period 2 (days 4–6): 6 chargebacks over 100 payments settled is 6.00%. That is at or above the excessive threshold of 0.90%. ' +
        'Outcome: a fine of £1,000.00, taken from cash (1 excessive period in a row; termination at 2). Collateral is sized at the excessive rate.',
    );
    expect(reviewText({ ...fine, finePostingId: null })).toBe(
      'Sponsor bank review of period 2 (days 4–6): 6 chargebacks over 100 payments settled is 6.00%. That is at or above the excessive threshold of 0.90%. ' +
        'Outcome: a fine of £1,000.00, which cash could not cover (1 excessive period in a row; termination at 2).',
    );
    expect(reviewText({ ...fine, outcome: 'termination', excessiveInARow: 2, fine: 0, finePostingId: null })).toBe(
      'Sponsor bank review of period 2 (days 4–6): 6 chargebacks over 100 payments settled is 6.00%. That is at or above the excessive threshold of 0.90%. Outcome: termination, after 2 excessive periods in a row.',
    );
  });

  it('shows a review over a top-up the same day, as the review comes at the cutoff', () => {
    const bumped = settle(withRecords({ ...start, clock: { day: 3, msIntoDay: 0 } }, { batches: [{ day: 3, payments: 1, gross: 900_000 }] }));
    expect(bumped.bank.assessments.at(-1)).toMatchObject({ day: 3, topUp: 90_000 });
    const reviewed = tick({ ...bumped, clock: { day: 3, msIntoDay: DAY_MS - 1 } }, 1, P).state;
    expect(reviewed.bank.reviews.at(-1)?.day).toBe(3);
    expect(bankNote(reviewed)).toBe(reviewText(reviewed.bank.reviews.at(-1)!));
  });

  it('shows the later of the last review and the last top-up', () => {
    expect(bankNote(start)).toBe('');
    const toppedUp = settle(start);
    const reviewed = tick(toppedUp, 3 * DAY_MS, P).state;
    expect(reviewed.bank.reviews).toHaveLength(1);
    expect(bankNote(reviewed)).toBe(reviewText(reviewed.bank.reviews[0]));
    const later = withRecords(reviewed, { batches: [{ day: 3, payments: 1, gross: 900_000 }] });
    const again = settle(later);
    expect(again.bank.assessments.at(-1)?.topUp).toBe(40_000);
    expect(bankNote(again)).toBe(collateralText(again.bank.assessments.at(-1)!));
    // A top-up of nothing does not replace the review.
    const quiet = settle(tick(reviewed, DAY_MS, P).state);
    expect(quiet.bank.assessments.at(-1)?.topUp).toBe(0);
    expect(bankNote(quiet)).toBe(reviewText(reviewed.bank.reviews[0]));
  });
});

describe('the end of the run on screen (R40)', () => {
  it('shows nothing while the run goes on', () => {
    expect(gameOverModel(start)).toBeNull();
  });

  it('names the debit cash could not cover and the chain of events', () => {
    const ended = settle(setCash(start, 49_999));
    expect(gameOverModel(ended)).toEqual({
      heading: 'The run has ended: Day 1 · 09:00',
      cause: 'Cash could not cover a collateral top-up to the sponsor bank: £500.00 needed, £499.99 in cash.',
      chain: ['Day 1 · 09:00 — Test: founder moves cash: −£4,500.01, leaving £499.99 in cash.', 'Day 1 · 09:00 — Not covered: a collateral top-up to the sponsor bank, £500.00 against £499.99 in cash.'],
    });
  });

  it('names a fine cash could not cover', () => {
    const s = withRecords(start, { day: 3, chargebackDays: [3, 3, 3, 3, 3], batches: [{ day: 1, payments: 100 }], cash: 99_999 });
    const ended = tick({ ...s, clock: { day: 3, msIntoDay: DAY_MS - 1 } }, 1, P).state;
    const model = gameOverModel(ended)!;
    expect(model.heading).toBe('The run has ended: Day 3 · 17:00');
    expect(model.cause).toBe('Cash could not cover the sponsor bank’s fine: £1,000.00 needed, £999.99 in cash.');
    expect(model.chain).toEqual([
      'Day 3 · 09:00 — Test: founder moves cash: −£4,000.01, leaving £999.99 in cash.',
      `Day 3 · 17:00 — ${reviewText(ended.bank.reviews[0])}`,
      'Day 3 · 17:00 — Not covered: the sponsor bank’s fine, £1,000.00 against £999.99 in cash.',
    ]);
  });

  it('names a posted debit that took cash below zero by its memo', () => {
    const before = setCash(start, 100);
    const { ledger } = post(before.ledger, {
      day: 1,
      minute: 600,
      memo: 'Payout to Test Shop for batch-1',
      lines: [
        { account: merchantAccount(start.merchants[0].id, 'unsettled'), amount: 250 },
        { account: 'cash', amount: -250 },
      ],
    });
    const ended = checkCash(before, { ...before, ledger }).state;
    expect(gameOverModel(ended)).toEqual({
      heading: 'The run has ended: Day 1 · 10:00',
      cause: 'Cash could not cover “Payout to Test Shop for batch-1”: £2.50 needed, £1.00 in cash.',
      chain: ['Day 1 · 09:00 — Test: founder moves cash: −£4,999.00, leaving £1.00 in cash.', 'Day 1 · 10:00 — Payout to Test Shop for batch-1: −£2.50, leaving −£1.50 in cash.'],
    });
  });

  it('names termination and the reviews that led there', () => {
    const hot = (day: number) => ({ day, chargebackDays: [day, day, day, day, day], batches: [{ day, payments: 100 }] });
    let s = withRecords(start, hot(3));
    s = tick({ ...s, clock: { day: 3, msIntoDay: DAY_MS - 1 } }, 1, P).state;
    s = withRecords(s, hot(6));
    s = tick({ ...s, clock: { day: 6, msIntoDay: DAY_MS - 1 } }, 1, P).state;
    const model = gameOverModel(s)!;
    expect(model.heading).toBe('The run has ended: Day 6 · 17:00');
    expect(model.cause).toBe('The sponsor bank terminated your account after 2 excessive monitoring periods in a row.');
    expect(model.chain).toEqual(s.bank.reviews.map((r) => `Day ${r.day} · 17:00 — ${reviewText(r)}`));
    expect(model.chain).toHaveLength(2);
  });
});

describe('rewind to the start of the previous business day (R40)', () => {
  it('goes back one business day, and never before day 1', () => {
    expect(rewindDay(1)).toBe(1);
    expect(rewindDay(2)).toBe(1);
    expect(rewindDay(9)).toBe(8);
  });

  /** Plays `days` days through a store in the loop's 50 ms steps, keeping day starts, and returns both. */
  function playDays(days: number) {
    const store = createStore(start, P);
    const starts = createDayStarts(store.state);
    const seen = new Map<number, GameState>([[1, store.state]]);
    store.subscribe((state) => {
      starts.record(state);
      if (state.clock.msIntoDay === 0 && !seen.has(state.clock.day)) seen.set(state.clock.day, state);
    });
    for (let ms = 0; ms < days * DAY_MS; ms += 50) store.advance(50);
    return { store, starts, seen };
  }

  it('keeps the state exactly as each of the last days opened', () => {
    const { store, starts, seen } = playDays(4);
    expect(store.state.clock).toEqual({ day: 5, msIntoDay: 0 });
    expect(KEPT_DAY_STARTS).toBe(3);
    expect(starts.days).toEqual([3, 4, 5]);
    // The kept start of day 4 is the state the clock reached at its open, before any of its time passed.
    const ended = { ...store.state, bank: { ...store.state.bank, runEnd: { day: 5, minute: 600, cause: 'cashShortfall' as const, debit: null, period: null, chain: [] } } };
    expect(starts.target(ended)).toBe(seen.get(4));
    expect(starts.target(ended)?.clock).toEqual({ day: 4, msIntoDay: 0 });
    expect(starts.target(store.state)).toBeNull();
    // A start no longer kept cannot be rewound to.
    expect(starts.target({ ...ended, bank: { ...ended.bank, runEnd: { ...ended.bank.runEnd, day: 3 } } })).toBeNull();
  });

  it('does not keep a state part-way through a day, nor one whose run has ended', () => {
    const starts = createDayStarts(start);
    starts.record(tick(start, DAY_MS + 50, P).state);
    expect(starts.days).toEqual([1]);
    const ended = settle(setCash(tick(start, DAY_MS, P).state, 49_999));
    expect(ended.bank.runEnd).not.toBeNull();
    expect(ended.clock).toEqual({ day: 2, msIntoDay: 0 });
    starts.record(ended);
    expect(starts.days).toEqual([1]);
    // Run ended on day 2: back to the start of day 1, the new game's first state.
    expect(starts.target(ended)).toBe(start);
  });

  it('rewinds an ended run in the store and plays on from there', () => {
    const store = createStore(start, P);
    const starts = createDayStarts(store.state);
    const seen: GameState[] = [];
    store.subscribe((state) => {
      starts.record(state);
      seen.push(state);
    });
    for (let ms = 0; ms < DAY_MS; ms += 50) store.advance(50);
    const command = createCommandFactory('t');
    const day2 = store.state;
    store.replace(setCash(day2, 49_999));
    store.dispatch(command('runSettlement', {}));
    expect(store.state.bank.runEnd).toMatchObject({ day: 2, cause: 'cashShortfall' });
    // Ended on day 2: back to the start of day 1, the new game's first state.
    const target = starts.target(store.state)!;
    expect(target).toBe(start);
    starts.rewound(target);
    expect(starts.days).toEqual([1]);
    const count = seen.length;
    store.replace(target);
    expect(store.state).toBe(start);
    expect(seen).toHaveLength(count + 1);
    // The run goes on: settlement runs, time passes, and later starts are kept again.
    store.dispatch(command('runSettlement', {}));
    expect(store.state.bank.runEnd).toBeNull();
    expect(store.state.settlement.batches).toHaveLength(1);
    for (let ms = 0; ms < DAY_MS; ms += 50) store.advance(50);
    expect(starts.days).toEqual([1, 2]);
    expect(starts.target(store.state)).toBeNull();
  });

  it('keeps the first state seen at a day’s open, not a later one at the same time', () => {
    const starts = createDayStarts(start);
    const acted = applyCommand(start, { id: 'k1', type: 'setCompanyName', payload: { name: 'Later Ltd' } }, P).state;
    expect(acted.clock).toEqual({ day: 1, msIntoDay: 0 });
    starts.record(acted);
    const ended = settle(setCash(tick(start, DAY_MS, P).state, 49_999));
    expect(starts.target(ended)).toBe(start);
    // The kept start is the first one, but a rewind keeps the company name the ended run has.
    const named = settle(setCash(tick(acted, DAY_MS, P).state, 49_999));
    expect(named.bank.runEnd).not.toBeNull();
    expect(starts.target(named)).toEqual({ ...start, companyName: 'Later Ltd' });
  });

  it('forgets later starts after a rewind, and starts afresh with a new game', () => {
    const { starts, seen } = playDays(3);
    expect(starts.days).toEqual([2, 3, 4]);
    starts.rewound(seen.get(2)!);
    expect(starts.days).toEqual([2]);
    const fresh = hired(createInitialState(99, P));
    starts.reset(fresh);
    expect(starts.days).toEqual([1]);
  });
});
