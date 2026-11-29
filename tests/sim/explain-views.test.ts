// The ledger view and event feed in words (R58, R57, R13): a payment followed step by step with each
// posting's lines, postings on one account with the running balance, the payments a posting belongs
// to, and feed entries that name the cause, the original decision and who made it, the amounts and
// the accounts. The DOM is driven in explain.e2e.ts.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { post, type AccountId } from '../../src/sim/ledger.ts';
import type { Payment } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { FEED_SHOWN, feedEntries, feedInputsChanged } from '../../src/ui/feed.ts';
import {
  ENTRIES_SHOWN,
  FOLLOW_SHOWN,
  accountLabel,
  accountOptions,
  accountView,
  ledgerInputsChanged,
  ledgerSummary,
  lineText,
  paymentOptions,
  paymentView,
} from '../../src/ui/panels/ledger.ts';
import { withoutBank } from './steady.ts';

const P: Params = { ...withoutBank(PARAMS), disputes: { ...PARAMS.disputes, fraudDelayDays: { min: 2, max: 2 } } };
const DAY_MS = P.clock.realMsPerBusinessDay;

let ids = 0;
function apply(s: GameState, c: Omit<Command, 'id'>): GameState {
  const out = applyCommand(s, { id: `v${++ids}`, ...c } as Command, P);
  const rejected = out.events.find((e) => e.type === 'commandRejected');
  if (rejected !== undefined) throw new Error(JSON.stringify(rejected));
  return out.state;
}

function game(): GameState {
  const s = createInitialState(1, P);
  return { ...s, merchants: s.merchants.map((m) => ({ ...m, profile: { ...m.profile, refundBps: 0 } })), payments: { ...s.payments, scheduled: [], nextSeq: 1 } };
}

function add(s: GameState, amount: number, merchantId = 'm2', fraudulent = false): { state: GameState; id: string } {
  const t = createInitialState(1, P).payments.scheduled[0];
  const id = `pay-t${s.payments.nextSeq}`;
  const payment: Payment = {
    ...t,
    id,
    merchantId,
    day: s.clock.day,
    arrivalMs: s.clock.msIntoDay,
    status: 'pending',
    decision: null,
    capturePostingId: null,
    signals: { ...t.signals, amount, threeDs: 'notAuthenticated' },
    truth: { fraudulent, disputed: false },
  };
  return { state: { ...s, payments: { ...s.payments, items: [...s.payments.items, payment], nextSeq: s.payments.nextSeq + 1 } }, id };
}
const toOpen = (s: GameState, day: number) => {
  let c = s;
  while (c.clock.day < day) c = tick(c, DAY_MS - c.clock.msIntoDay, P).state;
  return c;
};

/** £120.00 of fraud at m2 approved at 10:00 on day 1, settled at 11:00, paid out on day 2, charged back and accepted on day 3. */
function story(): GameState {
  const made = add(tick(game(), DAY_MS / 8, P).state, 12_000, 'm2', true);
  let s = apply(made.state, { type: 'approvePayment', payload: { paymentId: made.id } });
  s = apply(tick(s, DAY_MS / 8, P).state, { type: 'runSettlement', payload: {} });
  return apply(toOpen(s, 3), { type: 'acceptChargeback', payload: { chargebackId: 'cb-1' } });
}

const GADGETS = 'Saffronet Gadget Depot';

describe('postings by payment (R58)', () => {
  it('follows the payment from authorisation to recovery, with each posting’s lines in pounds and pence', () => {
    const s = story();
    const v = paymentView(s, 'pay-t1', P)!;
    expect(v.heading).toBe(`pay-t1: £120.00 at ${GADGETS}`);
    expect(v.summary).toBe('Arrived Day 1 · 10:00. 9 steps, 6 postings. A settlement or payout posting covers every payment the merchant had in that batch.');
    expect(v.steps.map((x) => [x.title, x.when])).toEqual([
      ['Authorisation request', 'Day 1 · 10:00'],
      ['Approved', 'Day 1 · 10:00'],
      ['Captured', 'Day 1 · 10:00'],
      ['Settled in batch-1', 'Day 1 · 11:00'],
      ['Reserve hold hold-1', 'Day 1 · 11:00'],
      ['Payout', 'Day 2 · 09:00'],
      ['Chargeback cb-1', 'Day 3 · 09:00'],
      ['Chargeback accepted', 'Day 3 · 09:00'],
      ['Recovery', 'Day 3 · 09:00'],
    ]);
    expect(v.steps[0].text).toBe(`${GADGETS} asked to take £120.00 on a card ending ${s.payments.items[0].signals.cardLast4}.`);
    expect(v.steps[1].text).toBe('Approved by you, and captured at once into the next settlement batch.');
    expect(v.steps[2].posting).toEqual({
      id: 'p2',
      when: 'Day 1 · 10:00',
      memo: `Capture pay-t1 for ${GADGETS}`,
      lines: [
        { account: 'Owed by the card network', amount: '+£120.00 debit' },
        { account: `${GADGETS}: unsettled funds`, amount: '−£120.00 credit' },
      ],
    });
    expect(v.steps[3].text).toBe(
      `The batch settled ${GADGETS}’s 1 capture (£120.00): merchant service charge £2.88, interchange and scheme fees £1.08, your margin £1.80, reserve hold £11.71, net payout £105.41.`,
    );
    expect(v.steps[3].posting!.lines).toEqual([
      { account: 'Owed by the card network', amount: '−£120.00 credit' },
      { account: 'Your cash', amount: '+£118.92 debit' },
      { account: `${GADGETS}: unsettled funds`, amount: '+£2.88 debit' },
      { account: 'Your margin', amount: '−£1.80 credit' },
    ]);
    expect(v.steps[4].text).toBe(`£11.71 of ${GADGETS}’s payout from batch-1 held in its reserve until Day 10 · 09:00.`);
    expect(v.steps[5].text).toBe(`£105.41 paid to ${GADGETS} for batch-1.`);
    expect(v.steps[6].text).toBe('Fraud: the cardholder says they did not make it. £120.00 and the £20.00 chargeback fee left your cash at once. Evidence deadline Day 6 · 17:00.');
    expect(v.steps[7]).toEqual({ title: 'Chargeback accepted', when: 'Day 3 · 09:00', text: 'Accepted by you: the loss stands.', posting: null, shared: null });
    expect(v.steps[8].text).toBe(`£140.00 lost: £0.00 recovered from ${GADGETS}’s unsettled funds, £11.71 from its reserve, £128.29 from your cash.`);
    expect(v.steps.every((x) => x.shared === null)).toBe(true);
    expect(paymentView(s, 'pay-nope', P)).toBeNull();
  });

  it('says when a settlement or payout posting is shared with the merchant’s other payments in the batch', () => {
    let s = game();
    const a = add(s, 4_000);
    const b = add(a.state, 6_000);
    const c = add(b.state, 7_000);
    s = c.state;
    for (const id of [a.id, b.id, c.id]) s = apply(s, { type: 'approvePayment', payload: { paymentId: id } });
    s = apply(s, { type: 'runSettlement', payload: {} });
    const v = paymentView(s, a.id, P)!;
    expect(v.steps.map((x) => x.shared)).toEqual([null, null, null, 'Shared with 2 other payments.', 'Shared with 2 other payments.', null]);
    expect(v.steps[5]).toMatchObject({ title: 'Payout due', when: 'Day 2 · 09:00', posting: null });
    const two = add(game(), 1_000);
    const three = add(two.state, 2_000);
    let t = apply(apply(three.state, { type: 'approvePayment', payload: { paymentId: two.id } }), { type: 'approvePayment', payload: { paymentId: three.id } });
    t = apply(t, { type: 'runSettlement', payload: {} });
    expect(paymentView(t, two.id, P)!.steps[3].shared).toBe('Shared with 1 other payment.');
  });

  it('words a waiting, a held, a declined and an abandoned payment, which move no money', () => {
    let s = game();
    const a = add(s, 1_000);
    const b = add(a.state, 2_000);
    const c = add(b.state, 3_000);
    s = apply(apply(c.state, { type: 'holdPayment', payload: { paymentId: b.id } }), { type: 'declinePayment', payload: { paymentId: c.id } });
    expect(paymentView(s, a.id, P)!.steps[1]).toEqual({ title: 'Waiting', when: 'Now', text: 'In the authorisation queue, waiting for a decision.', posting: null, shared: null });
    expect(paymentView(s, b.id, P)!.steps[1].text).toBe('Held in the authorisation queue. Decide it before the cutoff, or it is declined as abandoned.');
    expect(paymentView(s, c.id, P)!.steps[1]).toMatchObject({ title: 'Declined', text: 'Declined by you. It earns nothing and moved no money.' });
    expect(paymentView(s, c.id, P)!.summary).toBe('Arrived Day 1 · 09:00. 2 steps, 0 postings.');
    s = toOpen(s, 2);
    expect(paymentView(s, b.id, P)!.steps[1]).toMatchObject({ title: 'Declined as abandoned', when: 'Day 1 · 17:00' });
  });

  it('lists every arrived payment newest first, with merchant, amount and status', () => {
    let s = game();
    const a = add(s, 1_000);
    const b = add(a.state, 2_550, 'm1');
    s = apply(b.state, { type: 'approvePayment', payload: { paymentId: a.id } });
    const cafe = s.merchants.find((m) => m.id === 'm1')!.name;
    expect(paymentOptions(s)).toEqual([
      { value: b.id, label: `${b.id} · ${cafe} · £25.50 · waiting` },
      { value: a.id, label: `${a.id} · ${GADGETS} · £10.00 · approved` },
    ]);
  });
});

describe('postings by account (R58)', () => {
  it('lists an account’s postings newest first with the line and the balance after each, and the payments to follow', () => {
    const s = story();
    const v = accountView(s, 'merchant:m2:reserve', P);
    expect(v.heading).toBe(`${GADGETS}: reserve`);
    expect(v.summary).toBe('Balance £0.00, the sum of its 2 postings.');
    expect(v.rows.map((r) => [r.posting.id, r.amount, r.balanceAfter, r.follow, r.covers])).toEqual([
      ['p7', '+£11.71 debit', '£0.00', ['pay-t1'], null],
      ['p4', '−£11.71 credit', '−£11.71', ['pay-t1'], null],
    ]);
    expect(accountView(game(), 'fines', P)).toEqual({ heading: 'Sponsor bank fines', summary: 'Balance £0.00. No postings yet.', rows: [] });
    const cash = accountView(s, 'cash', P);
    expect(cash.rows.at(-1)!.posting.memo).toBe('Founder pays in starting capital');
    expect(cash.rows.at(-1)!.payments).toEqual([]);
    expect(cash.rows[0].balanceAfter).toBe('£4,873.51');
  });

  it('shows the latest ENTRIES_SHOWN postings and says so only when there are more', () => {
    const many = (n: number) => {
      let s = game();
      for (let i = 0; i < n - 1; i++) {
        s = { ...s, ledger: post(s.ledger, { day: 1, minute: 540, memo: `move ${i}`, lines: [{ account: 'cash', amount: 1 }, { account: 'founderCapital', amount: -1 }] }).ledger };
      }
      return accountView(s, 'cash', P);
    };
    const exact = many(ENTRIES_SHOWN);
    expect(exact.rows).toHaveLength(ENTRIES_SHOWN);
    expect(exact.summary).toBe(`Balance £5,000.29, the sum of its ${ENTRIES_SHOWN} postings.`);
    const over = many(ENTRIES_SHOWN + 1);
    expect(over.rows).toHaveLength(ENTRIES_SHOWN);
    expect(over.summary).toBe(`Balance £5,000.30, the sum of its ${ENTRIES_SHOWN + 1} postings. Showing the latest ${ENTRIES_SHOWN}.`);
    expect(over.rows[0].posting.memo).toBe(`move ${ENTRIES_SHOWN - 1}`);
    expect(over.rows[0].balanceAfter).toBe('£5,000.30');
  });

  it('offers to follow each payment of a posting up to FOLLOW_SHOWN of them, and counts them past that', () => {
    const batchOf = (n: number) => {
      let s = game();
      const made: string[] = [];
      for (let i = 0; i < n; i++) {
        const x = add(s, 1_000 + i);
        made.push(x.id);
        s = apply(x.state, { type: 'approvePayment', payload: { paymentId: x.id } });
      }
      s = apply(s, { type: 'runSettlement', payload: {} });
      return { row: accountView(s, 'margin', P).rows[0], made };
    };
    const at = batchOf(FOLLOW_SHOWN);
    expect(at.row.follow).toEqual(at.made);
    expect(at.row.covers).toBeNull();
    const past = batchOf(FOLLOW_SHOWN + 1);
    expect(past.row.payments).toEqual(past.made);
    expect(past.row.follow).toEqual([]);
    expect(past.row.covers).toBe(`Covers ${FOLLOW_SHOWN + 1} payments; follow one from the payment list.`);
  });

  it('names every account, and lists each with its balance and posting count', () => {
    const s = story();
    expect(accountLabel(s, 'cash')).toBe('Your cash');
    expect(accountLabel(s, 'networkSettlement')).toBe('Owed by the card network');
    expect(accountLabel(s, 'collateral')).toBe('Collateral held by the sponsor bank');
    expect(accountLabel(s, 'merchant:m2:unsettled')).toBe(`${GADGETS}: unsettled funds`);
    const options = accountOptions(s);
    expect(options.slice(0, 3)).toEqual([
      { value: 'cash', label: 'Your cash: £4,873.51, 4 postings' },
      { value: 'founderCapital', label: 'Founder capital: −£5,000.00, 1 posting' },
      { value: 'networkSettlement', label: 'Owed by the card network: £0.00, 2 postings' },
    ]);
    expect(options).toHaveLength(13 + 2 * s.merchants.length);
    expect(accountLabel(s, 'coaching')).toBe('Staff coaching');
    expect(options.map((o) => o.label).every((l) => !l.includes('undefined'))).toBe(true);
  });

  it('marks each line’s side in words as well as by sign', () => {
    expect(lineText(1)).toBe('+£0.01 debit');
    expect(lineText(-1)).toBe('−£0.01 credit');
    expect(lineText(124_000)).toBe('+£1,240.00 debit');
  });

  it('says the whole ledger balances, and by how much it would be out', () => {
    expect(ledgerSummary(story())).toBe('7 postings. Every posting balances: its debits (+) and credits (−) sum to £0.00, and so does the whole ledger. Every balance the game shows is summed from these postings.');
    const s = game();
    const broken = { ...s, ledger: { ...s.ledger, postings: [{ ...s.ledger.postings[0], lines: [{ account: 'cash' as AccountId, amount: 3 }] }] } };
    expect(ledgerSummary(broken)).toBe('1 posting. The ledger is out by 3 pence. Every balance the game shows is summed from these postings.');
  });
});

describe('the event feed (R57)', () => {
  it('names the cause, the original decision and who made it, the amounts and the accounts', () => {
    const entries = feedEntries(story(), P);
    expect(entries.map((e) => [e.key, e.when, e.title, e.paymentId])).toEqual([
      ['cb-1:recovered', 'Day 3 · 09:00', 'Chargeback cb-1 recovered: £128.29 from your cash', 'pay-t1'],
      ['cb-1:arrived', 'Day 3 · 09:00', 'Chargeback cb-1: £140.00 from your cash', 'pay-t1'],
      ['hold-1:held', 'Day 1 · 11:00', `Reserve hold: £11.71 from ${GADGETS}`, null],
    ]);
    expect(entries[0].text).toBe(`It was accepted by you. £140.00 lost: £0.00 recovered from ${GADGETS}’s unsettled funds, £11.71 from its reserve, £128.29 from your cash. pay-t1 was approved by you on Day 1 · 10:00.`);
    expect(entries[1].text).toBe(
      `The cardholder’s bank charged back pay-t1 at ${GADGETS}: Fraud: the cardholder says they did not make it. pay-t1 was approved by you on Day 1 · 10:00. £120.00 and the £20.00 chargeback fee left your cash at once. Respond by Day 6 · 17:00.`,
    );
    expect(entries[1].accounts).toEqual([
      { account: 'Chargeback losses', amount: '+£120.00 debit' },
      { account: 'Chargeback fees', amount: '+£20.00 debit' },
      { account: 'Your cash', amount: '−£140.00 credit' },
    ]);
    expect(entries[2].text).toBe(`Settlement batch-1, which you ran, held £11.71 of ${GADGETS}’s payout in its rolling reserve, until Day 10 · 09:00. The reserve is the merchant’s money, held by you to cover its chargebacks.`);
  });

  it('explains a loss by default', () => {
    const made = add(tick(game(), DAY_MS / 8, P).state, 12_000, 'm2', true);
    let s = apply(made.state, { type: 'approvePayment', payload: { paymentId: made.id } });
    s = toOpen(apply(s, { type: 'runSettlement', payload: {} }), 7);
    const entry = feedEntries(s, P).find((e) => e.key === 'cb-1:recovered')!;
    expect(entry.when).toBe('Day 6 · 17:00');
    expect(entry.text).toBe(
      `It was lost by default: deadline missed, held by you. £140.00 lost: £0.00 recovered from ${GADGETS}’s unsettled funds, £11.71 from its reserve, £128.29 from your cash. pay-t1 was approved by you on Day 1 · 10:00.`,
    );
  });

  it('explains a reserve release', () => {
    const made = add(game(), 10_000);
    let s = apply(made.state, { type: 'approvePayment', payload: { paymentId: made.id } });
    s = toOpen(apply(s, { type: 'runSettlement', payload: {} }), 1 + P.reserves.rollingHoldDays);
    const entry = feedEntries(s, P).find((e) => e.key === 'hold-1:released')!;
    expect(entry.title).toBe(`Reserve released: £9.76 to ${GADGETS}`);
    expect(entry.when).toBe('Day 10 · 09:00');
    expect(entry.text).toBe(`Hold hold-1, taken from ${GADGETS}’s payout in batch-1 on Day 1 (a settlement you ran), reached the end of its hold, so what was left of it was paid back from its reserve out of your cash.`);
    expect(entry.accounts).toEqual([
      { account: `${GADGETS}: reserve`, amount: '+£9.76 debit' },
      { account: 'Your cash', amount: '−£9.76 credit' },
    ]);
  });

  it('names the player as who ran a hold\'s settlement even once the batch record is gone', () => {
    const made = add(game(), 10_000);
    let s = apply(made.state, { type: 'approvePayment', payload: { paymentId: made.id } });
    s = toOpen(apply(s, { type: 'runSettlement', payload: {} }), 1 + P.reserves.rollingHoldDays);
    const gone = { ...s, settlement: { ...s.settlement, batches: [] } };
    const entry = feedEntries(gone, P).find((e) => e.key === 'hold-1:released')!;
    expect(entry.text).toContain('in batch-1 on Day 1 (a settlement you ran), reached');
  });

  it('explains payouts delayed by a missed cutoff, which move no money yet', () => {
    const made = add(game(), 3_000);
    const s = toOpen(apply(made.state, { type: 'approvePayment', payload: { paymentId: made.id } }), 2);
    const entry = feedEntries(s, P).find((e) => e.key === 'day-1:delayed')!;
    expect(entry.title).toBe('Payouts delayed: £26.35');
    expect(entry.text).toBe(
      `Settlement was not run before the Day 1 cutoff, so £26.35 of payouts are paid a business day late (${GADGETS} £26.35). Each merchant lost ${P.merchants.latePayoutPenalty} satisfaction points. No money has moved yet.`,
    );
    expect(entry.accounts).toEqual([]);
    expect(entry.when).toBe('Day 1 · 17:00');
    expect(entry.paymentId).toBeNull();
  });

  it('lists at most FEED_SHOWN entries, the newest', () => {
    const withHolds = (n: number) => {
      let s = game();
      const holds = [];
      for (let i = 0; i < n; i++) {
        const made = post(s.ledger, { day: 1, minute: 600, memo: `hold ${i + 1}`, lines: [{ account: 'merchant:m2:unsettled', amount: 100 }, { account: 'merchant:m2:reserve', amount: -100 }] });
        s = { ...s, ledger: made.ledger };
        holds.push({ id: `hold-${i + 1}`, merchantId: 'm2', kind: 'rolling' as const, amount: 100, batchId: 'batch-1', takenDay: 1, postingId: made.posting.id, releaseDay: 10, releasedDay: null, releasePostingId: null });
      }
      return feedEntries({ ...s, reserves: { ...s.reserves, holds } }, P);
    };
    expect(withHolds(FEED_SHOWN)).toHaveLength(FEED_SHOWN);
    expect(withHolds(FEED_SHOWN + 1)).toHaveLength(FEED_SHOWN);
    expect(withHolds(FEED_SHOWN + 1)[0].key).toBe(`hold-${FEED_SHOWN + 1}:held`);
    expect(withHolds(FEED_SHOWN + 1).at(-1)!.key).toBe('hold-2:held');
    expect(feedEntries(game(), P)).toEqual([]);
  });
});

describe('redrawing (R58)', () => {
  it('redraws the ledger and the feed only when a record they read changes', () => {
    const s = game();
    expect(ledgerInputsChanged(null, s)).toBe(true);
    expect(feedInputsChanged(null, s)).toBe(true);
    const later = { ...s, clock: { day: 1, msIntoDay: 5 } };
    expect(ledgerInputsChanged(s, later)).toBe(false);
    expect(feedInputsChanged(s, later)).toBe(false);
    for (const key of ['ledger', 'payments', 'settlement', 'reserves', 'refunds', 'disputes', 'merchants'] as const) {
      expect(ledgerInputsChanged(s, { ...s, [key]: Array.isArray(s[key]) ? [...(s[key] as unknown[])] : { ...(s[key] as object) } })).toBe(true);
    }
    for (const key of ['ledger', 'disputes', 'reserves', 'refunds', 'bank', 'settlement', 'merchants'] as const) {
      expect(feedInputsChanged(s, { ...s, [key]: Array.isArray(s[key]) ? [...(s[key] as unknown[])] : { ...(s[key] as object) } })).toBe(true);
    }
  });
});
