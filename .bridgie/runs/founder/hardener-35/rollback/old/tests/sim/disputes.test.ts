// Chargebacks (R25, R27, R28, R30, P3): which captured payments are charged back and for what, the
// day each arrives (never the day of approval, never after the window), the amount and fee debited
// at once, the disputes queue's record, accepting, fighting with the merchant's evidence and the win
// chance it gives, a win returning the amount but not the fee, and loss by default at the deadline.
import { describe, expect, it } from 'vitest';
import { PARAMS, type DisputeParams, type EvidenceKind, type Params } from '../../src/params/params.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import {
  LOST_BY_DEFAULT_TEXT,
  disputeParamsErrors,
  disputesQueue,
  parseEvidence,
  responseError,
  scheduleChargeback,
  winChanceBps,
  type Chargeback,
} from '../../src/sim/disputes.ts';
import { balance, trialBalance } from '../../src/sim/ledger.ts';
import type { Payment, ThreeDsResult } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const P = PARAMS;
const DAY_MS = P.clock.realMsPerBusinessDay;
const FEE = P.payments.chargebackFeePence;
const START = P.money.startingCashPence;
const ALL_SUPPLIED = { proofOfDelivery: 10_000, productDescription: 10_000, transactionRecords: 10_000, refundRecords: 10_000, cardholderCorrespondence: 10_000 };
const NONE_SUPPLIED = { proofOfDelivery: 0, productDescription: 0, transactionRecords: 0, refundRecords: 0, cardholderCorrespondence: 0 };

function params(over: Partial<DisputeParams>): Params {
  return { ...P, disputes: { ...P.disputes, ...over } };
}

/** Fraud arrives exactly 2 business days after approval, a non-fraud chargeback 3, a fight resolves in 2; every evidence kind is supplied. */
const FIXED = params({ fraudDelayDays: { min: 2, max: 2 }, nonFraudDelayDays: { min: 3, max: 3 }, fightResolveDays: { min: 2, max: 2 }, supplyBps: ALL_SUPPLIED });

let ids = 0;
function command(s: GameState, c: Omit<Command, 'id'>, p: Params = FIXED): { state: GameState; events: readonly SimEvent[] } {
  return applyCommand(s, { id: `t${++ids}`, ...c } as Command, p);
}
function apply(s: GameState, c: Omit<Command, 'id'>, p: Params = FIXED): { state: GameState; events: readonly SimEvent[] } {
  const out = command(s, c, p);
  const rejected = out.events.find((e) => e.type === 'commandRejected');
  if (rejected !== undefined) throw new Error(`rejected: ${JSON.stringify(rejected)}`);
  return out;
}
function rejection(s: GameState, c: Omit<Command, 'id'>, p: Params = FIXED): string {
  const out = command(s, c, p);
  expect(out.state).toBe(s);
  const e = out.events.find((x) => x.type === 'commandRejected');
  if (e === undefined || e.type !== 'commandRejected') throw new Error('not rejected');
  return e.reason;
}

/** A game on day 1 with nothing scheduled, so only the payments a test adds are in play. */
function game(): GameState {
  const base = createInitialState(1, P);
  return { ...base, payments: { ...base.payments, scheduled: [], nextSeq: 1 } };
}

interface Truth {
  readonly amount?: number;
  readonly fraudulent?: boolean;
  readonly disputed?: boolean;
  readonly threeDs?: ThreeDsResult;
  readonly merchantId?: string;
}

/** Adds a payment to the queue with the given truth and returns its id. */
function add(s: GameState, t: Truth = {}): { state: GameState; id: string } {
  const template = createInitialState(1, P).payments.scheduled[0];
  const id = `pay-t${s.payments.nextSeq}`;
  const payment: Payment = {
    ...template,
    id,
    merchantId: t.merchantId ?? 'm2',
    status: 'pending',
    decision: null,
    capturePostingId: null,
    signals: { ...template.signals, amount: t.amount ?? 18_000, threeDs: t.threeDs ?? 'notAuthenticated' },
    truth: { fraudulent: t.fraudulent ?? false, disputed: t.disputed ?? false },
  };
  return { state: { ...s, payments: { ...s.payments, items: [...s.payments.items, payment], nextSeq: s.payments.nextSeq + 1 } }, id };
}

function approved(s: GameState, t: Truth = {}, p: Params = FIXED): { state: GameState; id: string } {
  const made = add(s, t);
  return { state: apply(made.state, { type: 'approvePayment', payload: { paymentId: made.id } }, p).state, id: made.id };
}

/** Plays on to the open (09:00) of business day `day`, collecting every event on the way. */
function toOpen(s: GameState, day: number, p: Params = FIXED, events: SimEvent[] = []): GameState {
  let current = s;
  while (current.clock.day < day) {
    const out = tick(current, DAY_MS - current.clock.msIntoDay, p);
    events.push(...out.events);
    current = out.state;
  }
  return current;
}

/** Plays on to just before the cutoff of the current day. */
function toJustBeforeCutoff(s: GameState, p: Params = FIXED): GameState {
  return tick(s, DAY_MS - s.clock.msIntoDay - 1, p).state;
}

const only = (s: GameState): Chargeback => {
  expect(s.disputes.items).toHaveLength(1);
  return s.disputes.items[0];
};

describe('which captured payments are charged back (R25, P3)', () => {
  it('schedules a fraud chargeback for an approved fraudulent payment, on the day the delay sets', () => {
    const { state } = approved(game(), { fraudulent: true });
    expect(state.disputes.scheduled).toEqual([{ paymentId: 'pay-t1', reason: 'fraud', approvedDay: 1, arrivalDay: 3 }]);
  });

  it('schedules a non-fraud chargeback for a genuine payment its cardholder disputes', () => {
    const { state } = approved(game(), { disputed: true });
    expect(state.disputes.scheduled).toHaveLength(1);
    expect(state.disputes.scheduled[0]).toMatchObject({ paymentId: 'pay-t1', approvedDay: 1, arrivalDay: 4 });
    expect(state.disputes.scheduled[0].reason).not.toBe('fraud');
  });

  it('never schedules one for a genuine payment its cardholder will not dispute', () => {
    const { state } = approved(game(), {});
    expect(state.disputes.scheduled).toEqual([]);
    expect(state.disputes.rng).toEqual(game().disputes.rng);
  });

  it('never schedules one for a declined or an abandoned payment, fraud or not', () => {
    let s = game();
    const declined = add(s, { fraudulent: true });
    s = apply(declined.state, { type: 'declinePayment', payload: { paymentId: declined.id } }).state;
    const held = add(s, { fraudulent: true });
    s = apply(held.state, { type: 'holdPayment', payload: { paymentId: held.id } }).state;
    s = toOpen(s, 20);
    expect(s.payments.items.filter((p) => p.id.startsWith('pay-t')).map((p) => p.status)).toEqual(['declined', 'declined']);
    expect(s.disputes.scheduled).toEqual([]);
    expect(s.disputes.items).toEqual([]);
  });

  it('refuses a delay outside the window rather than raise a chargeback there', () => {
    for (const range of [
      { min: 0, max: 0 },
      { min: 13, max: 13 },
    ]) {
      const p = params({ ...FIXED.disputes, fraudDelayDays: range });
      const made = add(game(), { fraudulent: true });
      expect(() => applyCommand(made.state, { id: `bad-${range.min}`, type: 'approvePayment', payload: { paymentId: made.id } }, p)).toThrow(`chargeback delay ${range.min} is outside windowDays`);
    }
  });

  it('refuses to schedule for a payment that is not captured', () => {
    const made = add(game(), { fraudulent: true });
    const payment = made.state.payments.items[0];
    expect(() => scheduleChargeback(made.state, payment, FIXED)).toThrow('payment pay-t1 is not captured');
  });

  it('draws the non-fraud reason by its weights: a reason weighted alone is always the one', () => {
    for (const reason of ['goodsNotReceived', 'notAsDescribed', 'duplicate', 'creditNotProcessed'] as const) {
      const weights = { goodsNotReceived: 0, notAsDescribed: 0, duplicate: 0, creditNotProcessed: 0, [reason]: 1 };
      const p = params({ ...FIXED.disputes, nonFraudReasonWeights: weights });
      let s = game();
      for (let i = 0; i < 6; i++) s = approved(s, { disputed: true }, p).state;
      expect(s.disputes.scheduled.map((c) => c.reason)).toEqual(Array(6).fill(reason));
    }
  });

  it('spreads non-fraud reasons over every weighted reason', () => {
    let s = game();
    for (let i = 0; i < 200; i++) s = approved(s, { disputed: true }, P).state;
    expect(new Set(s.disputes.scheduled.map((c) => c.reason))).toEqual(new Set(['goodsNotReceived', 'notAsDescribed', 'duplicate', 'creditNotProcessed']));
  });

  it('draws each delay from its range, both ends reached and never beyond', () => {
    let s = game();
    for (let i = 0; i < 300; i++) s = approved(s, { fraudulent: i % 2 === 0, disputed: i % 2 === 1 }, P).state;
    const delays = (fraud: boolean) => new Set(s.disputes.scheduled.filter((c) => (c.reason === 'fraud') === fraud).map((c) => c.arrivalDay - c.approvedDay));
    expect(Math.min(...delays(true))).toBe(P.disputes.fraudDelayDays.min);
    expect(Math.max(...delays(true))).toBe(P.disputes.fraudDelayDays.max);
    expect(Math.min(...delays(false))).toBe(P.disputes.nonFraudDelayDays.min);
    expect(Math.max(...delays(false))).toBe(P.disputes.nonFraudDelayDays.max);
  });

  it('takes the approval day from the decision, not the day the payment arrived', () => {
    let s = toOpen(game(), 4);
    s = approved(s, { fraudulent: true }).state;
    expect(s.disputes.scheduled[0]).toMatchObject({ approvedDay: 4, arrivalDay: 6 });
  });

  it('leaves the payments stream unchanged: chargebacks draw from their own generator', () => {
    const plain = approved(game(), {}).state;
    const fraud = approved(game(), { fraudulent: true }).state;
    expect(fraud.rng).toEqual(plain.rng);
    expect(fraud.disputes.rng).not.toEqual(plain.disputes.rng);
  });
});

describe('a chargeback arrives (R27)', () => {
  it('arrives at the open of its day and not a day before, debiting the amount and the fee from cash at once', () => {
    let s = approved(game(), { fraudulent: true, amount: 18_000 }).state;
    s = toJustBeforeCutoff(toOpen(s, 2));
    expect(s.disputes.items).toEqual([]);
    expect(balance(s.ledger, 'cash')).toBe(START);
    const events: SimEvent[] = [];
    s = toOpen(s, 3, FIXED, events);
    const c = only(s);
    expect(c).toMatchObject({
      id: 'cb-1',
      paymentId: 'pay-t1',
      merchantId: 'm2',
      reason: 'fraud',
      amount: 18_000,
      fee: FEE,
      approvedBy: { by: 'player', day: 1, minute: 540 },
      heldBy: 'player',
      arrivedDay: 3,
      deadlineDay: 3 + P.disputes.evidenceDays,
      status: 'open',
      response: null,
      outcome: null,
    });
    expect(events.filter((e) => e.type === 'chargebackArrived')).toEqual([
      { type: 'chargebackArrived', chargebackId: 'cb-1', paymentId: 'pay-t1', merchantId: 'm2', reason: 'fraud', amount: 18_000, fee: FEE, deadlineDay: 6, postingId: c.debitPostingId },
    ]);
    const posting = s.ledger.postings.find((x) => x.id === c.debitPostingId)!;
    expect(posting).toMatchObject({ day: 3, minute: 540 });
    expect(posting.lines).toEqual([
      { account: 'chargebackLosses', amount: 18_000 },
      { account: 'chargebackFees', amount: FEE },
      { account: 'cash', amount: -(18_000 + FEE) },
    ]);
    expect(balance(s.ledger, 'cash')).toBe(START - 18_000 - FEE);
    expect(balance(s.ledger, 'chargebackLosses')).toBe(18_000);
    expect(balance(s.ledger, 'chargebackFees')).toBe(FEE);
    expect(trialBalance(s.ledger)).toBe(0n);
    expect(disputesQueue(s)).toEqual([c]);
    expect(s.disputes.scheduled).toEqual([]);
  });

  it('never arrives on the day of approval, even with the shortest delay', () => {
    const p = params({ ...FIXED.disputes, fraudDelayDays: { min: 1, max: 1 } });
    let s = approved(game(), { fraudulent: true }, p).state;
    s = toJustBeforeCutoff(s, p);
    expect(s.disputes.items).toEqual([]);
    s = toOpen(s, 2, p);
    expect(only(s).arrivedDay).toBe(2);
  });

  it('arrives on the last day of the window with the longest delay, and the window bounds every delay', () => {
    const p = params({ ...FIXED.disputes, nonFraudDelayDays: { min: 12, max: 12 } });
    let s = approved(game(), { disputed: true }, p).state;
    s = toOpen(s, 12, p);
    expect(s.disputes.items).toEqual([]);
    s = toOpen(s, 13, p);
    expect(only(s).arrivedDay).toBe(1 + P.disputes.windowDays);
  });

  it('raises several due the same day in the order they were captured, numbered in turn', () => {
    let s = game();
    s = approved(s, { fraudulent: true, amount: 100 }).state;
    s = approved(s, { fraudulent: true, amount: 250, merchantId: 'm1' }).state;
    s = toOpen(s, 3);
    expect(s.disputes.items.map((c) => [c.id, c.paymentId, c.merchantId, c.amount])).toEqual([
      ['cb-1', 'pay-t1', 'm2', 100],
      ['cb-2', 'pay-t2', 'm1', 250],
    ]);
    expect(balance(s.ledger, 'cash')).toBe(START - 350 - 2 * FEE);
  });

  it('offers the 3-D Secure result as evidence exactly when the payment was authenticated', () => {
    const p = params({ ...FIXED.disputes, supplyBps: NONE_SUPPLIED });
    for (const [threeDs, available] of [
      ['authenticated', ['threeDsResult']],
      ['attempted', []],
      ['notAuthenticated', []],
    ] as const) {
      let s = approved(game(), { fraudulent: true, threeDs }, p).state;
      s = toOpen(s, 3, p);
      expect(only(s).available).toEqual(available);
    }
  });

  it('offers each other kind of evidence by its supply chance: always at 100%, never at 0%', () => {
    let s = approved(game(), { fraudulent: true, threeDs: 'authenticated' }).state;
    s = toOpen(s, 3);
    expect(only(s).available).toEqual(['threeDsResult', 'proofOfDelivery', 'productDescription', 'transactionRecords', 'refundRecords', 'cardholderCorrespondence']);
  });
});

describe('the win chance (R28)', () => {
  const D = P.disputes;
  it('is the reason’s base with no evidence', () => {
    expect(winChanceBps('fraud', [], D)).toBe(500);
    expect(winChanceBps('notAsDescribed', [], D)).toBe(1_500);
  });

  it('adds what each piece answers against the reason', () => {
    expect(winChanceBps('fraud', ['proofOfDelivery', 'cardholderCorrespondence'], D)).toBe(3_500);
    expect(winChanceBps('goodsNotReceived', ['proofOfDelivery'], D)).toBe(7_000);
    expect(winChanceBps('goodsNotReceived', ['productDescription'], D)).toBe(1_000);
    expect(winChanceBps('duplicate', ['transactionRecords', 'refundRecords', 'cardholderCorrespondence'], D)).toBe(9_500);
  });

  it('wins a fraud chargeback with the 3-D Secure result', () => {
    expect(winChanceBps('fraud', ['threeDsResult'], D)).toBe(10_000);
    expect(winChanceBps('goodsNotReceived', ['threeDsResult'], D)).toBe(1_000);
  });

  it('is capped at 100%, and just under the cap is not rounded up', () => {
    const d = { ...D, baseWinBps: { ...D.baseWinBps, duplicate: 3_499 } };
    expect(winChanceBps('duplicate', ['transactionRecords'], d)).toBe(9_999);
    expect(winChanceBps('duplicate', ['transactionRecords', 'cardholderCorrespondence'], d)).toBe(10_000);
    expect(winChanceBps('duplicate', ['transactionRecords', 'refundRecords'], d)).toBe(10_000);
  });
});

describe('responding to a chargeback (R28)', () => {
  function arrived(t: Truth = { fraudulent: true }, p: Params = FIXED): GameState {
    return toOpen(approved(game(), t, p).state, 3, p);
  }

  it('accepts it: the amount and fee are lost, recovered from the merchant, and the outcome is recorded', () => {
    let s = tick(arrived(), 30_000, FIXED).state;
    const postings = s.ledger.postings.length;
    const out = apply(s, { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } });
    s = out.state;
    expect(out.events.filter((e) => e.type === 'chargebackAccepted')).toEqual([{ type: 'chargebackAccepted', chargebackId: 'cb-1', by: 'player' }]);
    const c = only(s);
    expect(c.status).toBe('accepted');
    expect(c.response).toEqual({ action: 'accept', by: 'player', day: 3, minute: 660, evidence: [], winBps: 0, resolveDay: null });
    expect(c.outcome).toEqual({ result: 'accepted', day: 3, minute: 660, text: 'accepted', heldBy: 'player', returnPostingId: null });
    // The only new posting is the recovery from the merchant (R31; tests/sim/recovery.test.ts).
    expect(s.ledger.postings).toHaveLength(postings + 1);
    expect(s.ledger.postings.at(-1)!.id).toBe(c.recovery!.postingId);
    expect(disputesQueue(s)).toEqual([]);
    s = toOpen(s, 20);
    expect(balance(s.ledger, 'cash')).toBe(START - 18_000 - FEE);
    expect(only(s).status).toBe('accepted');
  });

  it('fights it with evidence: the chance is set at the fight and the result comes on the resolve day’s open', () => {
    let s = arrived({ fraudulent: true, threeDs: 'authenticated' });
    const out = apply(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: ['cardholderCorrespondence', 'threeDsResult'] } });
    s = out.state;
    // Put in the panel's order, whatever order it was given in.
    expect(out.events.filter((e) => e.type === 'chargebackFought')).toEqual([
      { type: 'chargebackFought', chargebackId: 'cb-1', by: 'player', evidence: ['threeDsResult', 'cardholderCorrespondence'], winBps: 10_000, resolveDay: 5 },
    ]);
    expect(only(s)).toMatchObject({ status: 'fighting', outcome: null, response: { action: 'fight', by: 'player', day: 3, minute: 540, resolveDay: 5, winBps: 10_000 } });
    expect(disputesQueue(s)).toEqual([]);
    s = toJustBeforeCutoff(toOpen(s, 4));
    expect(only(s).status).toBe('fighting');
    expect(balance(s.ledger, 'cash')).toBe(START - 18_000 - FEE);
    const events: SimEvent[] = [];
    s = toOpen(s, 5, FIXED, events);
    const c = only(s);
    expect(c.status).toBe('won');
    expect(c.outcome).toEqual({ result: 'won', day: 5, minute: 540, text: 'won', heldBy: 'player', returnPostingId: expect.any(String) });
    expect(events.filter((e) => e.type === 'chargebackWon')).toEqual([{ type: 'chargebackWon', chargebackId: 'cb-1', amountReturned: 18_000, postingId: c.outcome!.returnPostingId }]);
    expect(s.ledger.postings.find((x) => x.id === c.outcome!.returnPostingId)!.lines).toEqual([
      { account: 'cash', amount: 18_000 },
      { account: 'chargebackLosses', amount: -18_000 },
    ]);
    // A win returns the amount but not the fee.
    expect(balance(s.ledger, 'cash')).toBe(START - FEE);
    expect(balance(s.ledger, 'chargebackLosses')).toBe(0);
    expect(balance(s.ledger, 'chargebackFees')).toBe(FEE);
    expect(trialBalance(s.ledger)).toBe(0n);
  });

  it('loses a fight whose evidence gives no chance, with nothing returned', () => {
    const zero = { threeDsResult: 0, proofOfDelivery: 0, productDescription: 0, transactionRecords: 0, refundRecords: 0, cardholderCorrespondence: 0 };
    const d = FIXED.disputes;
    const p = params({ ...d, baseWinBps: { ...d.baseWinBps, fraud: 0 }, answerBps: { ...d.answerBps, fraud: zero } });
    let s = arrived({ fraudulent: true }, p);
    s = apply(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: ['proofOfDelivery'] } }, p).state;
    const postings = s.ledger.postings.filter((x) => x.memo.startsWith('Chargeback')).length;
    const events: SimEvent[] = [];
    s = toOpen(s, 5, p, events);
    expect(only(s).status).toBe('lost');
    expect(only(s).outcome).toEqual({ result: 'lost', day: 5, minute: 540, text: 'lost', heldBy: 'player', returnPostingId: null });
    expect(events.filter((e) => e.type === 'chargebackLost')).toEqual([{ type: 'chargebackLost', chargebackId: 'cb-1' }]);
    expect(s.ledger.postings.filter((x) => x.memo.startsWith('Chargeback')).length).toBe(postings);
    expect(balance(s.ledger, 'cash')).toBe(START - 18_000 - FEE);
  });

  it('wins about as often as the chance says', () => {
    let wins = 0;
    const runs = 400;
    for (let i = 0; i < runs; i++) {
      const base = createInitialState(i, P);
      let s = toOpen(approved({ ...base, payments: { ...base.payments, scheduled: [], nextSeq: 1 } }, { fraudulent: true }).state, 3);
      s = apply(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: ['proofOfDelivery', 'cardholderCorrespondence'] } }).state;
      s = toOpen(s, 5);
      if (only(s).status === 'won') wins++;
    }
    // 35% of 400 is 140; the band is about four standard deviations wide.
    expect(wins).toBeGreaterThan(100);
    expect(wins).toBeLessThan(180);
  });

  it('refuses evidence the merchant cannot supply, none, a repeat, an unknown kind or a non-list', () => {
    const p = params({ ...FIXED.disputes, supplyBps: { ...NONE_SUPPLIED, proofOfDelivery: 10_000 } });
    const s = arrived({ fraudulent: true }, p);
    const fight = (evidence: unknown) => rejection(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: evidence as EvidenceKind[] } }, p);
    expect(fight(['threeDsResult'])).toBe('the merchant cannot supply 3-D Secure authentication result');
    expect(fight([])).toBe('a fight needs at least one piece of evidence');
    expect(fight(['proofOfDelivery', 'proofOfDelivery'])).toBe('Proof of delivery or collection is given twice');
    expect(fight(['bribe'])).toBe('evidence must be a list of evidence kinds');
    expect(fight([7])).toBe('evidence must be a list of evidence kinds');
    expect(fight('proofOfDelivery')).toBe('evidence must be a list of evidence kinds');
    expect(fight(Array(7).fill('proofOfDelivery'))).toBe('evidence must be a list of evidence kinds');
    expect(apply(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: ['proofOfDelivery'] } }, p).state.disputes.items[0].status).toBe('fighting');
  });

  it('takes as many pieces as there are kinds, and no more', () => {
    const s = arrived({ fraudulent: true, threeDs: 'authenticated' });
    const c = only(s);
    expect(parseEvidence([...c.available], c)).toEqual(c.available);
    expect(c.available).toHaveLength(6);
  });

  it('refuses a response to an unknown chargeback, a bad id, or one already answered', () => {
    let s = arrived();
    expect(rejection(s, { type: 'acceptChargeback', payload: { chargebackId: 'cb-9' } })).toBe('no chargeback cb-9');
    expect(rejection(s, { type: 'acceptChargeback', payload: { chargebackId: 7 as unknown as string } })).toBe('chargeback id must be text');
    expect(rejection(s, { type: 'acceptChargeback', payload: { chargebackId: '' } })).toBe('chargeback id must be 1 to 32 characters');
    expect(rejection(s, { type: 'acceptChargeback', payload: { chargebackId: 'c'.repeat(33) } })).toBe('chargeback id must be 1 to 32 characters');
    expect(rejection(s, { type: 'acceptChargeback', payload: { chargebackId: 'c'.repeat(32) } })).toBe(`no chargeback ${'c'.repeat(32)}`);
    expect(rejection(s, { type: 'acceptChargeback', payload: null as unknown as { chargebackId: string } })).toBe('chargeback id must be text');
    expect(rejection(s, { type: 'fightChargeback', payload: null as unknown as { chargebackId: string; evidence: EvidenceKind[] } })).toBe('chargeback id must be text');
    s = apply(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: ['proofOfDelivery'] } }).state;
    expect(rejection(s, { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } })).toBe('chargeback cb-1 has already been responded to');
    expect(rejection(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: ['refundRecords'] } })).toBe('chargeback cb-1 has already been responded to');
  });

  it('applies a repeated command id once (R21)', () => {
    const s = arrived();
    const accept: Command = { id: 'same', type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } };
    const once = applyCommand(s, accept, FIXED).state;
    const twice = applyCommand(once, accept, FIXED);
    expect(twice.state).toBe(once);
    expect(twice.events).toEqual([{ type: 'commandIgnored', id: 'same', reason: 'already applied' }]);
  });
});

describe('the evidence deadline (R28, R30)', () => {
  // Arrives on day 3; the deadline is the cutoff of day 3 + evidenceDays.
  const deadline = 3 + P.disputes.evidenceDays;
  const arrived = () => toOpen(approved(game(), { fraudulent: true }).state, 3);

  it('still takes a response just before the deadline day’s cutoff', () => {
    let s = toJustBeforeCutoff(toOpen(arrived(), deadline));
    expect(only(s).status).toBe('open');
    expect(responseError(s, 'cb-1')).toBeNull();
    s = apply(s, { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } }).state;
    expect(only(s).outcome).toMatchObject({ result: 'accepted', day: deadline, minute: 1019 });
  });

  it('is open through the cutoff before the deadline day, and lost by default at the deadline’s cutoff, naming who held it', () => {
    const events: SimEvent[] = [];
    let s = toOpen(arrived(), deadline, FIXED, events);
    expect(only(s).status).toBe('open');
    expect(events.filter((e) => e.type === 'chargebackLostByDefault')).toEqual([]);
    s = toOpen(s, deadline + 1, FIXED, events);
    const c = only(s);
    expect(c.status).toBe('lostByDefault');
    expect(c.response).toBeNull();
    expect(c.outcome).toEqual({ result: 'lostByDefault', day: deadline, minute: P.clock.cutoffMinute, text: LOST_BY_DEFAULT_TEXT, heldBy: 'player', returnPostingId: null });
    expect(LOST_BY_DEFAULT_TEXT).toBe('lost by default: deadline missed');
    expect(events.filter((e) => e.type === 'chargebackLostByDefault')).toEqual([{ type: 'chargebackLostByDefault', chargebackId: 'cb-1', heldBy: 'player', deadlineDay: deadline }]);
    expect(balance(s.ledger, 'cash')).toBe(START - 18_000 - FEE);
    expect(rejection(s, { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } })).toBe('chargeback cb-1 has already been responded to');
  });

  it('refuses a response once the deadline day has passed', () => {
    const s = arrived();
    const late = { ...s, clock: { day: deadline + 1, msIntoDay: 0 } };
    expect(responseError(late, 'cb-1')).toBe("chargeback cb-1's deadline has passed");
    expect(responseError({ ...s, clock: { day: deadline, msIntoDay: 0 } }, 'cb-1')).toBeNull();
  });

  it('does not lose by default a chargeback being fought', () => {
    const p = params({ ...FIXED.disputes, fightResolveDays: { min: 9, max: 9 } });
    let s = toOpen(approved(game(), { fraudulent: true }, p).state, 3, p);
    s = apply(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: ['proofOfDelivery'] } }, p).state;
    s = toOpen(s, deadline + 2, p);
    expect(only(s).status).toBe('fighting');
  });

  it('with no evidence days, is lost at the cutoff of the day it arrived', () => {
    const p = params({ ...FIXED.disputes, evidenceDays: 0 });
    let s = toOpen(approved(game(), { fraudulent: true }, p).state, 3, p);
    expect(only(s).deadlineDay).toBe(3);
    s = toOpen(s, 4, p);
    expect(only(s).outcome).toMatchObject({ result: 'lostByDefault', day: 3 });
  });
});

describe('the dispute parameters', () => {
  it('are sound by default, and the window fits inside the fixed reserve’s release', () => {
    expect(disputeParamsErrors(P.disputes)).toEqual([]);
    expect(P.disputes.fraudDelayDays.max).toBeLessThanOrEqual(P.disputes.windowDays);
    expect(P.disputes.nonFraudDelayDays.max).toBeLessThanOrEqual(P.disputes.windowDays);
    expect(P.disputes.windowDays).toBeLessThanOrEqual(P.reserves.fixedReleaseAfterDays);
  });

  it('refuse a delay that could land on the day of approval or after the window', () => {
    const d = P.disputes;
    expect(disputeParamsErrors({ ...d, fraudDelayDays: { min: 0, max: 3 } })).toEqual(['fraudDelayDays must lie from 1 to 12 business days']);
    expect(disputeParamsErrors({ ...d, nonFraudDelayDays: { min: 1, max: 13 } })).toEqual(['nonFraudDelayDays must lie from 1 to 12 business days']);
    expect(disputeParamsErrors({ ...d, nonFraudDelayDays: { min: 1, max: 12 } })).toEqual([]);
    expect(disputeParamsErrors({ ...d, fraudDelayDays: { min: 4, max: 3 } })).toEqual(['fraudDelayDays must be whole days with min <= max']);
    expect(disputeParamsErrors({ ...d, fraudDelayDays: { min: 3, max: 3 } })).toEqual([]);
    expect(disputeParamsErrors({ ...d, fightResolveDays: { min: 0, max: 3 } })).toEqual(['fightResolveDays must lie from 1 to 9007199254740991 business days']);
    expect(disputeParamsErrors({ ...d, windowDays: 0, fraudDelayDays: { min: 1, max: 1 }, nonFraudDelayDays: { min: 1, max: 1 } })).toEqual([
      'windowDays must be at least 1',
      'fraudDelayDays must lie from 1 to 0 business days',
      'nonFraudDelayDays must lie from 1 to 0 business days',
    ]);
  });

  it('refuse rates outside 0 to 100%, all-zero reason weights and a negative deadline', () => {
    const d = P.disputes;
    expect(disputeParamsErrors({ ...d, evidenceDays: 0 })).toEqual([]);
    expect(disputeParamsErrors({ ...d, windowDays: 1, fraudDelayDays: { min: 1, max: 1 }, nonFraudDelayDays: { min: 1, max: 1 } })).toEqual([]);
    expect(disputeParamsErrors({ ...d, fightResolveDays: { min: 1, max: 1 } })).toEqual([]);
    expect(disputeParamsErrors({ ...d, nonFraudReasonWeights: { ...d.nonFraudReasonWeights, duplicate: -1 } })).toEqual(['nonFraudReasonWeights must be whole, 0 or more, and not all 0']);
    expect(disputeParamsErrors({ ...d, nonFraudReasonWeights: { ...d.nonFraudReasonWeights, duplicate: 0 } })).toEqual([]);
    expect(disputeParamsErrors({ ...d, baseWinBps: { ...d.baseWinBps, duplicate: 0 } })).toEqual([]);
    expect(disputeParamsErrors({ ...d, evidenceDays: -1 })).toEqual(['evidenceDays must be 0 or more']);
    expect(disputeParamsErrors({ ...d, nonFraudReasonWeights: { goodsNotReceived: 0, notAsDescribed: 0, duplicate: 0, creditNotProcessed: 0 } })).toEqual([
      'nonFraudReasonWeights must be whole, 0 or more, and not all 0',
    ]);
    expect(disputeParamsErrors({ ...d, nonFraudReasonWeights: { goodsNotReceived: 0, notAsDescribed: 0, duplicate: 1, creditNotProcessed: 0 } })).toEqual([]);
    expect(disputeParamsErrors({ ...d, supplyBps: { ...d.supplyBps, refundRecords: 10_001 } })).toEqual(['supplyBps.refundRecords must be from 0 to 10000 basis points']);
    expect(disputeParamsErrors({ ...d, supplyBps: { ...d.supplyBps, refundRecords: 10_000 } })).toEqual([]);
    expect(disputeParamsErrors({ ...d, baseWinBps: { ...d.baseWinBps, duplicate: -1 } })).toEqual(['baseWinBps.duplicate must be from 0 to 10000 basis points']);
    expect(disputeParamsErrors({ ...d, answerBps: { ...d.answerBps, fraud: { ...d.answerBps.fraud, refundRecords: 1.5 } } })).toEqual(['answerBps.fraud.refundRecords must be from 0 to 10000 basis points']);
  });
});
