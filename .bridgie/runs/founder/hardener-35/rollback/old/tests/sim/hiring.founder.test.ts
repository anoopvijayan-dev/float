// Before the first hire the run cannot end (R41): a founder loan, on the books, covers any cash
// shortfall, refused debits (a collateral top-up, a fine) and posted ones (a chargeback) alike, and a
// review that would terminate is deferred to the first review after the hire. After the hire, a
// debit cash cannot cover ends the run again (R40).
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { checkCash, drawFounderLoan, reviewPeriod, settleCollateral } from '../../src/sim/bank.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { balance, post, trialBalance } from '../../src/sim/ledger.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { feedEntries } from '../../src/ui/feed.ts';
import { formatMoney } from '../../src/ui/format.ts';
import { causeText } from '../../src/ui/gameover.ts';
import { reviewText } from '../../src/ui/hud.ts';
import { hired, setCash, withRecords, type Records } from './bank.fixtures.ts';

const P = PARAMS;
const CUTOFF = P.clock.cutoffMinute;
const start = createInitialState(1, P);

/** Takes `amount` from cash in one posting, as a chargeback would. */
function debit(state: GameState, amount: number, memo: string, minute = 600): GameState {
  const { ledger } = post(state.ledger, {
    day: state.clock.day,
    minute,
    memo,
    lines: [
      { account: 'chargebackLosses', amount },
      { account: 'cash', amount: -amount },
    ],
  });
  return { ...state, ledger };
}

describe('a founder loan covers a debit cash cannot (R41)', () => {
  it('lends exactly the shortfall when a posted debit takes cash below zero, at that debit’s time, for it', () => {
    const base = setCash(start, 1_000);
    const after = debit(debit(base, 400, 'first', 610), 601, 'second', 620);
    const out = checkCash(base, after);
    expect(out.state.bank.runEnd).toBeNull();
    expect(balance(out.state.ledger, 'cash')).toBe(0);
    expect(balance(out.state.ledger, 'founderLoan')).toBe(-1);
    const loan = out.state.ledger.postings.at(-1);
    expect(loan).toMatchObject({ day: 1, minute: 620, memo: 'Founder loan to cover “second”', lines: [{ account: 'cash', amount: 1 }, { account: 'founderLoan', amount: -1 }] });
    expect(out.state.bank.founderLoans).toEqual([{ day: 1, minute: 620, amount: 1, postingId: loan?.id, covers: '“second”' }]);
    expect(out.events).toEqual([{ type: 'founderLoanDrawn', amount: 1, postingId: loan?.id }]);
    expect(trialBalance(out.state.ledger)).toBe(0n);
  });

  it('lends nothing when cash ends at zero or above, even after dipping below within the step', () => {
    const base = setCash(start, 1_000);
    const atZero = debit(base, 1_000, 'to zero');
    expect(checkCash(base, atZero)).toEqual({ state: atZero, events: [] });
    const { ledger } = post(debit(base, 1_500, 'dip').ledger, {
      day: 1,
      minute: 601,
      memo: 'back up',
      lines: [
        { account: 'cash', amount: 600 },
        { account: 'founderCapital', amount: -600 },
      ],
    });
    const back = { ...base, ledger };
    expect(checkCash(base, back)).toEqual({ state: back, events: [] });
  });

  it('ends the run instead once the first hire is made (R40)', () => {
    const base = hired(setCash(start, 1_000));
    const out = checkCash(base, debit(base, 1_001, 'too much'));
    expect(out.state.bank.runEnd?.debit).toMatchObject({ what: 'posting', memo: 'too much', amount: 1_001, cashBefore: 1_000 });
    expect(out.state.bank.founderLoans).toEqual([]);
  });

  it('lends what a collateral top-up lacks, then takes the top-up', () => {
    const before = setCash(start, 49_999);
    const out = settleCollateral(before, 'batch-1', { day: 1, minute: 700 }, P);
    expect(out.state.bank.runEnd).toBeNull();
    expect(balance(out.state.ledger, 'collateral')).toBe(50_000);
    expect(balance(out.state.ledger, 'cash')).toBe(0);
    expect(balance(out.state.ledger, 'founderLoan')).toBe(-1);
    expect(out.state.bank.founderLoans).toMatchObject([{ day: 1, minute: 700, amount: 1, covers: '“Collateral top-up to the sponsor bank at batch-1”' }]);
    expect(out.events.map((e) => e.type)).toEqual(['founderLoanDrawn', 'collateralToppedUp']);
    // Exactly enough cash: no loan.
    const exact = settleCollateral(setCash(start, 50_000), 'batch-1', { day: 1, minute: 700 }, P);
    expect(exact.state.bank.founderLoans).toEqual([]);
    expect(balance(exact.state.ledger, 'cash')).toBe(0);
    // After the hire, the same shortfall ends the run, taking nothing.
    const after = settleCollateral(hired(before), 'batch-1', { day: 1, minute: 700 }, P);
    expect(after.state.bank.runEnd?.debit).toMatchObject({ what: 'collateral', amount: 50_000, cashBefore: 49_999, postingId: null });
    expect(balance(after.state.ledger, 'founderLoan')).toBe(0);
  });

  it('lends what a fine lacks, then takes the fine', () => {
    const records: Records = { day: 3, chargebackDays: [3, 3, 3, 3, 3], batches: [{ day: 1, payments: 100 }], cash: P.bank.finePence - 250 };
    const out = reviewPeriod(withRecords(start, records), 3, P);
    expect(out.state.bank.reviews.at(-1)).toMatchObject({ outcome: 'fine', fine: P.bank.finePence });
    expect(out.state.bank.reviews.at(-1)?.finePostingId).not.toBeNull();
    expect(balance(out.state.ledger, 'cash')).toBe(0);
    expect(balance(out.state.ledger, 'fines')).toBe(P.bank.finePence);
    expect(out.state.bank.founderLoans).toMatchObject([{ day: 3, minute: CUTOFF, amount: 250 }]);
    expect(out.events.map((e) => e.type)).toEqual(['founderLoanDrawn', 'bankReviewed']);
    const after = reviewPeriod(withRecords(hired(start), records), 3, P);
    expect(after.state.bank.runEnd?.debit).toMatchObject({ what: 'fine' });
  });

  it('refuses to lend after the hire, and the run cannot be ended before it', () => {
    expect(() => drawFounderLoan(hired(start), 1, { day: 1, minute: 600 }, 'x')).toThrow('the founder lends only before the first hire');
  });

  it('covers a chargeback in play and keeps time running; the feed says why', () => {
    // Approve everything with almost no cash, until a chargeback arrives.
    let s = setCash(start, 0);
    let n = 0;
    for (let i = 0; i < 4_000 && s.bank.founderLoans.length === 0; i++) {
      for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = applyCommand(s, { id: `f${n++}`, type: 'approvePayment', payload: { paymentId: p.id } } as Command, P).state;
      s = tick(s, 2_000, P).state;
    }
    expect(s.bank.founderLoans.length).toBeGreaterThan(0);
    expect(s.bank.runEnd).toBeNull();
    expect(balance(s.ledger, 'cash')).toBeGreaterThanOrEqual(0);
    const loan = s.bank.founderLoans[0];
    const entry = feedEntries(s, P).find((e) => e.key === `${loan.postingId}:loan`);
    expect(entry?.title).toBe(`Founder loan: ${formatMoney(loan.amount)} into your cash`);
    expect(entry?.text).toContain(`Cash could not cover ${loan.covers}`);
    expect(entry?.accounts.map((a) => a.account)).toEqual(['Your cash', 'Founder loan']);
    const later = tick(s, 1_000, P).state;
    expect(later.clock).not.toEqual(s.clock);
  });
});

describe('a termination before the first hire is deferred (R41)', () => {
  const hot = (day: number) => [day, day, day, day, day];
  /** Reviews the period ending on `day` with an excessive, early-warning or passing ratio. */
  const play = (s: GameState, day: number, kind: 'excessive' | 'warning' | 'pass', params: Params = P) => {
    const r: Records = kind === 'excessive' ? { chargebackDays: hot(day), batches: [{ day, payments: 100 }] } : kind === 'warning' ? { chargebackDays: hot(day), batches: [{ day, payments: 600 }] } : {};
    return reviewPeriod(withRecords(s, { day, ...r }), day, params);
  };
  const rich = setCash(start, 10_000_000);

  it('defers what would terminate, charging no fine, and keeps the run going', () => {
    const first = play(rich, 3, 'excessive').state;
    const out = play(first, 6, 'excessive');
    const r = out.state.bank.reviews[1];
    expect(r).toMatchObject({ period: 2, outcome: 'terminationDeferred', excessiveInARow: 2, fine: 0, finePostingId: null, deferredFrom: null });
    expect(out.state.bank.deferredTermination).toBe(2);
    expect(out.state.bank.runEnd).toBeNull();
    expect(balance(out.state.ledger, 'cash')).toBe(balance(first.ledger, 'cash'));
    expect(out.events.map((e) => e.type)).toEqual(['bankReviewed']);
    expect(reviewText(r)).toContain('Outcome: termination, after 2 excessive periods in a row, deferred until after your first hire.');
    // A third excessive period before the hire is deferred too, and the first deferral is the one kept.
    const third = play(out.state, 9, 'excessive');
    expect(third.state.bank.reviews[2]).toMatchObject({ outcome: 'terminationDeferred', excessiveInARow: 3 });
    expect(third.state.bank.deferredTermination).toBe(2);
  });

  it('carries the termination out at the first review after the hire that does not pass', () => {
    const deferred = play(play(rich, 3, 'excessive').state, 6, 'excessive').state;
    const out = play(hired(deferred), 9, 'warning');
    const r = out.state.bank.reviews[2];
    expect(r).toMatchObject({ period: 3, outcome: 'termination', excessiveInARow: 0, deferredFrom: 2 });
    expect(out.state.bank.runEnd).toMatchObject({ day: 9, cause: 'terminated', period: 3 });
    expect(reviewText(r)).toContain('The termination after period 2 was deferred until after your first hire, and this period did not pass.');
    expect(causeText(out.state, out.state.bank.runEnd!)).toBe(
      'The sponsor bank terminated your account: its termination after period 2 was deferred until after your first hire, and period 3 did not pass.',
    );
    // An excessive period after the hire terminates as the rules say, the row unbroken.
    const again = play(hired(deferred), 9, 'excessive');
    expect(again.state.bank.reviews[2]).toMatchObject({ outcome: 'termination', excessiveInARow: 3, deferredFrom: null });
    expect(again.state.bank.runEnd?.cause).toBe('terminated');
  });

  it('clears the deferral when a review passes, before or after the hire', () => {
    const deferred = play(play(rich, 3, 'excessive').state, 6, 'excessive').state;
    const passedAfter = play(hired(deferred), 9, 'pass');
    expect(passedAfter.state.bank.reviews[2].outcome).toBe('pass');
    expect(passedAfter.state.bank.deferredTermination).toBeNull();
    expect(passedAfter.state.bank.runEnd).toBeNull();
    // Cleared, a later warning is only a warning.
    const warned = play(passedAfter.state, 12, 'warning');
    expect(warned.state.bank.reviews[3].outcome).toBe('warning');
    expect(warned.state.bank.runEnd).toBeNull();
    const passedBefore = play(deferred, 9, 'pass');
    expect(passedBefore.state.bank.deferredTermination).toBeNull();
    expect(play(hired(passedBefore.state), 12, 'warning').state.bank.runEnd).toBeNull();
  });

  it('keeps the deferral through a review before the hire that does not pass', () => {
    const deferred = play(play(rich, 3, 'excessive').state, 6, 'excessive').state;
    const warned = play(deferred, 9, 'warning');
    expect(warned.state.bank.reviews[2].outcome).toBe('warning');
    expect(warned.state.bank.deferredTermination).toBe(2);
    expect(play(hired(warned.state), 12, 'warning').state.bank.runEnd?.cause).toBe('terminated');
  });

  it('leaves a fine after the hire with no deferral pending as a fine', () => {
    const out = play(hired(rich), 3, 'excessive');
    expect(out.state.bank.reviews[0]).toMatchObject({ outcome: 'fine', deferredFrom: null });
    expect(out.state.bank.deferredTermination).toBeNull();
  });

  it('carries out a pending termination on a fine-worthy period after the hire, with no fine', () => {
    // Period 1 deferred directly, as the parameters terminate after a single excessive period.
    const p: Params = { ...P, bank: { ...P.bank, terminateAfterExcessive: 1 } };
    const deferred = play(rich, 3, 'excessive', p).state;
    expect(deferred.bank.reviews[0].outcome).toBe('terminationDeferred');
    const q: Params = { ...P, bank: { ...P.bank, terminateAfterExcessive: 5 } };
    const out = play(hired(deferred), 6, 'excessive', q);
    expect(out.state.bank.reviews[1]).toMatchObject({ outcome: 'termination', deferredFrom: 1, fine: 0 });
    expect(balance(out.state.ledger, 'fines')).toBe(0);
  });
});
