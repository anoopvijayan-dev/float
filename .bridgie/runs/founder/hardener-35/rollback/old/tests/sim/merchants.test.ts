// Merchant failure (R32, P4) and churn (R43). A merchant fails at its hidden failure rate: its
// payments and payouts stop, its reserve is kept, and chargebacks keep arriving on its past payments,
// recovered from its withheld funds, then its reserve, and only then from your cash. A merchant whose
// satisfaction falls below the threshold leaves: it is still paid what it is owed, its reserve is
// released after the hold period, and chargebacks keep arriving while their windows are open.
import { describe, expect, it } from 'vitest';
import { PARAMS, type DisputeParams, type Params } from '../../src/params/params.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import { balance, merchantAccount, trialBalance } from '../../src/sim/ledger.ts';
import { startMerchantsDay, type Merchant } from '../../src/sim/merchants.ts';
import { withdrawPayments, type Payment } from '../../src/sim/payments.ts';
import { reserveHeld } from '../../src/sim/reserves.ts';
import { settlementPreview, unsettledFunds } from '../../src/sim/settlement.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { formatMoney } from '../../src/ui/format.ts';
import { merchantCards } from '../../src/ui/panels/merchants.ts';
import { settlementModel } from '../../src/ui/panels/settlement.ts';
import { withoutBank } from './steady.ts';

const P = withoutBank(PARAMS);
const DAY_MS = P.clock.realMsPerBusinessDay;
const THRESHOLD = P.merchants.leaveBelowSatisfaction;
const FAILED_RELEASE = P.reserves.failedReleaseAfterDays;

function params(disputes: Partial<DisputeParams>): Params {
  return { ...P, disputes: { ...P.disputes, ...disputes }, refunds: { delayDays: { min: 1, max: 1 } } };
}

/** Fraud arrives 2 business days after approval; refunds come the next business day. */
const FIXED = params({ fraudDelayDays: { min: 2, max: 2 }, nonFraudDelayDays: { min: 3, max: 3 } });

let ids = 0;
function apply(s: GameState, c: Omit<Command, 'id'>, p: Params = FIXED): { state: GameState; events: readonly SimEvent[] } {
  const out = applyCommand(s, { id: `m${++ids}`, ...c } as Command, p);
  const rejected = out.events.find((e) => e.type === 'commandRejected');
  if (rejected !== undefined) throw new Error(`rejected: ${JSON.stringify(rejected)}`);
  return out;
}

type Override = Partial<Pick<Merchant, 'satisfaction' | 'firstPaymentDay'>> & { failureBps?: number; refundBps?: number };

/**
 * Day 1 with nothing scheduled. m1 is the café (fixed reserve up to £250, 20% of each payout), m2
 * the online electronics shop (2.40%, rolling 10% for 9 business days). No merchant fails unless told to.
 */
function game(over: { m1?: Override; m2?: Override } = {}): GameState {
  const base = createInitialState(1, P);
  const merchants = base.merchants.map((m) => {
    const o: Override = (m.id === 'm1' ? over.m1 : over.m2) ?? {};
    return {
      ...m,
      satisfaction: o.satisfaction ?? m.satisfaction,
      firstPaymentDay: o.firstPaymentDay ?? m.firstPaymentDay,
      profile: { ...m.profile, failureBps: o.failureBps ?? 0, refundBps: o.refundBps ?? 0 },
    };
  });
  return { ...base, merchants, payments: { ...base.payments, scheduled: [], nextSeq: 1 } };
}

function add(s: GameState, amount: number, merchantId: string, truth: { fraudulent?: boolean; disputed?: boolean } = {}): { state: GameState; id: string } {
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

function approve(s: GameState, amount: number, merchantId: string, truth: { fraudulent?: boolean; disputed?: boolean } = {}, p: Params = FIXED): GameState {
  const made = add(s, amount, merchantId, truth);
  return apply(made.state, { type: 'approvePayment', payload: { paymentId: made.id } }, p).state;
}

const settle = (s: GameState, p: Params = FIXED) => apply(s, { type: 'runSettlement', payload: {} }, p);

/** Plays to the open of `day`, answering nothing and declining every payment that arrives. */
function toOpen(s: GameState, day: number, events: SimEvent[] = [], p: Params = FIXED): GameState {
  let current = s;
  while (current.clock.day < day) {
    const out = tick(current, DAY_MS - current.clock.msIntoDay, p);
    events.push(...out.events);
    current = out.state;
  }
  return current;
}

const merchant = (s: GameState, id: string) => s.merchants.find((m) => m.id === id)!;
const owed = (s: GameState, m: string) => 0 - balance(s.ledger, merchantAccount(m, 'unsettled'));
const of = <T extends SimEvent['type']>(events: readonly SimEvent[], type: T) => events.filter((e): e is Extract<SimEvent, { type: T }> => e.type === type);

describe('merchant failure at its hidden failure rate (R32)', () => {
  it('fails a merchant whose failure rate is 100% at the next open, and leaves one at 0% trading', () => {
    const events: SimEvent[] = [];
    const s = toOpen(game({ m2: { failureBps: 10_000 } }), 2, events);
    expect(merchant(s, 'm2')).toMatchObject({ status: 'failed', failedDay: 2, leftDay: null });
    expect(merchant(s, 'm1')).toMatchObject({ status: 'active', failedDay: null });
    expect(of(events, 'merchantFailed')).toEqual([{ type: 'merchantFailed', merchantId: 'm2', day: 2, withheld: 0, reserveHeld: 0, reserveReleaseDay: 2 + FAILED_RELEASE }]);
    // A merchant at 0% never fails.
    const later = toOpen(s, 30);
    expect(merchant(later, 'm1').status).toBe('active');
    expect(merchant(later, 'm2')).toMatchObject({ status: 'failed', failedDay: 2 });
  });

  it('fails merchants at their rate: about half the merchant-days at 50%', () => {
    let failed = 0;
    const runs = 400;
    for (let seed = 0; seed < runs; seed++) {
      const base = createInitialState(seed, P);
      const s = { ...base, merchants: base.merchants.map((m) => ({ ...m, profile: { ...m.profile, failureBps: 5_000 } })) };
      const out = startMerchantsDay(s, 2, P);
      failed += out.state.merchants.filter((m) => m.status === 'failed').length;
    }
    // 800 merchant-days at 50%: 4 standard deviations is about ±57.
    expect(failed).toBeGreaterThan(400 - 60);
    expect(failed).toBeLessThan(400 + 60);
  });

  it('draws from its own stream, so the same state always fails the same merchants', () => {
    const base = createInitialState(7, P);
    const s = { ...base, merchants: base.merchants.map((m) => ({ ...m, profile: { ...m.profile, failureBps: 5_000 } })) };
    const a = startMerchantsDay(s, 2, P);
    const b = startMerchantsDay(s, 2, P);
    expect(a).toEqual(b);
    expect(a.state.merchantRng).not.toEqual(s.merchantRng);
    expect(a.state.rng).toBe(s.rng);
  });

  it('only fails a merchant once it has started trading, and never one that has left', () => {
    let s = game({ m1: { failureBps: 10_000, firstPaymentDay: 4 } });
    s = toOpen(s, 3);
    expect(merchant(s, 'm1').status).toBe('active');
    s = toOpen(s, 4);
    expect(merchant(s, 'm1')).toMatchObject({ status: 'failed', failedDay: 4 });
    const left = toOpen(game({ m1: { satisfaction: THRESHOLD - 1 } }), 2);
    const leftThenRisky = { ...left, merchants: left.merchants.map((m) => (m.id === 'm1' ? { ...m, profile: { ...m.profile, failureBps: 10_000 } } : m)) };
    const after = toOpen(leftThenRisky, 6);
    expect(merchant(after, 'm1')).toMatchObject({ status: 'left', leftDay: 2, failedDay: null });
  });

  it('fails rather than leaves a merchant that both fails and is below the threshold', () => {
    const events: SimEvent[] = [];
    const s = toOpen(game({ m2: { failureBps: 10_000, satisfaction: 0 } }), 2, events);
    expect(merchant(s, 'm2')).toMatchObject({ status: 'failed', failedDay: 2, leftDay: null });
    expect(of(events, 'merchantLeft')).toEqual([]);
  });

  it('withdraws its payments still waiting in the queue when it fails or leaves, at no cost to satisfaction', () => {
    for (const over of [{ m2: { failureBps: 10_000 } }, { m2: { satisfaction: THRESHOLD - 1 } }]) {
      let s = game(over);
      const waiting = add(s, 4_000, 'm2');
      const held = add(waiting.state, 5_000, 'm2');
      s = apply(held.state, { type: 'holdPayment', payload: { paymentId: held.id } }).state;
      const other = add(s, 6_000, 'm1');
      s = other.state;
      const events: SimEvent[] = [];
      // Day 1's cutoff abandons the held one; the undecided one waits into day 2, when m2 stops.
      s = toOpen(s, 2, events);
      expect(s.payments.items.find((p) => p.id === held.id)?.decision?.reason).toBe('abandoned');
      const withdrawn = s.payments.items.find((p) => p.id === waiting.id)!;
      expect(withdrawn).toMatchObject({ status: 'declined', decision: { action: 'decline', reason: 'merchantStopped', day: 2, minute: P.clock.openMinute } });
      expect(of(events, 'paymentDeclined').filter((e) => e.reason === 'merchantStopped')).toEqual([{ type: 'paymentDeclined', paymentId: waiting.id, merchantId: 'm2', reason: 'merchantStopped' }]);
      expect(of(events, 'merchantSatisfactionChanged').filter((e) => e.cause === 'falseDecline' && e.paymentId === waiting.id)).toEqual([]);
      // m1's undecided payment still waits.
      expect(s.payments.items.find((p) => p.id === other.id)?.status).toBe('pending');
      const out = applyCommand(s, { id: `late-${ids++}`, type: 'approvePayment', payload: { paymentId: waiting.id } }, FIXED);
      expect(out.events[0]).toMatchObject({ type: 'commandRejected', reason: `payment ${waiting.id} is already decided` });
    }
  });

  it('withdraws held payments too, and only those of the merchants named', () => {
    let s = game();
    const a = add(s, 4_000, 'm2');
    s = apply(a.state, { type: 'holdPayment', payload: { paymentId: a.id } }).state;
    const b = add(s, 5_000, 'm1');
    s = apply(b.state, { type: 'holdPayment', payload: { paymentId: b.id } }).state;
    const out = withdrawPayments(s, new Set(['m2']), { day: 1, minute: 600 }, FIXED);
    expect(out.state.payments.items.find((p) => p.id === a.id)).toMatchObject({ status: 'declined', decision: { reason: 'merchantStopped', day: 1, minute: 600 } });
    expect(out.state.payments.items.find((p) => p.id === b.id)?.status).toBe('held');
    expect(out.events).toEqual([{ type: 'paymentDeclined', paymentId: a.id, merchantId: 'm2', reason: 'merchantStopped' }]);
  });

  it('reports nothing withheld when a merchant fails owing money, as after a refund made since its last payout', () => {
    let s = approve(game({ m2: { refundBps: 10_000 } }), 10_000, 'm2');
    s = settle(s).state;
    // Day 2: the £87.84 payout is paid, then the £100 refund leaves m2 owing £100.
    s = toOpen(s, 2);
    expect(owed(s, 'm2')).toBe(-10_000);
    s = { ...s, merchants: s.merchants.map((m) => (m.id === 'm2' ? { ...m, profile: { ...m.profile, failureBps: 10_000 } } : m)) };
    const events: SimEvent[] = [];
    s = toOpen(s, 3, events);
    expect(of(events, 'merchantFailed')).toMatchObject([{ merchantId: 'm2', day: 3, withheld: 0, reserveHeld: 976 }]);
    const card = merchantCards(s, FIXED).find((c) => c.merchantId === 'm2')!;
    expect(card.fields.find((f) => f.label === 'Payouts withheld')?.value).toBe('£0.00');
  });

  it('stops its payments: none scheduled or arriving from the day it fails', () => {
    const s = toOpen(game({ m2: { failureBps: 10_000 } }), 2);
    expect(s.payments.scheduled.length).toBeGreaterThan(0);
    expect(s.payments.scheduled.filter((p) => p.merchantId === 'm2')).toEqual([]);
    const later = toOpen(s, 6);
    expect(later.payments.items.filter((p) => p.merchantId === 'm2')).toEqual([]);
    expect(later.payments.items.filter((p) => p.merchantId === 'm1').length).toBeGreaterThan(0);
  });

  it('stops its payouts: a batch run before the failure pays the others and withholds its payout in its unsettled funds', () => {
    let s = approve(game({ m2: { failureBps: 10_000 } }), 10_000, 'm2');
    s = approve(s, 5_000, 'm1');
    s = settle(s).state;
    const line = s.settlement.batches[0].merchants.find((l) => l.merchantId === 'm2')!;
    // £100 less 2.40% (£2.40) is £97.60; the rolling reserve holds 10% (£9.76); £87.84 is the payout.
    expect(line).toMatchObject({ gross: 10_000, msc: 240, reserveHold: 976, payout: 8_784 });
    const events: SimEvent[] = [];
    s = toOpen(s, 2, events);
    expect(of(events, 'payoutPaid').map((e) => e.merchantId)).toEqual(['m1']);
    expect(of(events, 'payoutWithheld')).toEqual([{ type: 'payoutWithheld', batchId: 'batch-1', merchantId: 'm2', amount: 8_784 }]);
    expect(of(events, 'merchantFailed')[0]).toMatchObject({ merchantId: 'm2', withheld: 8_784, reserveHeld: 976 });
    expect(owed(s, 'm2')).toBe(8_784);
    expect(unsettledFunds(s, 'm2', FIXED).total).toBe(8_784);
    expect(s.settlement.batches[0].merchants.find((l) => l.merchantId === 'm2')!.payoutPostingId).toBeNull();
    // Nothing is paid to it on any later open either.
    const later: SimEvent[] = [];
    s = toOpen(s, 8, later);
    expect(of(later, 'payoutPaid').filter((e) => e.merchantId === 'm2')).toEqual([]);
    expect(owed(s, 'm2')).toBe(8_784);
    expect(trialBalance(s.ledger)).toBe(0n);
  });

  it('settles its captures after it fails but holds no reserve from them and pays nothing out', () => {
    // Day 1 is not settled, so m2's capture waits for day 2's batch, after m2 has failed.
    let s = approve(game({ m2: { failureBps: 10_000 } }), 10_000, 'm2');
    s = toOpen(s, 2);
    expect(merchant(s, 'm2').status).toBe('failed');
    const cashBefore = balance(s.ledger, 'cash');
    const preview = settlementPreview(s, FIXED).find((l) => l.merchantId === 'm2')!;
    expect(preview).toMatchObject({ gross: 10_000, msc: 240, reserveHold: 0, payout: 0 });
    const out = settle(s);
    s = out.state;
    expect(of(out.events, 'reserveHeld')).toEqual([]);
    // The network still pays the capture less interchange (0.90%, £0.90) into your cash.
    expect(balance(s.ledger, 'cash') - cashBefore).toBe(10_000 - 90);
    expect(reserveHeld(s.ledger, 'm2')).toBe(0);
    expect(owed(s, 'm2')).toBe(10_000 - 240);
    const after: SimEvent[] = [];
    s = toOpen(s, 4, after);
    expect(of(after, 'payoutPaid').filter((e) => e.merchantId === 'm2')).toEqual([]);
    expect(owed(s, 'm2')).toBe(9_760);
  });

  it('keeps its reserve past the rolling hold period and releases it once, when its last chargeback window has closed', () => {
    let s = approve(game({ m2: { failureBps: 10_000 } }), 10_000, 'm2');
    s = settle(s).state;
    const hold = s.reserves.holds[0];
    expect(hold).toMatchObject({ merchantId: 'm2', amount: 976, releaseDay: 1 + P.reserves.rollingHoldDays });
    const events: SimEvent[] = [];
    s = toOpen(s, 2 + FAILED_RELEASE - 1, events);
    // Day 10 would have released it had m2 kept trading; failed on day 2, it is kept to day 14.
    expect(of(events, 'reserveReleased')).toEqual([]);
    expect(reserveHeld(s.ledger, 'm2')).toBe(976);
    const release: SimEvent[] = [];
    s = toOpen(s, 2 + FAILED_RELEASE, release);
    expect(of(release, 'reserveReleased')).toMatchObject([{ holdId: hold.id, merchantId: 'm2', amount: 976 }]);
    expect(s.reserves.holds[0].releasedDay).toBe(2 + FAILED_RELEASE);
    expect(reserveHeld(s.ledger, 'm2')).toBe(0);
    const never: SimEvent[] = [];
    toOpen(s, 2 + FAILED_RELEASE + 10, never);
    expect(of(never, 'reserveReleased')).toEqual([]);
  });

  it('keeps its reserve past its release day while a chargeback arrived in the window is still open, and recovers from it before your cash (R32, P4)', () => {
    // The non-fraud chargeback arrives on the last day of the window, day 13, with its deadline on day 16.
    const LATE = params({ nonFraudDelayDays: { min: P.disputes.windowDays, max: P.disputes.windowDays } });
    let s = approve(game({ m2: { failureBps: 10_000 } }), 30_000, 'm2', { disputed: true }, LATE);
    s = settle(s, LATE).state;
    // £300 less 2.40% (£7.20) is £292.80; the reserve holds £29.28 and £263.52 is withheld when m2 fails.
    expect(s.settlement.batches[0].merchants[0]).toMatchObject({ merchantId: 'm2', reserveHold: 2_928, payout: 26_352 });
    const events: SimEvent[] = [];
    s = toOpen(s, 1 + P.disputes.windowDays, events, LATE);
    expect(of(events, 'chargebackArrived')).toMatchObject([{ merchantId: 'm2', chargebackId: 'cb-1' }]);
    expect(s.disputes.items[0]).toMatchObject({ arrivedDay: 1 + P.disputes.windowDays, status: 'open' });
    // Day 14 is its release day, but the chargeback is open, so the reserve is kept.
    const kept: SimEvent[] = [];
    s = toOpen(s, 2 + FAILED_RELEASE, kept, LATE);
    expect(of(kept, 'reserveReleased')).toEqual([]);
    expect(reserveHeld(s.ledger, 'm2')).toBe(2_928);
    expect(s.reserves.holds[0].releasedDay).toBeNull();
    // Left unanswered, it is lost by default at its deadline, and the reserve covers its share.
    const lost: SimEvent[] = [];
    s = toOpen(s, s.disputes.items[0].deadlineDay + 1, lost, LATE);
    expect(s.disputes.items[0].status).toBe('lostByDefault');
    expect(of(lost, 'chargebackRecovered')).toMatchObject([{ total: 32_000, fromUnsettled: 26_352, fromReserve: 2_928, fromCash: 2_720 }]);
    expect(reserveHeld(s.ledger, 'm2')).toBe(0);
    const never: SimEvent[] = [];
    s = toOpen(s, 40, never, LATE);
    expect(of([...lost, ...never], 'reserveReleased')).toEqual([]);
    expect(trialBalance(s.ledger)).toBe(0n);
  });

  it('keeps its reserve while a chargeback is being fought and releases what is left once at the open after the fight resolves', () => {
    const LATE = params({ nonFraudDelayDays: { min: P.disputes.windowDays, max: P.disputes.windowDays }, fightResolveDays: { min: 3, max: 3 } });
    let s = approve(game({ m2: { failureBps: 10_000 } }), 30_000, 'm2', { disputed: true }, LATE);
    s = approve(s, 30_000, 'm2', {}, LATE);
    s = settle(s, LATE).state;
    // £600 less £14.40 is £585.60; £58.56 is held and £527.04 withheld, enough to recover the chargeback alone.
    expect(s.settlement.batches[0].merchants[0]).toMatchObject({ reserveHold: 5_856, payout: 52_704 });
    s = toOpen(s, 1 + P.disputes.windowDays, [], LATE);
    const cb = s.disputes.items[0];
    s = apply(s, { type: 'fightChargeback', payload: { chargebackId: cb.id, evidence: [cb.available[0]] } }, LATE).state;
    const resolveDay = s.disputes.items[0].response!.resolveDay!;
    expect(resolveDay).toBe(1 + P.disputes.windowDays + 3);
    expect(resolveDay).toBeGreaterThan(2 + FAILED_RELEASE);
    // Through the day it resolves, the reserve is kept: the fight is still open at that open's release.
    const kept: SimEvent[] = [];
    s = toOpen(s, resolveDay, kept, LATE);
    expect(of(kept, 'reserveReleased')).toEqual([]);
    expect(['won', 'lost']).toContain(s.disputes.items[0].status);
    // Won or lost, the withheld funds covered it, so the whole reserve is released the next open, once.
    expect(reserveHeld(s.ledger, 'm2')).toBe(5_856);
    const release: SimEvent[] = [];
    s = toOpen(s, resolveDay + 1, release, LATE);
    expect(of(release, 'reserveReleased')).toMatchObject([{ merchantId: 'm2', amount: 5_856 }]);
    expect(s.reserves.holds[0].releasedDay).toBe(resolveDay + 1);
    const never: SimEvent[] = [];
    toOpen(s, resolveDay + 10, never, LATE);
    expect(of(never, 'reserveReleased')).toEqual([]);
  });

  it('keeps raising chargebacks on its past payments and recovers them from its withheld funds, then its reserve, then your cash (P4)', () => {
    let s = approve(game({ m2: { failureBps: 10_000 } }), 30_000, 'm2', { fraudulent: true });
    s = approve(s, 30_000, 'm2', { fraudulent: true });
    s = settle(s).state;
    // £600 less £14.40 is £585.60; 10% (£58.56) is held, and £527.04 is withheld when m2 fails.
    expect(s.settlement.batches[0].merchants[0]).toMatchObject({ merchantId: 'm2', reserveHold: 5_856, payout: 52_704 });
    const events: SimEvent[] = [];
    s = toOpen(s, 3, events);
    expect(merchant(s, 'm2').status).toBe('failed');
    expect(of(events, 'chargebackArrived').map((e) => e.merchantId)).toEqual(['m2', 'm2']);
    const cashBefore = balance(s.ledger, 'cash');
    const first = apply(s, { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } });
    expect(of(first.events, 'chargebackRecovered')[0]).toMatchObject({ total: 32_000, fromUnsettled: 32_000, fromReserve: 0, fromCash: 0 });
    const second = apply(first.state, { type: 'acceptChargeback', payload: { chargebackId: 'cb-2' } });
    // £527.04 − £320 leaves £207.04 withheld; then all £58.56 of reserve; only £54.40 from your cash.
    expect(of(second.events, 'chargebackRecovered')[0]).toMatchObject({ total: 32_000, fromUnsettled: 20_704, fromReserve: 5_856, fromCash: 5_440 });
    s = second.state;
    expect(unsettledFunds(s, 'm2', FIXED).total).toBe(0);
    expect(reserveHeld(s.ledger, 'm2')).toBe(0);
    // Your cash paid both chargebacks in full on arrival; the merchant's money covered all but £54.40.
    expect(balance(s.ledger, 'cash')).toBe(cashBefore);
    expect(balance(s.ledger, 'chargebackLosses') + balance(s.ledger, 'chargebackFees')).toBe(5_440);
    // The reserve was used up, so nothing is left to release on day 14.
    const release: SimEvent[] = [];
    s = toOpen(s, 2 + FAILED_RELEASE + 1, release);
    expect(of(release, 'reserveReleased')).toEqual([]);
    expect(trialBalance(s.ledger)).toBe(0n);
  });

  it('settles a batch in which a failed merchant has only a recovery from its withheld funds to net', () => {
    let s = approve(game({ m2: { failureBps: 10_000 } }), 30_000, 'm2', { fraudulent: true });
    s = settle(s).state;
    // Withheld at day 2's open; the chargeback arrives on day 3 and is recovered from the withheld funds.
    s = toOpen(s, 3);
    s = apply(s, { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } }).state;
    // £300 less £7.20 is £292.80; 10% (£29.28) is held; the £263.52 payout is withheld and all of it recovered.
    const withheld = 26_352;
    expect(s.disputes.items[0].recovery).toMatchObject({ fromUnsettled: withheld, fromReserve: 2_928, fromCash: 32_000 - withheld - 2_928, fromNextBatch: withheld });
    const out = settle(s);
    const line = out.state.settlement.batches[1].merchants.find((l) => l.merchantId === 'm2')!;
    expect(line).toMatchObject({ captures: 0, gross: 0, recoveries: withheld, reserveHold: 0, payout: 0, postingId: null });
    expect(out.state.disputes.items[0].recovery?.batchId).toBe('batch-2');
    expect(owed(out.state, 'm2')).toBe(0);
    expect(trialBalance(out.state.ledger)).toBe(0n);
    // Netted once: the next batch has nothing for m2.
    const next = settle(toOpen(out.state, 4)).state;
    expect(next.settlement.batches[2].merchants.find((l) => l.merchantId === 'm2')).toBeUndefined();
  });

  it('does not count a failed merchant as delayed when settlement misses the cutoff, as it is paid nothing', () => {
    let s = approve(game({ m2: { failureBps: 10_000 } }), 10_000, 'm2');
    s = toOpen(s, 2);
    expect(merchant(s, 'm2').status).toBe('failed');
    s = approve(s, 5_000, 'm1');
    const before = merchant(s, 'm2').satisfaction;
    const events: SimEvent[] = [];
    s = toOpen(s, 3, events);
    const delayed = of(events, 'payoutsDelayed');
    expect(delayed).toHaveLength(1);
    expect(delayed[0].merchants.map((d) => d.merchantId)).toEqual(['m1']);
    expect(delayed[0].total).toBe(delayed[0].merchants[0].payout);
    expect(of(events, 'merchantSatisfactionChanged').map((e) => e.merchantId)).toEqual(['m1']);
    expect(merchant(s, 'm2').satisfaction).toBe(before);
    // Day 1's miss, while m2 was trading, named it; day 2's, after it failed, does not.
    expect(s.settlement.missed.map((m) => [m.day, m.merchants.map((d) => d.merchantId)])).toEqual([
      [1, ['m2']],
      [2, ['m1']],
    ]);
  });

  it('raises no missed-cutoff notice when only a failed merchant has captures waiting', () => {
    let s = approve(game({ m2: { failureBps: 10_000 } }), 10_000, 'm2');
    s = toOpen(s, 2);
    const events: SimEvent[] = [];
    s = toOpen(s, 3, events);
    expect(of(events, 'payoutsDelayed')).toEqual([]);
    expect(s.settlement.missed.map((m) => m.day)).toEqual([1]);
  });

  it('shows a withheld payout as withheld, not paid, in the batch history', () => {
    let s = approve(game({ m2: { failureBps: 10_000 } }), 10_000, 'm2');
    s = approve(s, 5_000, 'm1');
    s = settle(s).state;
    s = toOpen(s, 2);
    const m1 = s.settlement.batches[0].merchants.find((l) => l.merchantId === 'm1')!;
    const batches = settlementModel(s, FIXED).batches;
    expect(batches).toHaveLength(1);
    expect(batches[0]).toContain(`payouts ${formatMoney(m1.payout)} paid on Day 2, £87.84 withheld.`);
    // Before the payout day nothing is withheld yet.
    const fresh = settle(approve(game({ m2: { failureBps: 10_000 } }), 10_000, 'm2')).state;
    expect(settlementModel(fresh, FIXED).batches[0]).toContain('payouts £87.84 to pay on Day 2.');
  });

  it('makes no more refunds once it has failed', () => {
    let s = approve(game({ m2: { failureBps: 10_000, refundBps: 10_000 } }), 10_000, 'm2');
    expect(s.refunds.scheduled).toHaveLength(1);
    const events: SimEvent[] = [];
    s = toOpen(s, 3, events);
    expect(of(events, 'refundMade')).toEqual([]);
    expect(s.refunds.scheduled).toEqual([]);
    expect(s.refunds.items).toEqual([]);
  });

  it('still refunds for a merchant that is trading', () => {
    const s = approve(game({ m2: { refundBps: 10_000 } }), 10_000, 'm2');
    const events: SimEvent[] = [];
    toOpen(s, 2, events);
    expect(of(events, 'refundMade')).toHaveLength(1);
  });

  it('refuses a reserve change for a failed merchant', () => {
    const s = toOpen(game({ m2: { failureBps: 10_000 } }), 2);
    const out = applyCommand(s, { id: 'x1', type: 'setReserve', payload: { merchantId: 'm2', reserve: { kind: 'rolling', bps: 2_000 } } }, FIXED);
    expect(out.events[0]).toMatchObject({ type: 'commandRejected', reason: `${merchant(s, 'm2').name} has failed` });
  });
});

describe('merchant churn below the satisfaction threshold (R43)', () => {
  it('has a merchant leave at the next open once its satisfaction is below the threshold, and keeps one at the threshold', () => {
    const events: SimEvent[] = [];
    const s = toOpen(game({ m1: { satisfaction: THRESHOLD - 1 }, m2: { satisfaction: THRESHOLD } }), 2, events);
    expect(merchant(s, 'm1')).toMatchObject({ status: 'left', leftDay: 2, failedDay: null });
    expect(merchant(s, 'm2').status).toBe('active');
    expect(of(events, 'merchantLeft')).toEqual([{ type: 'merchantLeft', merchantId: 'm1', day: 2, satisfaction: THRESHOLD - 1, threshold: THRESHOLD }]);
  });

  it('counts false declines: the decline that takes it below the threshold makes it leave', () => {
    const penalty = P.merchants.falseDeclinePenalty;
    // From 80, 8 false declines leave it at 40 (the threshold), and the 9th takes it to 35.
    const declines = (n: number) => {
      let s = game();
      for (let i = 0; i < n; i++) {
        const made = add(s, 1_000, 'm1');
        s = apply(made.state, { type: 'declinePayment', payload: { paymentId: made.id } }).state;
      }
      return toOpen(s, 2);
    };
    const atThreshold = (P.merchants.satisfactionStart - THRESHOLD) / penalty;
    expect(merchant(declines(atThreshold), 'm1')).toMatchObject({ status: 'active', satisfaction: THRESHOLD });
    expect(merchant(declines(atThreshold + 1), 'm1')).toMatchObject({ status: 'left', satisfaction: THRESHOLD - penalty });
  });

  it('stops its payments but still pays out what it is owed', () => {
    let s = approve(game({ m1: { satisfaction: THRESHOLD - 1 } }), 10_000, 'm1');
    s = settle(s).state;
    // £100 less 1.50% is £98.50; the fixed reserve holds 20% (£19.70); £78.80 is paid.
    expect(s.settlement.batches[0].merchants[0]).toMatchObject({ merchantId: 'm1', reserveHold: 1_970, payout: 7_880 });
    const events: SimEvent[] = [];
    s = toOpen(s, 2, events);
    expect(merchant(s, 'm1').status).toBe('left');
    expect(of(events, 'payoutPaid')).toMatchObject([{ merchantId: 'm1', amount: 7_880 }]);
    expect(s.payments.scheduled.filter((p) => p.merchantId === 'm1')).toEqual([]);
    expect(toOpen(s, 5).payments.items.filter((p) => p.merchantId === 'm1' && p.day >= 2)).toEqual([]);
  });

  it('releases a fixed reserve once, the set number of business days after it leaves', () => {
    let s = approve(game({ m1: { satisfaction: THRESHOLD - 1 } }), 10_000, 'm1');
    s = settle(s).state;
    const before: SimEvent[] = [];
    s = toOpen(s, 2 + P.reserves.fixedReleaseAfterDays - 1, before);
    expect(of(before, 'reserveReleased')).toEqual([]);
    const at: SimEvent[] = [];
    s = toOpen(s, 2 + P.reserves.fixedReleaseAfterDays, at);
    expect(of(at, 'reserveReleased')).toMatchObject([{ merchantId: 'm1', amount: 1_970 }]);
    expect(reserveHeld(s.ledger, 'm1')).toBe(0);
  });

  it('keeps a fixed reserve past its release day while a chargeback on the merchant is open', () => {
    const LATE = params({ nonFraudDelayDays: { min: P.disputes.windowDays, max: P.disputes.windowDays } });
    let s = approve(game({ m1: { satisfaction: THRESHOLD - 1 } }), 10_000, 'm1', { disputed: true }, LATE);
    s = settle(s, LATE).state;
    s = toOpen(s, 1 + P.disputes.windowDays, [], LATE);
    expect(s.disputes.items[0]).toMatchObject({ merchantId: 'm1', status: 'open' });
    const kept: SimEvent[] = [];
    s = toOpen(s, 2 + P.reserves.fixedReleaseAfterDays, kept, LATE);
    expect(merchant(s, 'm1').leftDay).toBe(2);
    expect(of(kept, 'reserveReleased')).toEqual([]);
    s = apply(s, { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } }, LATE).state;
    const recovered = s.disputes.items[0].recovery!;
    const left = reserveHeld(s.ledger, 'm1');
    expect(left).toBe(1_970 - recovered.fromReserve);
    const release: SimEvent[] = [];
    s = toOpen(s, 3 + P.reserves.fixedReleaseAfterDays, release, LATE);
    expect(of(release, 'reserveReleased')).toMatchObject(left === 0 ? [] : [{ merchantId: 'm1', amount: left }]);
    expect(reserveHeld(s.ledger, 'm1')).toBe(0);
  });

  it('releases a rolling reserve at the end of its hold period, as before it left', () => {
    let s = approve(game({ m2: { satisfaction: THRESHOLD - 1 } }), 10_000, 'm2');
    s = settle(s).state;
    const before: SimEvent[] = [];
    s = toOpen(s, P.reserves.rollingHoldDays, before);
    expect(merchant(s, 'm2').status).toBe('left');
    expect(of(before, 'reserveReleased')).toEqual([]);
    const at: SimEvent[] = [];
    toOpen(s, 1 + P.reserves.rollingHoldDays, at);
    expect(of(at, 'reserveReleased')).toMatchObject([{ merchantId: 'm2', amount: 976 }]);
  });

  it('releases a rolling reserve on its own day after it leaves, even while one of its chargebacks is open', () => {
    const OPEN = params({ nonFraudDelayDays: { min: 5, max: 5 }, fightResolveDays: { min: 6, max: 6 } });
    let s = approve(game({ m2: { satisfaction: THRESHOLD - 1 } }), 10_000, 'm2', { disputed: true }, OPEN);
    s = settle(s, OPEN).state;
    s = toOpen(s, 6, [], OPEN);
    s = apply(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: [s.disputes.items[0].available[0]] } }, OPEN).state;
    const at: SimEvent[] = [];
    s = toOpen(s, 1 + P.reserves.rollingHoldDays, at, OPEN);
    expect(s.disputes.items[0].status).toBe('fighting');
    expect(of(at, 'reserveReleased')).toMatchObject([{ merchantId: 'm2', amount: 976 }]);
  });

  it('keeps raising chargebacks on its past payments after it leaves', () => {
    let s = approve(game({ m1: { satisfaction: THRESHOLD - 1 } }), 10_000, 'm1', { fraudulent: true });
    const events: SimEvent[] = [];
    s = toOpen(s, 3, events);
    expect(merchant(s, 'm1')).toMatchObject({ status: 'left', leftDay: 2 });
    expect(of(events, 'chargebackArrived')).toMatchObject([{ merchantId: 'm1', chargebackId: 'cb-1' }]);
    expect(s.disputes.items[0]).toMatchObject({ merchantId: 'm1', arrivedDay: 3, status: 'open' });
  });
});

describe('the merchants panel shows failure and churn', () => {
  it('says when a merchant failed, what is withheld and when its reserve is released, and offers no reserve change', () => {
    let s = approve(game({ m2: { failureBps: 10_000 } }), 10_000, 'm2');
    s = settle(s).state;
    s = toOpen(s, 2);
    const card = merchantCards(s, FIXED).find((c) => c.merchantId === 'm2')!;
    const field = (label: string) => card.fields.find((f) => f.label === label)?.value;
    expect(field('Status')).toBe(`Failed on Day 2: no more payments or payouts. Its reserve is kept against chargebacks on its past payments until Day ${2 + FAILED_RELEASE}.`);
    expect(field('Payouts withheld')).toBe('£87.84');
    expect(card.holds[0]).toBe(`£9.76 held on Day 1 (batch-1): kept against chargebacks, released on Day ${2 + FAILED_RELEASE}.`);
    expect(card.canChange).toBe(false);
  });

  it('says a failed merchant\'s reserve waits past its day while a chargeback on it is unresolved', () => {
    const LATE = params({ nonFraudDelayDays: { min: P.disputes.windowDays, max: P.disputes.windowDays } });
    let s = approve(game({ m2: { failureBps: 10_000 } }), 5_000, 'm2', { disputed: true }, LATE);
    s = approve(s, 5_000, 'm2', { disputed: true }, LATE);
    s = settle(s, LATE).state;
    s = toOpen(s, 1 + P.disputes.windowDays, [], LATE);
    const status = (st: GameState) => merchantCards(st, LATE).find((c) => c.merchantId === 'm2')!.fields.find((f) => f.label === 'Status')?.value;
    const base = `Failed on Day 2: no more payments or payouts. Its reserve is kept against chargebacks on its past payments until Day ${2 + FAILED_RELEASE}`;
    expect(status(s)).toBe(`${base}, and after that until its 2 open chargebacks are resolved.`);
    const card = merchantCards(s, LATE).find((c) => c.merchantId === 'm2')!;
    expect(card.holds[0]).toBe(`£9.76 held on Day 1 (batch-1): kept against chargebacks, released on Day ${2 + FAILED_RELEASE} or, if later, once its open chargebacks are resolved.`);
    s = apply(s, { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } }, LATE).state;
    expect(status(s)).toBe(`${base}, and after that until its 1 open chargeback is resolved.`);
    s = apply(s, { type: 'acceptChargeback', payload: { chargebackId: 'cb-2' } }, LATE).state;
    expect(status(s)).toBe(`${base}.`);
  });

  it('says when a merchant left and why, and shows the threshold beside its satisfaction', () => {
    const s = toOpen(game({ m1: { satisfaction: THRESHOLD - 1 } }), 2);
    const cards = merchantCards(s, FIXED);
    const m1 = cards.find((c) => c.merchantId === 'm1')!;
    const m2 = cards.find((c) => c.merchantId === 'm2')!;
    expect(m1.fields.find((f) => f.label === 'Status')?.value).toBe(`Left on Day 2: its satisfaction fell below ${THRESHOLD}.`);
    expect(m1.fields.find((f) => f.label === 'Satisfaction')?.value).toBe(`${THRESHOLD - 1} of 100 (leaves below ${THRESHOLD})`);
    expect(m1.canChange).toBe(false);
    expect(m2.fields.find((f) => f.label === 'Status')?.value).toBe('Taking payments');
    expect(m2.fields.find((f) => f.label === 'Payouts withheld')).toBeUndefined();
    expect(m2.canChange).toBe(true);
  });
});
