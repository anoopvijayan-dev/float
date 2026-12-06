// The recovery waterfall (R31, P4) and refunds (R26): a lost chargeback's amount and fee come from the
// merchant's unsettled funds first (its unpaid payouts, then what the next batch would pay), then from
// its reserve oldest hold first, and only the rest from your cash, with the split shown. A merchant
// refund goes back to the cardholder through the next settlement batch with no fee and no
// chargeback. P2 is checked on each scenario to the penny.
import { describe, expect, it } from 'vitest';
import { PARAMS, type DisputeParams, type Params } from '../../src/params/params.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import type { Chargeback } from '../../src/sim/disputes.ts';
import { balance, merchantAccount, trialBalance } from '../../src/sim/ledger.ts';
import type { Payment } from '../../src/sim/payments.ts';
import { REFUND_VS_CHARGEBACK_TEXT, createRefunds, makeRefund, refundParamsErrors, scheduleRefund } from '../../src/sim/refunds.ts';
import { holdRemaining, recoveryWaterfall, reserveHeld } from '../../src/sim/reserves.ts';
import { unsettledFunds } from '../../src/sim/settlement.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { disputesInputsChanged, disputesModel, recoveryText, refundsModel } from '../../src/ui/panels/disputes.ts';
import { settlementModel } from '../../src/ui/panels/settlement.ts';
import { withoutBank } from './steady.ts';

const P = withoutBank(PARAMS);
const DAY_MS = P.clock.realMsPerBusinessDay;
const FEE = P.payments.chargebackFeePence;
const START = P.money.startingCashPence;

function params(disputes: Partial<DisputeParams>, refundDays = { min: 1, max: 1 }): Params {
  return { ...P, disputes: { ...P.disputes, ...disputes }, refunds: { delayDays: refundDays } };
}

/** Fraud arrives 2 business days after approval; refunds come the next business day. */
const FIXED = params({ fraudDelayDays: { min: 2, max: 2 }, nonFraudDelayDays: { min: 3, max: 3 }, fightResolveDays: { min: 2, max: 2 } });

let ids = 0;
function apply(s: GameState, c: Omit<Command, 'id'>, p: Params = FIXED): { state: GameState; events: readonly SimEvent[] } {
  const out = applyCommand(s, { id: `r${++ids}`, ...c } as Command, p);
  const rejected = out.events.find((e) => e.type === 'commandRejected');
  if (rejected !== undefined) throw new Error(`rejected: ${JSON.stringify(rejected)}`);
  return out;
}

/** Day 1 with nothing scheduled. m2 (online electronics, 2.40%, rolling 10% reserve) refunds at `refundBps`. */
function game(refundBps = 0): GameState {
  const base = createInitialState(1, P);
  const merchants = base.merchants.map((m) => ({ ...m, profile: { ...m.profile, refundBps } }));
  return { ...base, merchants, payments: { ...base.payments, scheduled: [], nextSeq: 1 } };
}

function add(s: GameState, amount: number, truth: { fraudulent?: boolean; disputed?: boolean } = {}, merchantId = 'm2'): { state: GameState; id: string } {
  const template = createInitialState(1, P).payments.scheduled[0];
  const id = `pay-t${s.payments.nextSeq}`;
  const payment: Payment = {
    ...template,
    id,
    merchantId,
    status: 'pending',
    decision: null,
    capturePostingId: null,
    signals: { ...template.signals, amount, threeDs: 'notAuthenticated' },
    truth: { fraudulent: truth.fraudulent ?? false, disputed: truth.disputed ?? false },
  };
  return { state: { ...s, payments: { ...s.payments, items: [...s.payments.items, payment], nextSeq: s.payments.nextSeq + 1 } }, id };
}

function approve(s: GameState, amount: number, truth: { fraudulent?: boolean; disputed?: boolean } = {}, p: Params = FIXED): GameState {
  const made = add(s, amount, truth);
  return apply(made.state, { type: 'approvePayment', payload: { paymentId: made.id } }, p).state;
}

const settle = (s: GameState, p: Params = FIXED) => apply(s, { type: 'runSettlement', payload: {} }, p);

function toOpen(s: GameState, day: number, p: Params = FIXED, events: SimEvent[] = []): GameState {
  let current = s;
  while (current.clock.day < day) {
    const out = tick(current, DAY_MS - current.clock.msIntoDay, p);
    events.push(...out.events);
    current = out.state;
  }
  return current;
}

const cb = (s: GameState, id = 'cb-1'): Chargeback => s.disputes.items.find((c) => c.id === id)!;
const unsettledOwed = (s: GameState, m = 'm2') => 0 - balance(s.ledger, merchantAccount(m, 'unsettled'));

/**
 * P2 for one merchant, from the game's records: what was captured plus what your cash covered equals
 * what was paid to it (payouts and released reserve), its unsettled funds, its reserve still held,
 * the margin and interchange on its payments, and what went back to its cardholders (refunds, and
 * lost chargebacks with their fees).
 */
function p2(s: GameState, m = 'm2'): { left: number; right: number } {
  const captured = s.payments.items.filter((x) => x.merchantId === m && x.status === 'captured').reduce((a, x) => a + x.signals.amount, 0);
  const lost = s.disputes.items.filter((c) => c.merchantId === m && c.recovery !== null);
  const fromCash = lost.reduce((a, c) => a + c.recovery!.fromCash, 0);
  const lines = s.settlement.batches.flatMap((b) => b.merchants.filter((l) => l.merchantId === m).map((l) => ({ ...l, paid: b.paidDay !== null })));
  const payouts = lines.filter((l) => l.paid).reduce((a, l) => a + l.payout - l.recovered, 0);
  const released = s.reserves.holds.filter((h) => h.merchantId === m && h.releasedDay !== null).reduce((a, h) => a + holdRemaining(s.reserves, h), 0);
  const fees = lines.reduce((a, l) => a + l.margin + l.interchange, 0);
  const refunded = s.refunds.items.filter((r) => r.merchantId === m).reduce((a, r) => a + r.amount, 0);
  const returned = lost.reduce((a, c) => a + c.amount + c.fee, 0);
  return { left: captured + fromCash, right: payouts + released + unsettledOwed(s, m) + reserveHeld(s.ledger, m) + fees + refunded + returned };
}

describe('the waterfall split (R31, P4)', () => {
  it('takes unsettled funds first, then the reserve, and only the rest from cash', () => {
    expect(recoveryWaterfall(20_000, 25_000, 9_000)).toEqual({ fromUnsettled: 20_000, fromReserve: 0, fromCash: 0 });
    expect(recoveryWaterfall(20_000, 20_000, 9_000)).toEqual({ fromUnsettled: 20_000, fromReserve: 0, fromCash: 0 });
    expect(recoveryWaterfall(20_000, 19_999, 0)).toEqual({ fromUnsettled: 19_999, fromReserve: 0, fromCash: 1 });
    expect(recoveryWaterfall(20_000, 19_999, 1)).toEqual({ fromUnsettled: 19_999, fromReserve: 1, fromCash: 0 });
    expect(recoveryWaterfall(20_000, 19_999, 2)).toEqual({ fromUnsettled: 19_999, fromReserve: 1, fromCash: 0 });
    expect(recoveryWaterfall(20_000, 500, 700)).toEqual({ fromUnsettled: 500, fromReserve: 700, fromCash: 18_800 });
    expect(recoveryWaterfall(20_000, 0, 20_000)).toEqual({ fromUnsettled: 0, fromReserve: 20_000, fromCash: 0 });
    expect(recoveryWaterfall(20_000, 0, 19_999)).toEqual({ fromUnsettled: 0, fromReserve: 19_999, fromCash: 1 });
    expect(recoveryWaterfall(20_000, 0, 0)).toEqual({ fromUnsettled: 0, fromReserve: 0, fromCash: 20_000 });
    expect(recoveryWaterfall(0, 5, 5)).toEqual({ fromUnsettled: 0, fromReserve: 0, fromCash: 0 });
  });

  it('refuses amounts that are not whole pence, or below 0', () => {
    expect(() => recoveryWaterfall(-1, 0, 0)).toThrow('total must be a whole number of pence, 0 or more (got -1)');
    expect(() => recoveryWaterfall(1, -1, 0)).toThrow('unsettled must be');
    expect(() => recoveryWaterfall(1, 0, 0.5)).toThrow('reserve must be');
  });
});

describe('recovering from unsettled funds the next batch would pay (R31)', () => {
  // Day 1: a fraudulent £180.00 and a genuine £100.00 for m2, never settled. Day 3: the fraud chargeback arrives.
  const arrived = () => toOpen(approve(approve(game(), 18_000, { fraudulent: true }), 10_000), 3);

  it('counts what the next batch would pay before the reserve: captures less the service charge due on them', () => {
    const s = arrived();
    // £280.00 at 2.40% is £6.72, so £273.28 is there to recover from.
    expect(unsettledFunds(s, 'm2', FIXED)).toEqual({ payouts: 0, nextBatch: 27_328, total: 27_328 });
    expect(unsettledFunds(s, 'm1', FIXED)).toEqual({ payouts: 0, nextBatch: 0, total: 0 });
  });

  it('takes the whole loss from them when they cover it, moving it off the loss and fee accounts', () => {
    const out = apply(arrived(), { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } });
    const s = out.state;
    const c = cb(s);
    expect(c.recovery).toEqual({
      total: 20_000,
      fromUnsettled: 20_000,
      fromReserve: 0,
      fromCash: 0,
      fromPayouts: 0,
      fromNextBatch: 20_000,
      batchId: null,
      day: 3,
      minute: 540,
      postingId: expect.any(String),
    });
    expect(out.events.filter((e) => e.type === 'chargebackRecovered')).toEqual([
      { type: 'chargebackRecovered', chargebackId: 'cb-1', merchantId: 'm2', total: 20_000, fromUnsettled: 20_000, fromReserve: 0, fromCash: 0, postingId: c.recovery!.postingId },
    ]);
    const posting = s.ledger.postings.find((x) => x.id === c.recovery!.postingId)!;
    expect(posting.lines).toEqual([
      { account: 'merchant:m2:unsettled', amount: 20_000 },
      { account: 'chargebackLosses', amount: -18_000 },
      { account: 'chargebackFees', amount: -2_000 },
    ]);
    // Cash paid the whole at arrival; recovering from the merchant moves no cash, it pays the merchant less.
    expect(balance(s.ledger, 'cash')).toBe(START - 20_000);
    expect(balance(s.ledger, 'chargebackLosses')).toBe(0);
    expect(balance(s.ledger, 'chargebackFees')).toBe(0);
    expect(unsettledOwed(s)).toBe(8_000);
    expect(unsettledFunds(s, 'm2', FIXED)).toEqual({ payouts: 0, nextBatch: 7_328, total: 7_328 });
    expect(trialBalance(s.ledger)).toBe(0n);
    expect(p2(s)).toEqual({ left: 28_000, right: 28_000 });
  });

  it('nets the recovery from the next batch, which pays the rest after the reserve hold', () => {
    let s = apply(arrived(), { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } }).state;
    const out = settle(s);
    s = out.state;
    const line = s.settlement.batches[0].merchants.find((l) => l.merchantId === 'm2')!;
    // £280.00 − £200.00 recovered − £6.72 = £73.28; 10% of it, £7.328, holds £7.33; £65.95 is paid.
    expect(line).toMatchObject({ captures: 2, gross: 28_000, msc: 672, interchange: 252, refunds: 0, recoveries: 20_000, carried: 0, reserveHold: 733, payout: 6_595, recovered: 0 });
    expect(cb(s).recovery!.batchId).toBe('batch-1');
    expect(out.events).toContainEqual({ type: 'settlementRan', batchId: 'batch-1', day: 3, payoutDay: 4, captures: 2, payout: 6_595, margin: 420 });
    s = toOpen(s, 4);
    expect(unsettledOwed(s)).toBe(0);
    expect(balance(s.ledger, 'cash')).toBe(START - 20_000 + 28_000 - 252 - 6_595);
    // A second run nets nothing again.
    s = toOpen(approve(s, 1_000, {}, FIXED), 5);
    s = settle(s).state;
    expect(s.settlement.batches[1].merchants[0]).toMatchObject({ gross: 1_000, recoveries: 0, carried: 0 });
    expect(p2(s)).toEqual({ left: 29_000, right: 29_000 });
  });

  it('recovers a lost fight at the open, and a chargeback lost by default at the cutoff, the same way', () => {
    const zero = { threeDsResult: 0, proofOfDelivery: 0, productDescription: 0, transactionRecords: 0, refundRecords: 0, cardholderCorrespondence: 0 };
    const lose = params({ ...FIXED.disputes, baseWinBps: { ...P.disputes.baseWinBps, fraud: 0 }, answerBps: { ...P.disputes.answerBps, fraud: zero }, supplyBps: { ...P.disputes.supplyBps, proofOfDelivery: 10_000 } });
    let s = toOpen(approve(approve(game(), 18_000, { fraudulent: true }, lose), 10_000, {}, lose), 3, lose);
    s = apply(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: ['proofOfDelivery'] } }, lose).state;
    const events: SimEvent[] = [];
    s = toOpen(s, 5, lose, events);
    expect(cb(s).status).toBe('lost');
    expect(cb(s).recovery).toMatchObject({ fromUnsettled: 20_000, fromReserve: 0, fromCash: 0, day: 5, minute: 540 });
    expect(events.filter((e) => e.type === 'chargebackRecovered')).toHaveLength(1);

    let d = toOpen(approve(approve(game(), 18_000, { fraudulent: true }), 1_000), 3);
    const deadline = cb(d).deadlineDay;
    d = toOpen(d, deadline + 1);
    // Nothing was settled: £190.00 captured less 2.40% (£4.56) is all there is, so £185.44 comes from
    // unsettled funds (the whole £180.00 loss, then £5.44 of the fee) and £14.56 of the fee from cash.
    expect(cb(d).status).toBe('lostByDefault');
    expect(cb(d).recovery).toMatchObject({ total: 20_000, fromUnsettled: 18_544, fromReserve: 0, fromCash: 1_456, day: deadline, minute: P.clock.cutoffMinute });
    expect(balance(d.ledger, 'chargebackLosses')).toBe(0);
    expect(balance(d.ledger, 'chargebackFees')).toBe(1_456);
    expect(unsettledFunds(d, 'm2', FIXED).total).toBe(0);
    expect(p2(d)).toEqual({ left: 19_000 + 1_456, right: 19_000 + 1_456 });
  });

  it('takes nothing and posts nothing when the merchant has nothing: the whole stays out of cash', () => {
    // m2 holds no reserve and was paid out in full; m1's capture is not m2's money, so it cannot be reached.
    let z: GameState = { ...game(), merchants: game().merchants.map((m) => (m.id === 'm2' ? { ...m, reserve: { kind: 'rolling' as const, bps: 0 } } : m)) };
    z = toOpen(settle(approve(z, 18_000, { fraudulent: true })).state, 3);
    const made = add(z, 5_000, {}, 'm1');
    z = apply(made.state, { type: 'approvePayment', payload: { paymentId: made.id } }).state;
    const postings = z.ledger.postings.length;
    const out = apply(z, { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } });
    expect(cb(out.state).recovery).toMatchObject({ total: 20_000, fromUnsettled: 0, fromReserve: 0, fromCash: 20_000, postingId: null });
    expect(out.state.ledger.postings).toHaveLength(postings);
    expect(unsettledOwed(out.state, 'm1')).toBe(5_000);
    expect(p2(out.state)).toEqual({ left: 38_000, right: 38_000 });
    expect(p2(out.state, 'm1')).toEqual({ left: 5_000, right: 5_000 });
  });
});

describe('recovering from unpaid payouts, then the next batch, then the reserve, then cash (R31, P4, P5)', () => {
  // Day 1: fraud £180.00, settled: £4.32 charge, £175.68 before reserve, hold £17.57 (hold-1), payout £158.11 on day 2.
  // Day 3: the chargeback arrives. A genuine £100.00 is settled: £2.40 charge, £97.60, hold £9.76 (hold-2), payout £87.84 due day 4.
  // Then £50.00 more is captured: the next batch would pay £50.00 − £1.20 = £48.80 of it.
  function scene(): GameState {
    let s = settle(approve(game(), 18_000, { fraudulent: true })).state;
    s = toOpen(s, 3);
    s = settle(approve(s, 10_000)).state;
    return approve(s, 5_000);
  }

  it('sets up the funds the waterfall sees', () => {
    const s = scene();
    expect(s.reserves.holds.map((h) => [h.id, h.amount])).toEqual([
      ['hold-1', 1_757],
      ['hold-2', 976],
    ]);
    expect(s.settlement.batches[1].merchants[0]).toMatchObject({ payout: 8_784, recovered: 0 });
    expect(unsettledFunds(s, 'm2', FIXED)).toEqual({ payouts: 8_784, nextBatch: 4_880, total: 13_664 });
    expect(reserveHeld(s.ledger, 'm2')).toBe(2_733);
  });

  it('splits £200.00 as £136.64 unsettled, £27.33 reserve and £36.03 cash, and shows the split', () => {
    const out = apply(scene(), { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } });
    const s = out.state;
    expect(cb(s).recovery).toMatchObject({ total: 20_000, fromUnsettled: 13_664, fromReserve: 2_733, fromCash: 3_603, fromPayouts: 8_784, fromNextBatch: 4_880, batchId: null });
    const posting = s.ledger.postings.find((x) => x.id === cb(s).recovery!.postingId)!;
    expect(posting.lines).toEqual([
      { account: 'merchant:m2:unsettled', amount: 13_664 },
      { account: 'merchant:m2:reserve', amount: 2_733 },
      { account: 'chargebackLosses', amount: -16_397 },
    ]);
    // What is left on the loss account is exactly the cash part.
    expect(balance(s.ledger, 'chargebackLosses') + balance(s.ledger, 'chargebackFees')).toBe(3_603);
    // Oldest hold first, both used up.
    expect(s.reserves.uses).toEqual([
      { holdId: 'hold-1', merchantId: 'm2', chargebackId: 'cb-1', amount: 1_757, day: 3 },
      { holdId: 'hold-2', merchantId: 'm2', chargebackId: 'cb-1', amount: 976, day: 3 },
    ]);
    expect(s.settlement.batches[1].merchants[0].recovered).toBe(8_784);
    expect(reserveHeld(s.ledger, 'm2')).toBe(0);
    expect(unsettledFunds(s, 'm2', FIXED).total).toBe(0);
    const shop = s.merchants[1].name;
    expect(recoveryText(cb(s), shop)).toBe(`£200.00 lost: £136.64 recovered from ${shop}’s unsettled funds, £27.33 from its reserve, £36.03 from your cash.`);
    expect(disputesModel(s, FIXED).resolved[0]).toBe(
      `cb-1, £180.00 at ${shop} (Fraud: the cardholder says they did not make it): accepted by you on Day 3 · 09:00. £200.00 lost: £136.64 recovered from ${shop}’s unsettled funds, £27.33 from its reserve, £36.03 from your cash.`,
    );
    expect(trialBalance(s.ledger)).toBe(0n);
    expect(p2(s)).toEqual({ left: 33_000 + 3_603, right: 33_000 + 3_603 });
  });

  it('pays nothing of the recovered payout, nets the rest from the next batch, and never releases used-up holds', () => {
    let s = apply(scene(), { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } }).state;
    const events: SimEvent[] = [];
    s = toOpen(s, 4, FIXED, events);
    expect(events.filter((e) => e.type === 'payoutPaid')).toEqual([]);
    expect(s.settlement.batches[1].paidDay).toBe(4);
    s = settle(s).state;
    expect(s.settlement.batches[2].merchants[0]).toMatchObject({ gross: 5_000, msc: 120, recoveries: 4_880, carried: 0, reserveHold: 0, payout: 0 });
    expect(unsettledOwed(s)).toBe(0);
    const later: SimEvent[] = [];
    s = toOpen(s, 20, FIXED, later);
    expect(later.filter((e) => e.type === 'reserveReleased')).toEqual([]);
    expect(s.reserves.holds.map((h) => h.releasedDay)).toEqual([null, null]);
    expect(p2(s)).toEqual({ left: 36_603, right: 36_603 });
  });

  it('takes from a payout only what the recovery needs, and pays the rest on the payout day', () => {
    // Without the £50.00 capture and with a 0% reserve, a £200.00 recovery against a £976.00 payout leaves £776.00 to pay.
    let s: GameState = { ...game(), merchants: game().merchants.map((m) => (m.id === 'm2' ? { ...m, reserve: { kind: 'rolling' as const, bps: 0 } } : m)) };
    s = toOpen(settle(approve(s, 18_000, { fraudulent: true })).state, 3);
    s = settle(approve(s, 100_000)).state;
    expect(s.settlement.batches[1].merchants[0].payout).toBe(97_600);
    s = apply(s, { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } }).state;
    expect(cb(s).recovery).toMatchObject({ fromUnsettled: 20_000, fromPayouts: 20_000, fromNextBatch: 0, fromReserve: 0, fromCash: 0 });
    expect(unsettledFunds(s, 'm2', FIXED)).toEqual({ payouts: 77_600, nextBatch: 0, total: 77_600 });
    const events: SimEvent[] = [];
    s = toOpen(s, 4, FIXED, events);
    expect(events.filter((e) => e.type === 'payoutPaid').map((e) => e.type === 'payoutPaid' && e.amount)).toEqual([77_600]);
    expect(unsettledOwed(s)).toBe(0);
    expect(p2(s)).toEqual({ left: 118_000, right: 118_000 });
  });

  it('releases what is left of a hold partly used, once, on its day', () => {
    // £180.00 fraud and £2,000.00 genuine settled together: £52.32 charge, hold £2,127.68 → £212.77.
    let s = settle(approve(approve(game(), 18_000, { fraudulent: true }), 200_000)).state;
    expect(s.reserves.holds.map((h) => h.amount)).toEqual([21_277]);
    s = toOpen(s, 3);
    s = apply(s, { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } }).state;
    expect(cb(s).recovery).toMatchObject({ fromUnsettled: 0, fromReserve: 20_000, fromCash: 0 });
    expect(holdRemaining(s.reserves, s.reserves.holds[0])).toBe(1_277);
    const before: SimEvent[] = [];
    s = toOpen(s, 9, FIXED, before);
    expect(before.filter((e) => e.type === 'reserveReleased')).toEqual([]);
    const on: SimEvent[] = [];
    s = toOpen(s, 10, FIXED, on);
    expect(on.filter((e) => e.type === 'reserveReleased').map((e) => e.type === 'reserveReleased' && [e.holdId, e.amount])).toEqual([['hold-1', 1_277]]);
    const after: SimEvent[] = [];
    s = toOpen(s, 25, FIXED, after);
    expect(after.filter((e) => e.type === 'reserveReleased')).toEqual([]);
    expect(reserveHeld(s.ledger, 'm2')).toBe(0);
    expect(p2(s)).toEqual({ left: 218_000, right: 218_000 });
  });

  it('never recovers a chargeback that was won: its fee stays yours', () => {
    let s = toOpen(approve(game(), 18_000, { fraudulent: true }), 3);
    s = { ...s, disputes: { ...s.disputes, items: s.disputes.items.map((c) => ({ ...c, available: ['transactionRecords'] as const })) } } as GameState;
    const win = params({ ...FIXED.disputes, baseWinBps: { ...P.disputes.baseWinBps, fraud: 10_000 } });
    s = apply(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: ['transactionRecords'] } }, win).state;
    s = toOpen(s, 5, win);
    expect(cb(s).status).toBe('won');
    expect(cb(s).recovery).toBeNull();
    expect(unsettledOwed(s)).toBe(18_000);
    expect(balance(s.ledger, 'chargebackFees')).toBe(FEE);
  });
});

describe('refunds (R26, P11)', () => {
  it('schedules a refund only for a genuine, undisputed payment, at its merchant’s rate, on a day after approval', () => {
    const always = game(10_000);
    const p = params({}, { min: 2, max: 2 });
    expect(approve(always, 1_000, {}, p).refunds.scheduled).toEqual([{ paymentId: 'pay-t1', approvedDay: 1, refundDay: 3 }]);
    expect(approve(always, 1_000, { fraudulent: true }, p).refunds.scheduled).toEqual([]);
    expect(approve(always, 1_000, { disputed: true }, p).refunds.scheduled).toEqual([]);
    expect(approve(game(0), 1_000, {}, p).refunds.scheduled).toEqual([]);
    // At 1 bps below always, the draw still sometimes says no; at 1 bps it rarely says yes.
    let yes = 0;
    for (let seed = 0; seed < 400; seed++) {
      const s = { ...game(5_000), refunds: createRefunds(seed) };
      if (approve(s, 1_000, {}, p).refunds.scheduled.length === 1) yes++;
    }
    expect(yes).toBeGreaterThan(150);
    expect(yes).toBeLessThan(250);
  });

  it('refuses refund delays that could land on the day of approval', () => {
    expect(refundParamsErrors(P.refunds)).toEqual([]);
    expect(refundParamsErrors({ delayDays: { min: 1, max: 1 } })).toEqual([]);
    expect(refundParamsErrors({ delayDays: { min: 0, max: 3 } })).toEqual(['delayDays must start at 1 business day or later']);
    expect(refundParamsErrors({ delayDays: { min: 3, max: 2 } })).toEqual(['delayDays must be whole days with min <= max']);
    expect(refundParamsErrors({ delayDays: { min: 1.5, max: 2 } })).toEqual(['delayDays must be whole days with min <= max']);
  });

  it('takes the refund from the merchant’s unsettled funds at the open of its day, with no fee and no chargeback', () => {
    const events: SimEvent[] = [];
    let s = approve(game(10_000), 10_000);
    s = settle(s).state;
    s = toOpen(s, 2, FIXED, events);
    const made = events.filter((e) => e.type === 'refundMade');
    expect(made).toEqual([{ type: 'refundMade', refundId: 'refund-1', paymentId: 'pay-t1', merchantId: 'm2', amount: 10_000, postingId: expect.any(String) }]);
    const posting = s.ledger.postings.find((x) => made[0].type === 'refundMade' && x.id === made[0].postingId)!;
    expect(posting).toMatchObject({ day: 2, minute: 540 });
    expect(posting.lines).toEqual([
      { account: 'merchant:m2:unsettled', amount: 10_000 },
      { account: 'networkSettlement', amount: -10_000 },
    ]);
    expect(s.refunds.items).toEqual([{ id: 'refund-1', paymentId: 'pay-t1', merchantId: 'm2', amount: 10_000, day: 2, minute: 540, postingId: posting.id, batchId: null }]);
    expect(s.refunds.scheduled).toEqual([]);
    // No chargeback, no fee, nothing the chargeback ratio counts.
    expect(s.disputes.items).toEqual([]);
    expect(s.disputes.scheduled).toEqual([]);
    expect(balance(s.ledger, 'chargebackFees')).toBe(0);
    expect(balance(s.ledger, 'chargebackLosses')).toBe(0);
  });

  it('returns it to the cardholder through the next batch: the network nets it and the merchant’s payout is less', () => {
    // Day 1: £100.00 settled and paid out on day 2. Day 2: it is refunded; a genuine £300.00 is captured and settled.
    let s = settle(approve(game(10_000), 10_000)).state;
    s = toOpen(s, 2);
    const cashBefore = balance(s.ledger, 'cash');
    s = approve(s, 30_000);
    const out = settle(s);
    s = out.state;
    const line = s.settlement.batches[1].merchants[0];
    // £300.00 − £100.00 refunded − £7.20 = £192.80; 10% holds £19.28; £173.52 is paid.
    expect(line).toMatchObject({ captures: 1, gross: 30_000, msc: 720, interchange: 270, margin: 450, refunds: 10_000, recoveries: 0, carried: 0, reserveHold: 1_928, payout: 17_352 });
    const posting = s.ledger.postings.find((x) => x.id === line.postingId)!;
    expect(posting.memo).toBe(`Settlement batch-2: ${s.merchants[1].name}, 1 capture, 1 refund netted`);
    expect(posting.lines).toEqual([
      { account: 'networkSettlement', amount: -20_000 },
      { account: 'cash', amount: 19_730 },
      { account: 'merchant:m2:unsettled', amount: 720 },
      { account: 'margin', amount: -450 },
    ]);
    expect(balance(s.ledger, 'cash')).toBe(cashBefore + 19_730);
    expect(balance(s.ledger, 'networkSettlement')).toBe(0);
    expect(s.refunds.items[0].batchId).toBe('batch-2');
    expect(out.events).toContainEqual({ type: 'settlementRan', batchId: 'batch-2', day: 2, payoutDay: 3, captures: 1, payout: 17_352, margin: 450 });
    expect(p2(s)).toEqual({ left: 40_000, right: 40_000 });
  });

  it('pays nothing when refunds come to more than the captures, and carries what the merchant owes into the next batch', () => {
    // Day 1 £100.00 is never settled that day; it is refunded on day 2, when the batch nets it against itself.
    let s = toOpen(approve(game(10_000), 10_000), 2);
    s = settle(s).state;
    const line = s.settlement.batches[0].merchants[0];
    // £100.00 − £100.00 − £2.40: nothing to hold or pay, and the merchant owes the £2.40 service charge.
    expect(line).toMatchObject({ gross: 10_000, msc: 240, refunds: 10_000, carried: 0, reserveHold: 0, payout: 0 });
    expect(s.ledger.postings.find((x) => x.id === line.postingId)!.lines).toEqual([
      { account: 'cash', amount: -90 },
      { account: 'merchant:m2:unsettled', amount: 240 },
      { account: 'margin', amount: -150 },
    ]);
    expect(unsettledOwed(s)).toBe(-240);
    expect(unsettledFunds(s, 'm2', FIXED).total).toBe(0);
    s = toOpen(s, 3);
    // The next batch takes the £2.40 owed first: £50.00 − £1.20 − £2.40 = £46.40, 10% holds £4.64.
    s = approve({ ...s, merchants: s.merchants.map((m) => ({ ...m, profile: { ...m.profile, refundBps: 0 } })) }, 5_000);
    s = settle(s).state;
    expect(s.settlement.batches[1].merchants[0]).toMatchObject({ gross: 5_000, msc: 120, refunds: 0, recoveries: 0, carried: -240, reserveHold: 464, payout: 4_176 });
    expect(p2(s)).toEqual({ left: 15_000, right: 15_000 });
  });

  it('settles a refund on its own: the network takes it back from cash, nothing is paid, and no one is paid late', () => {
    // Day 1: £100.00 settled and paid on day 2. Day 2: refunded, with nothing else captured.
    let s = settle(approve(game(10_000), 10_000)).state;
    s = toOpen(s, 2);
    const preview = settlementModel(s, FIXED).waiting;
    expect(preview).toHaveLength(1);
    expect(preview[0].fields).toContainEqual({ label: 'Refunds back to cardholders (no fee)', value: '£100.00' });
    expect(preview[0].fields.map((f) => f.label)).not.toContain('Chargeback recoveries');
    // A missed cutoff with only a refund waiting delays no payout and costs no satisfaction.
    const events: SimEvent[] = [];
    const missed = toOpen(s, 3, FIXED, events);
    expect(events.filter((e) => e.type === 'payoutsDelayed' || e.type === 'merchantSatisfactionChanged')).toEqual([]);
    expect(missed.merchants[1].satisfaction).toBe(s.merchants[1].satisfaction);
    s = settle(s).state;
    const line = s.settlement.batches[1].merchants[0];
    expect(line).toMatchObject({ merchantId: 'm2', captures: 0, gross: 0, msc: 0, refunds: 10_000, carried: 0, reserveHold: 0, payout: 0 });
    expect(s.ledger.postings.find((x) => x.id === line.postingId)!.lines).toEqual([
      { account: 'networkSettlement', amount: 10_000 },
      { account: 'cash', amount: -10_000 },
    ]);
    expect(balance(s.ledger, 'networkSettlement')).toBe(0);
    // The merchant was paid for that payment on day 2, so it now owes the £100.00, carried into its next batch.
    expect(unsettledOwed(s)).toBe(-10_000);
    expect(unsettledFunds(s, 'm2', FIXED).total).toBe(0);
    expect(p2(s)).toEqual({ left: 10_000, right: 10_000 });
  });

  it('shows chargeback recoveries in the settlement preview, and redraws the disputes panel when refunds change', () => {
    const s = apply(toOpen(approve(approve(game(), 18_000, { fraudulent: true }), 10_000), 3), { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } }).state;
    expect(settlementModel(s, FIXED).waiting[0].fields).toContainEqual({ label: 'Chargeback recoveries', value: '£200.00' });
    expect(disputesInputsChanged(s, s)).toBe(false);
    expect(disputesInputsChanged(s, { ...s, refunds: { ...s.refunds } })).toBe(true);
  });

  it('refuses to refund a payment twice, one already charged back, or one not captured', () => {
    let s = approve(game(), 10_000);
    const payment = s.payments.items[0];
    const at = { day: 1, minute: 600 };
    s = makeRefund(s, payment, at, []);
    expect(() => makeRefund(s, payment, at, [])).toThrow('payment pay-t1 is already refunded');
    let c = toOpen(approve(game(), 18_000, { fraudulent: true }), 3);
    expect(() => makeRefund(c, c.payments.items[0], at, [])).toThrow('payment pay-t1 is already charged back');
    c = add(game(), 1_000).state;
    expect(() => makeRefund(c, c.payments.items[0], at, [])).toThrow('payment pay-t1 is not captured');
    expect(() => scheduleRefund(c, c.payments.items[0], P)).toThrow('payment pay-t1 is not captured');
  });

  it('explains how a refund differs from a chargeback, and lists each refund with where its money went', () => {
    expect(REFUND_VS_CHARGEBACK_TEXT).toContain('no chargeback fee');
    expect(REFUND_VS_CHARGEBACK_TEXT).toContain('does not count towards your chargeback ratio');
    expect(REFUND_VS_CHARGEBACK_TEXT).toContain('next settlement batch');
    expect(REFUND_VS_CHARGEBACK_TEXT).toContain('A chargeback is the cardholder’s bank taking the money back: it costs a fee, counts towards the ratio');
    let s = toOpen(approve(game(10_000), 10_000), 2);
    const shop = s.merchants[1].name;
    expect(refundsModel(s)).toEqual({
      explanation: REFUND_VS_CHARGEBACK_TEXT,
      items: [`refund-1: £100.00 of pay-t1 refunded by ${shop} on Day 2 · 09:00; it goes back to the cardholder in the next settlement batch. No chargeback fee, and not counted in the chargeback ratio.`],
    });
    s = settle(s).state;
    expect(refundsModel(s).items).toEqual([`refund-1: £100.00 of pay-t1 refunded by ${shop} on Day 2 · 09:00; it went back to the cardholder in batch-1. No chargeback fee, and not counted in the chargeback ratio.`]);
    expect(refundsModel(game()).items).toEqual([]);
  });
});
