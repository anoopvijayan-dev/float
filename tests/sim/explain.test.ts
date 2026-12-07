// The explain module (R57, R58): a payment followed from authorisation through capture, settlement,
// reserve hold, payout and release to any refund, chargeback, fight and recovery, each step with the
// posting it made; which payments each posting belongs to; every posting on an account with its
// running balance; and the money that moved for a reason the player did not just choose.
import { describe, expect, it } from 'vitest';
import { PARAMS, type DisputeParams, type Params } from '../../src/params/params.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { accountEntries, ledgerAccounts, minuteOfArrival, moneyCauses, paymentTrails, postingPayments, type TrailStep } from '../../src/sim/explain.ts';
import { FIXED_ACCOUNTS, balance, merchantAccount } from '../../src/sim/ledger.ts';
import type { Payment } from '../../src/sim/payments.ts';
import type { SettledMerchant, SettlementBatch } from '../../src/sim/settlement.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { withoutBank } from './steady.ts';

const BASE = withoutBank(PARAMS);
const DAY_MS = BASE.clock.realMsPerBusinessDay;
const FEE = BASE.payments.chargebackFeePence;

function params(disputes: Partial<DisputeParams> = {}, refundDays = { min: 1, max: 1 }): Params {
  return {
    ...BASE,
    disputes: { ...BASE.disputes, fraudDelayDays: { min: 2, max: 2 }, nonFraudDelayDays: { min: 3, max: 3 }, fightResolveDays: { min: 2, max: 2 }, ...disputes },
    refunds: { delayDays: refundDays },
  };
}
const P = params();

let ids = 0;
function apply(s: GameState, c: Omit<Command, 'id'>, p: Params = P): GameState {
  const out = applyCommand(s, { id: `x${++ids}`, ...c } as Command, p);
  const rejected = out.events.find((e) => e.type === 'commandRejected');
  if (rejected !== undefined) throw new Error(`rejected: ${JSON.stringify(rejected)}`);
  return out.state;
}

/** Day 1, nothing scheduled; m2 holds a rolling 10% reserve and refunds at `refundBps`. */
function game(refundBps = 0): GameState {
  const base = createInitialState(1, P);
  const merchants = base.merchants.map((m) => ({ ...m, profile: { ...m.profile, refundBps } }));
  return { ...base, merchants, payments: { ...base.payments, scheduled: [], nextSeq: 1 } };
}

function add(s: GameState, amount: number, truth: { fraudulent?: boolean; disputed?: boolean } = {}, merchantId = 'm2', threeDs: Payment['signals']['threeDs'] = 'notAuthenticated') {
  const template = createInitialState(1, P).payments.scheduled[0];
  const id = `pay-t${s.payments.nextSeq}`;
  const payment: Payment = {
    ...template,
    id,
    merchantId,
    day: s.clock.day,
    arrivalMs: s.clock.msIntoDay,
    status: 'pending',
    decision: null,
    capturePostingId: null,
    signals: { ...template.signals, amount, threeDs },
    truth: { fraudulent: truth.fraudulent ?? false, disputed: truth.disputed ?? false },
  };
  return { state: { ...s, payments: { ...s.payments, items: [...s.payments.items, payment], nextSeq: s.payments.nextSeq + 1 } }, id };
}

const approve = (s: GameState, id: string, p: Params = P) => apply(s, { type: 'approvePayment', payload: { paymentId: id } }, p);
const settle = (s: GameState, p: Params = P) => apply(s, { type: 'runSettlement', payload: {} }, p);
const later = (s: GameState, ms: number, p: Params = P) => tick(s, ms, p).state;
function toOpen(s: GameState, day: number, p: Params = P): GameState {
  let current = s;
  while (current.clock.day < day) current = tick(current, DAY_MS - current.clock.msIntoDay, p).state;
  return current;
}

const stages = (steps: readonly TrailStep[]) => steps.map((s) => s.stage);
const trail = (s: GameState, id: string, p: Params = P) => paymentTrails(s, p.clock).get(id) ?? [];

/** A fraudulent £120.00 payment at m2, approved day 1, settled, paid out on day 2, charged back on day 3. */
function chargedBack(): { s: GameState; id: string } {
  const made = add(later(game(), DAY_MS / 8), 12_000, { fraudulent: true });
  let s = approve(made.state, made.id);
  s = settle(later(s, DAY_MS / 8));
  s = toOpen(s, 3);
  return { s, id: made.id };
}

describe('a payment’s trail (R58)', () => {
  it('follows a payment from authorisation through settlement and payout to its chargeback and recovery, each step on its own posting', () => {
    const { s: arrived, id } = chargedBack();
    const s = apply(arrived, { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } });
    const steps = trail(s, id);
    expect(stages(steps)).toEqual(['arrived', 'decided', 'captured', 'settled', 'reserveHeld', 'payoutPaid', 'chargeback', 'chargebackResolved', 'recovered']);
    const payment = s.payments.items.find((p) => p.id === id)!;
    const batch = s.settlement.batches[0];
    const line = batch.merchants.find((l) => l.merchantId === 'm2')!;
    const hold = s.reserves.holds[0];
    const cb = s.disputes.items[0];
    expect(steps.map((x) => x.postingId)).toEqual([null, null, payment.capturePostingId, line.postingId, hold.postingId, line.payoutPostingId, cb.debitPostingId, null, cb.recovery!.postingId]);
    // Every posting a step names is in the ledger, in the order the steps are listed.
    const seqs = steps.flatMap((x) => (x.postingId === null ? [] : [s.ledger.postings.find((p) => p.id === x.postingId)!.seq]));
    expect(seqs).toHaveLength(6);
    expect([...seqs].sort((a, b) => a - b)).toEqual(seqs);
    // Times: arrival and decision on day 1, the batch the same day, the payout at day 2’s open, the chargeback at day 3’s open.
    expect(steps.map((x) => x.day)).toEqual([1, 1, 1, 1, 1, 2, 3, 3, 3]);
    expect(steps[0].minute).toBe(minuteOfArrival(payment, P.clock));
    expect(steps[0].minute).toBe(600);
    expect(steps[1].minute).toBe(600);
    expect(steps[3].minute).toBe(660);
    expect(steps[5].minute).toBe(540);
    expect(steps[6].minute).toBe(540);
    const resolved = steps[7];
    expect(resolved.stage === 'chargebackResolved' && resolved.outcome.result).toBe('accepted');
    const recovered = steps[8];
    expect(recovered.stage === 'recovered' && recovered.recovery.total).toBe(12_000 + FEE);
  });

  it('lists a reserve release once the hold period ends, and a payout still due before it is paid', () => {
    const made = add(game(), 10_000);
    let s = settle(approve(made.state, made.id));
    expect(stages(trail(s, made.id))).toEqual(['arrived', 'decided', 'captured', 'settled', 'reserveHeld', 'payoutDue']);
    const due = trail(s, made.id)[5];
    expect(due.day).toBe(2);
    s = toOpen(s, 1 + P.reserves.rollingHoldDays - 1);
    expect(stages(trail(s, made.id)).at(-1)).toBe('payoutPaid');
    s = toOpen(s, 1 + P.reserves.rollingHoldDays);
    const steps = trail(s, made.id);
    expect(stages(steps)).toEqual(['arrived', 'decided', 'captured', 'settled', 'reserveHeld', 'payoutPaid', 'reserveReleased']);
    expect(steps[6].postingId).toBe(s.reserves.holds[0].releasePostingId);
    expect(steps[6].day).toBe(1 + P.reserves.rollingHoldDays);
  });

  it('follows a refund to the batch that nets it', () => {
    const made = add(game(10_000), 5_000);
    let s = settle(approve(made.state, made.id));
    s = toOpen(s, 2);
    s = settle(later(s, DAY_MS / 4));
    const steps = trail(s, made.id);
    // The second batch's payout is m2's, not this payment's, so the trail ends at the netting.
    expect(stages(steps)).toEqual(['arrived', 'decided', 'captured', 'settled', 'reserveHeld', 'payoutPaid', 'refunded', 'refundSettled']);
    const refund = s.refunds.items[0];
    expect(steps[6].postingId).toBe(refund.postingId);
    const second = s.settlement.batches[1];
    expect(steps[7].postingId).toBe(second.merchants.find((l) => l.merchantId === 'm2')!.postingId);
    const index = postingPayments(paymentTrails(s, P.clock));
    expect(index.get(refund.postingId)).toEqual([made.id]);
  });

  it('records a fight and its win with the posting that returned the amount', () => {
    const made = add(game(), 8_000, { fraudulent: true }, 'm2', 'authenticated');
    let s = settle(approve(made.state, made.id));
    s = toOpen(s, 3);
    s = apply(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: ['threeDsResult'] } });
    // A fraud chargeback on a payment authenticated with 3-D Secure is won with that result (R28).
    s = toOpen(s, 5);
    const steps = trail(s, made.id);
    expect(stages(steps)).toEqual(['arrived', 'decided', 'captured', 'settled', 'reserveHeld', 'payoutPaid', 'chargeback', 'fought', 'chargebackResolved']);
    const cb = s.disputes.items[0];
    expect(cb.status).toBe('won');
    expect(steps[8].postingId).toBe(cb.outcome!.returnPostingId);
    expect(steps[8].postingId).not.toBeNull();
  });

  it('shows a waiting, a held and a declined payment without any posting', () => {
    let s = game();
    const a = add(s, 1_000);
    const b = add(a.state, 2_000);
    const c = add(b.state, 3_000);
    s = apply(c.state, { type: 'holdPayment', payload: { paymentId: b.id } });
    s = apply(s, { type: 'declinePayment', payload: { paymentId: c.id } });
    const trails = paymentTrails(s, P.clock);
    expect(stages(trails.get(a.id)!)).toEqual(['arrived', 'waiting']);
    expect(stages(trails.get(b.id)!)).toEqual(['arrived', 'waiting']);
    const held = trails.get(b.id)![1];
    expect(held.stage === 'waiting' && held.status).toBe('held');
    const pending = trails.get(a.id)![1];
    expect(pending.stage === 'waiting' && pending.status).toBe('pending');
    expect(stages(trails.get(c.id)!)).toEqual(['arrived', 'decided']);
    for (const steps of trails.values()) for (const step of steps) expect(step.postingId).toBeNull();
    expect(trails.size).toBe(3);
  });
});

describe('payout steps (R58)', () => {
  // A batch line put in place directly: paid, due, withheld or used up by recoveries.
  function withBatch(line: Partial<SettledMerchant>, batch: Partial<SettlementBatch>) {
    const made = add(game(), 10_000);
    const s = approve(made.state, made.id);
    const full: SettledMerchant = {
      merchantId: 'm2',
      captures: 1,
      gross: 10_000,
      msc: 240,
      interchange: 150,
      margin: 90,
      refunds: 0,
      recoveries: 0,
      carried: 0,
      reserveHold: 0,
      payout: 9_760,
      recovered: 0,
      postingId: null,
      holdId: null,
      payoutPostingId: null,
      ...line,
    };
    const b: SettlementBatch = { id: 'batch-9', day: 1, minute: 700, by: 'player', paymentIds: [made.id], merchants: [full], payoutDay: 2, paidDay: null, ...batch };
    return { s: { ...s, settlement: { ...s.settlement, batches: [b] } }, id: made.id };
  }
  const last = (x: { s: GameState; id: string }) => trail(x.s, x.id).at(-1)!;

  it('is due while the batch is unpaid and money is owed, and absent when recoveries took all of it', () => {
    expect(last(withBatch({ recovered: 9_759 }, {})).stage).toBe('payoutDue');
    expect(last(withBatch({ recovered: 9_760 }, {})).stage).toBe('settled');
    expect(last(withBatch({ payout: 0 }, {})).stage).toBe('settled');
  });

  it('is withheld when the batch was paid but this line had no payout posting', () => {
    const withheld = last(withBatch({ recovered: 9_759 }, { paidDay: 2 }));
    expect(withheld.stage).toBe('payoutWithheld');
    expect(withheld.day).toBe(2);
    expect(last(withBatch({ recovered: 9_760 }, { paidDay: 2 })).stage).toBe('settled');
  });
});

describe('postings by payment (R58)', () => {
  it('names the payments each settlement and payout posting is shared by, and only them', () => {
    let s = game();
    const a = add(s, 4_000);
    const b = add(a.state, 6_000);
    const c = add(b.state, 7_000, {}, 'm1');
    s = approve(approve(approve(c.state, a.id), b.id), c.id);
    s = toOpen(settle(s), 2);
    const index = postingPayments(paymentTrails(s, P.clock));
    const batch = s.settlement.batches[0];
    const m2 = batch.merchants.find((l) => l.merchantId === 'm2')!;
    const m1 = batch.merchants.find((l) => l.merchantId === 'm1')!;
    expect(index.get(m2.postingId!)).toEqual([a.id, b.id]);
    expect(index.get(m2.payoutPostingId!)).toEqual([a.id, b.id]);
    expect(index.get(m1.postingId!)).toEqual([c.id]);
    const captureA = s.payments.items.find((p) => p.id === a.id)!.capturePostingId!;
    expect(index.get(captureA)).toEqual([a.id]);
    // The founder's starting capital belongs to no payment.
    expect(index.has(s.ledger.postings[0].id)).toBe(false);
  });
});

describe('postings by account (R58, P1)', () => {
  it('lists every posting on an account with the running balance, ending at the account’s balance', () => {
    const { s } = chargedBack();
    const entries = accountEntries(s.ledger, 'cash');
    expect(entries[0].posting.memo).toBe('Founder pays in starting capital');
    expect(entries[0].amount).toBe(P.money.startingCashPence);
    expect(entries[0].balanceAfter).toBe(P.money.startingCashPence);
    let running = 0;
    for (const e of entries) {
      running += e.amount;
      expect(e.balanceAfter).toBe(running);
      expect(e.posting.lines.some((l) => l.account === 'cash')).toBe(true);
    }
    expect(entries.at(-1)!.balanceAfter).toBe(balance(s.ledger, 'cash'));
    expect(entries.at(-1)!.amount).toBe(-(12_000 + FEE));
    expect(entries).toHaveLength(s.ledger.postings.filter((p) => p.lines.some((l) => l.account === 'cash')).length);
  });

  it('lists every account, each balance and posting count equal to its postings, over played games', () => {
    for (const seed of [1, 2, 3]) {
      let s = createInitialState(seed, BASE);
      for (let step = 0; step < 40 && s.bank.runEnd === null; step++) {
        s = tick(s, DAY_MS / 8, BASE).state;
        for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = approve(s, p.id, BASE);
        if (step % 8 === 6 && s.settlement.lastRunDay !== s.clock.day) s = settle(s, BASE);
        for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = apply(s, { type: 'acceptChargeback', payload: { chargebackId: c.id } }, BASE);
      }
      const accounts = ledgerAccounts(s);
      expect(accounts.map((a) => a.account)).toEqual([...FIXED_ACCOUNTS, ...s.merchants.flatMap((m) => [merchantAccount(m.id, 'unsettled'), merchantAccount(m.id, 'reserve')])]);
      let total = 0;
      for (const a of accounts) {
        const entries = accountEntries(s.ledger, a.account);
        expect(a.balance).toBe(balance(s.ledger, a.account));
        expect(a.balance).toBe(entries.at(-1)?.balanceAfter ?? 0);
        expect(a.postings).toBe(entries.length);
        total += a.balance;
      }
      expect(total).toBe(0);
      // Every posting a trail names exists, and every capture is followed by its trail.
      const trails = paymentTrails(s, BASE.clock);
      const ids = new Set(s.ledger.postings.map((p) => p.id));
      for (const [id, steps] of trails) {
        for (const step of steps) if (step.postingId !== null) expect(ids.has(step.postingId)).toBe(true);
        const payment = s.payments.items.find((p) => p.id === id)!;
        expect(steps.some((x) => x.stage === 'captured')).toBe(payment.status === 'captured');
      }
    }
  });

  it('counts a posting once on an account even when it has two lines there, and marks merchant accounts', () => {
    const accounts = ledgerAccounts(game());
    const cash = accounts.find((a) => a.account === 'cash')!;
    expect(cash).toEqual({ account: 'cash', merchantId: null, kind: null, balance: P.money.startingCashPence, postings: 1 });
    expect(accounts.find((a) => a.account === merchantAccount('m2', 'reserve'))).toEqual({ account: 'merchant:m2:reserve', merchantId: 'm2', kind: 'reserve', balance: 0, postings: 0 });
    const s = game();
    const ledger = {
      ...s.ledger,
      postings: [
        ...s.ledger.postings,
        { id: 'p2', seq: 2, currency: 'GBP' as const, day: 1, minute: 540, memo: 'two lines', lines: [{ account: 'cash' as const, amount: 5 }, { account: 'cash' as const, amount: 7 }, { account: 'margin' as const, amount: -12 }] },
      ],
    };
    expect(ledgerAccounts({ ...s, ledger }).find((a) => a.account === 'cash')!.postings).toBe(2);
    expect(accountEntries(ledger, 'cash').at(-1)).toMatchObject({ amount: 12, balanceAfter: P.money.startingCashPence + 12 });
  });
});

describe('money causes (R57)', () => {
  it('lists what moved money for a reason the player did not just choose, newest first, with the posting and payment', () => {
    const { s: arrived, id } = chargedBack();
    const s = apply(arrived, { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } });
    const causes = moneyCauses(s, P.clock);
    expect(causes.map((c) => c.kind)).toEqual(['chargebackRecovered', 'chargebackArrived', 'reserveHeld']);
    expect(causes.map((c) => c.key)).toEqual(['cb-1:recovered', 'cb-1:arrived', 'hold-1:held']);
    expect(causes[1].paymentId).toBe(id);
    expect(causes[1].posting!.id).toBe(s.disputes.items[0].debitPostingId);
    expect(causes[0].posting!.id).toBe(s.disputes.items[0].recovery!.postingId);
    expect(causes[2].paymentId).toBeNull();
    expect(causes[2].posting!.id).toBe(s.reserves.holds[0].postingId);
    // Payouts and settlement itself are the player's own choice, so they are not causes.
    expect(causes.some((c) => c.posting?.memo.startsWith('Payout') === true || c.posting?.memo.startsWith('Settlement') === true)).toBe(false);
  });

  it('includes refunds, releases, a won fight, collateral top-ups, fines and payout delays', () => {
    const made = add(game(10_000), 5_000);
    let s = settle(approve(made.state, made.id));
    const fraud = add(s, 6_000, { fraudulent: true }, 'm2', 'authenticated');
    s = approve(fraud.state, fraud.id);
    // The fraud's capture is never settled, so every cutoff from day 2 on (day 1's batch had run) delays m2's payout.
    s = toOpen(s, 3);
    s = apply(s, { type: 'fightChargeback', payload: { chargebackId: 'cb-1', evidence: ['threeDsResult'] } });
    s = toOpen(s, 1 + P.reserves.rollingHoldDays);
    const kinds = new Set(moneyCauses(s, P.clock).map((c) => c.kind));
    expect([...kinds].sort()).toEqual(['chargebackArrived', 'chargebackWon', 'payoutsDelayed', 'refundMade', 'reserveHeld', 'reserveReleased']);
    const delays = moneyCauses(s, P.clock).filter((c) => c.kind === 'payoutsDelayed');
    expect(delays.map((c) => c.day)).toEqual([9, 8, 7, 6, 5, 4, 3, 2]);
    const delay = delays.at(-1)!;
    expect(delay).toMatchObject({ key: 'day-2:delayed', day: 2, minute: P.clock.cutoffMinute, posting: null });

    const banked = createInitialState(1, PARAMS);
    const fined = {
      ...banked,
      bank: {
        ...banked.bank,
        assessments: [{ batchId: 'batch-1', postingId: 'p1' } as never, { batchId: 'batch-2', postingId: null } as never],
        reviews: [{ period: 2, finePostingId: 'p1' } as never, { period: 3, finePostingId: null } as never],
      },
    };
    expect(moneyCauses(fined, PARAMS.clock).map((c) => c.key)).toEqual(['batch-1:collateral', 'period-2:fine']);
  });

  it('orders causes at the same time by the order their postings were made, and a delay after them', () => {
    const { s: arrived } = chargedBack();
    // Lost by default at day 3 + evidence days' cutoff, recovered at the same minute.
    const s = toOpen(arrived, 3 + P.disputes.evidenceDays + 1);
    const causes = moneyCauses(s, P.clock);
    const recovered = causes.find((c) => c.kind === 'chargebackRecovered')!;
    expect(recovered.day).toBe(3 + P.disputes.evidenceDays);
    expect(recovered.minute).toBe(P.clock.cutoffMinute);
    expect(recovered.kind === 'chargebackRecovered' && recovered.chargeback.status).toBe('lostByDefault');
    for (let i = 1; i < causes.length; i++) {
      const [a, b] = [causes[i - 1], causes[i]];
      expect(a.day > b.day || (a.day === b.day && a.minute >= b.minute)).toBe(true);
      if (a.day === b.day && a.minute === b.minute && a.posting !== null && b.posting !== null) expect(a.posting.seq).toBeGreaterThan(b.posting.seq);
    }
  });
});
