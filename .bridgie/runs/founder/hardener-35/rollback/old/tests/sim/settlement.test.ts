// Settlement (R33, R35, P2): the daily batch before the cutoff, fees rounded once per merchant
// batch, the processor's margin, net payouts at the next business day's open, and the one-day delay
// with a satisfaction cost when the cutoff passes without a run.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params, type ReserveSetting } from '../../src/params/params.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import { balance, merchantAccount, trialBalance } from '../../src/sim/ledger.ts';
import type { Merchant } from '../../src/sim/merchants.ts';
import type { Payment } from '../../src/sim/payments.ts';
import { holdRemaining, reserveHeld } from '../../src/sim/reserves.ts';
import { merchantSettlement, settlementPreview, unsettledCaptures } from '../../src/sim/settlement.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { withoutBank } from './steady.ts';

const P = withoutBank(PARAMS);
const DAY_MS = P.clock.realMsPerBusinessDay;
const NO_RESERVE: ReserveSetting = { kind: 'rolling', bps: 0 };

let ids = 0;
const run = (): Command => ({ id: `run-${++ids}`, type: 'runSettlement', payload: {} });

/** Applies a command and fails the test if it was not applied. */
function apply(s: GameState, command: Command, params: Params = P): { state: GameState; events: readonly SimEvent[] } {
  const out = applyCommand(s, command, params);
  const rejected = out.events.find((e) => e.type === 'commandRejected');
  if (rejected !== undefined) throw new Error(`rejected: ${JSON.stringify(rejected)}`);
  return out;
}

/**
 * A game on day 1 with nothing scheduled, the starting merchants changed by `merchants`, and each
 * of `captures` arrived and approved: m1 is the café (1.50% charge), m2 the electronics shop (2.40%).
 */
function game(captures: { merchantId: string; amount: number }[], merchants: Record<string, Partial<Merchant>> = {}): GameState {
  const base = createInitialState(1, P);
  const template = [...base.payments.items, ...base.payments.scheduled][0];
  let s: GameState = {
    ...base,
    merchants: base.merchants.map((m) => ({ ...m, reserve: NO_RESERVE, ...merchants[m.id] })),
    payments: {
      scheduled: [],
      items: captures.map(
        (c, i): Payment => ({
          ...template,
          id: `pay-${i + 1}`,
          merchantId: c.merchantId,
          day: 1,
          arrivalMs: 0,
          status: 'pending',
          decision: null,
          capturePostingId: null,
          signals: { ...template.signals, amount: c.amount },
          truth: { fraudulent: false, disputed: false },
        }),
      ),
      nextSeq: 1000,
    },
  };
  for (const p of s.payments.items) s = apply(s, { id: `approve-${p.id}`, type: 'approvePayment', payload: { paymentId: p.id } }).state;
  return s;
}

/** Moves to the open of the next business day. */
const toNextOpen = (s: GameState) => tick(s, DAY_MS - s.clock.msIntoDay, P);
const cash = (s: GameState) => balance(s.ledger, 'cash');
const unsettled = (s: GameState, id: string) => balance(s.ledger, merchantAccount(id, 'unsettled'));
const sat = (s: GameState, id: string) => s.merchants.find((m) => m.id === id)!.satisfaction;
const START_CASH = P.money.startingCashPence;

describe('settlement batch (R33)', () => {
  it('batches the captures, takes the fees, credits the margin and owes each merchant its net payout', () => {
    // m1: £50.00 + £23.33 = £73.33 at 1.50% = 109.995 → £1.10; interchange 0.90% = 65.997 → £0.66.
    // m2: £180.00 at 2.40% = £4.32; interchange £1.62.
    let s = game([
      { merchantId: 'm1', amount: 5_000 },
      { merchantId: 'm2', amount: 18_000 },
      { merchantId: 'm1', amount: 2_333 },
    ]);
    s = tick(s, 60_000, P).state;
    const before = s.ledger.postings.length;
    const out = apply(s, run());
    s = out.state;
    const [m1, m2] = s.settlement.batches[0].merchants;
    expect(m1).toMatchObject({ merchantId: 'm1', captures: 2, gross: 7_333, msc: 110, interchange: 66, margin: 44, reserveHold: 0, payout: 7_223, holdId: null, payoutPostingId: null });
    expect(m2).toMatchObject({ merchantId: 'm2', captures: 1, gross: 18_000, msc: 432, interchange: 162, margin: 270, reserveHold: 0, payout: 17_568 });
    expect(s.settlement.batches[0]).toMatchObject({ id: 'batch-1', day: 1, minute: 780, by: 'player', paymentIds: ['pay-1', 'pay-2', 'pay-3'], payoutDay: 2, paidDay: null });
    expect(s.settlement.lastRunDay).toBe(1);
    // One posting per merchant: the network pays the captures less its fees into cash, and the
    // merchant is charged its service charge, of which the margin is yours.
    expect(s.ledger.postings.slice(before).map((p) => p.lines)).toEqual([
      [
        { account: 'networkSettlement', amount: -7_333 },
        { account: 'cash', amount: 7_267 },
        { account: 'merchant:m1:unsettled', amount: 110 },
        { account: 'margin', amount: -44 },
      ],
      [
        { account: 'networkSettlement', amount: -18_000 },
        { account: 'cash', amount: 17_838 },
        { account: 'merchant:m2:unsettled', amount: 432 },
        { account: 'margin', amount: -270 },
      ],
    ]);
    expect(balance(s.ledger, 'networkSettlement')).toBe(0);
    expect(balance(s.ledger, 'margin')).toBe(-314);
    expect(cash(s)).toBe(START_CASH + 7_267 + 17_838);
    // Until the payout, the net payout is what the merchant is owed.
    expect(unsettled(s, 'm1')).toBe(-7_223);
    expect(unsettled(s, 'm2')).toBe(-17_568);
    expect(out.events).toContainEqual({ type: 'settlementRan', batchId: 'batch-1', day: 1, payoutDay: 2, captures: 3, payout: 24_791, margin: 314 });
    expect(trialBalance(s.ledger)).toBe(0n);
  });

  it('pays the merchants at the open of the next business day, and not before', () => {
    let s = apply(game([{ merchantId: 'm1', amount: 10_000 }]), run()).state;
    const afterRun = cash(s);
    s = tick(s, DAY_MS - s.clock.msIntoDay - 1, P).state;
    expect(s.clock.day).toBe(1);
    expect(cash(s)).toBe(afterRun);
    const out = tick(s, 1, P);
    s = out.state;
    expect(s.clock.day).toBe(2);
    // £100.00 at 1.50% is £1.50, so the payout is £98.50.
    const payout = s.ledger.postings.find((p) => p.memo.startsWith('Payout'))!;
    expect(payout).toMatchObject({ day: 2, minute: 540 });
    expect(payout.lines).toEqual([
      { account: 'merchant:m1:unsettled', amount: 9_850 },
      { account: 'cash', amount: -9_850 },
    ]);
    expect(out.events).toContainEqual({ type: 'payoutPaid', batchId: 'batch-1', merchantId: 'm1', amount: 9_850, postingId: payout.id });
    expect(out.events.findIndex((e) => e.type === 'payoutPaid')).toBeGreaterThan(out.events.findIndex((e) => e.type === 'dayStarted'));
    expect(cash(s)).toBe(afterRun - 9_850);
    expect(unsettled(s, 'm1')).toBe(0);
    expect(s.settlement.batches[0].paidDay).toBe(2);
    expect(s.settlement.batches[0].merchants[0].payoutPostingId).toBe(payout.id);
    // Paid once only.
    s = toNextOpen(s).state;
    expect(s.ledger.postings.filter((p) => p.memo.startsWith('Payout'))).toHaveLength(1);
    expect(cash(s)).toBe(afterRun - 9_850);
  });

  it('rounds each fee half-up once on the merchant’s batch total, not per payment', () => {
    // 33p + 33p + 34p = £1.00: 1.50% is 1.5p → 2p, and 0.90% is 0.9p → 1p, so the margin is 1p.
    // Per payment it would be 0p + 0p + 1p = 1p of charge.
    const s = apply(game([{ merchantId: 'm1', amount: 33 }, { merchantId: 'm1', amount: 33 }, { merchantId: 'm1', amount: 34 }]), run()).state;
    expect(s.settlement.batches[0].merchants[0]).toMatchObject({ gross: 100, msc: 2, interchange: 1, margin: 1, payout: 98 });
    // 99p: 1.485p → 1p and 0.891p → 1p, so the margin is zero and the posting carries no margin line.
    const t = apply(game([{ merchantId: 'm1', amount: 99 }]), run()).state;
    expect(t.settlement.batches[0].merchants[0]).toMatchObject({ gross: 99, msc: 1, interchange: 1, margin: 0, payout: 98 });
    expect(t.ledger.postings.at(-1)!.lines).toEqual([
      { account: 'networkSettlement', amount: -99 },
      { account: 'cash', amount: 98 },
      { account: 'merchant:m1:unsettled', amount: 1 },
    ]);
  });

  it('takes the reserve holdback from the payout after the service charge', () => {
    // £73.33 less £1.10 is £72.23 before the reserve; 10% of it is 722.3 → £7.22.
    const s = apply(game([{ merchantId: 'm1', amount: 5_000 }, { merchantId: 'm1', amount: 2_333 }], { m1: { reserve: { kind: 'rolling', bps: 1_000 } } }), run()).state;
    const line = s.settlement.batches[0].merchants[0];
    expect(line).toMatchObject({ gross: 7_333, msc: 110, reserveHold: 722, payout: 6_501, holdId: 'hold-1' });
    expect(reserveHeld(s.ledger, 'm1')).toBe(722);
    expect(unsettled(s, 'm1')).toBe(-6_501);
  });

  it('settles only captures no batch has taken: later captures wait for the next business day', () => {
    let s = game([{ merchantId: 'm1', amount: 1_000 }]);
    s = apply(s, run()).state;
    // A second run the same day is refused, and says why.
    const again = applyCommand(s, run(), P);
    expect(again.state).toBe(s);
    expect(again.events[0]).toEqual({ type: 'commandRejected', id: `run-${ids}`, reason: "settlement already ran on day 1; later captures go in the next business day's batch" });
    // A payment captured after the run is not in today's batch.
    const template = s.payments.items[0];
    s = { ...s, payments: { ...s.payments, items: [...s.payments.items, { ...template, id: 'pay-late', status: 'pending', decision: null, capturePostingId: null, signals: { ...template.signals, amount: 2_000 } }] } };
    s = apply(s, { id: 'late', type: 'approvePayment', payload: { paymentId: 'pay-late' } }).state;
    expect(unsettledCaptures(s).map((p) => p.id)).toEqual(['pay-late']);
    // Not delayed: today's batch already ran, so nothing slips at the cutoff.
    const cutoff = toNextOpen(s);
    expect(cutoff.events.some((e) => e.type === 'payoutsDelayed')).toBe(false);
    expect(sat(cutoff.state, 'm1')).toBe(80);
    s = cutoff.state;
    s = apply(s, run()).state;
    expect(s.settlement.batches.map((b) => [b.id, b.day, b.payoutDay, b.paymentIds])).toEqual([
      ['batch-1', 1, 2, ['pay-1']],
      ['batch-2', 2, 3, ['pay-late']],
    ]);
  });

  it('settles captures in the order they were captured, whatever order they arrived in', () => {
    let s = game([]);
    const template = createInitialState(1, P).payments.scheduled[0];
    const pending = (id: string): Payment => ({ ...template, id, merchantId: 'm1', status: 'pending', decision: null, capturePostingId: null });
    s = { ...s, payments: { ...s.payments, items: [pending('pay-a'), pending('pay-b'), pending('pay-c')] } };
    for (const id of ['pay-c', 'pay-a', 'pay-b']) s = apply(s, { id: `ok-${id}`, type: 'approvePayment', payload: { paymentId: id } }).state;
    expect(unsettledCaptures(s).map((p) => p.id)).toEqual(['pay-c', 'pay-a', 'pay-b']);
  });

  it('runs an empty batch when there is nothing to settle, and pays nobody', () => {
    let s = game([]);
    const out = apply(s, run());
    s = out.state;
    expect(out.events).toContainEqual({ type: 'settlementRan', batchId: 'batch-1', day: 1, payoutDay: 2, captures: 0, payout: 0, margin: 0 });
    expect(s.settlement.batches[0].merchants).toEqual([]);
    expect(s.ledger.postings).toHaveLength(1);
    s = toNextOpen(s).state;
    expect(s.ledger.postings).toHaveLength(1);
    expect(s.settlement.batches[0].paidDay).toBe(2);
  });

  it('does not post a payout of nothing', () => {
    // A merchant charged 100% of its captures is owed nothing, so no payout is posted.
    const free: Params = { ...P, merchants: { ...P.merchants, types: { ...P.merchants.types, cafe: { ...P.merchants.types.cafe, mscBps: 10_000 } } } };
    let s = game([{ merchantId: 'm1', amount: 500 }]);
    s = apply(s, run(), free).state;
    expect(s.settlement.batches[0].merchants[0]).toMatchObject({ gross: 500, msc: 500, payout: 0 });
    const posted = s.ledger.postings.length;
    s = tick(s, DAY_MS - s.clock.msIntoDay, free).state;
    expect(s.ledger.postings).toHaveLength(posted);
    expect(s.settlement.batches[0].paidDay).toBe(2);
    expect(s.settlement.batches[0].merchants[0].payoutPostingId).toBeNull();
  });

  it('refuses a settlement command with options, and applies a repeated id once', () => {
    const s = game([{ merchantId: 'm1', amount: 1_000 }]);
    for (const payload of [{ day: 1 }, null, [], 'now']) {
      const out = applyCommand(s, { id: 'odd', type: 'runSettlement', payload } as unknown as Command, P);
      expect(out.state).toBe(s);
      expect(out.events).toEqual([{ type: 'commandRejected', id: 'odd', reason: 'settlement takes no options' }]);
    }
    const once = apply(s, { id: 'same', type: 'runSettlement', payload: {} }).state;
    const twice = applyCommand(once, { id: 'same', type: 'runSettlement', payload: {} }, P);
    expect(twice.state).toBe(once);
    expect(twice.events).toEqual([{ type: 'commandIgnored', id: 'same', reason: 'already applied' }]);
  });

  it('previews exactly what a run would settle', () => {
    const s = game([{ merchantId: 'm2', amount: 18_000 }, { merchantId: 'm1', amount: 650 }]);
    const preview = settlementPreview(s, P);
    expect(preview.map((l) => l.merchantId)).toEqual(['m1', 'm2']);
    const ran = apply(s, run()).state.settlement.batches[0].merchants;
    const strip = (l: (typeof ran)[number]) => Object.fromEntries(Object.entries(l).filter(([k]) => !['postingId', 'holdId', 'payoutPostingId', 'recovered'].includes(k)));
    expect(ran.map(strip)).toEqual(preview);
  });

  it('works the line out from the merchant’s charge, its reserve and what it already holds', () => {
    const merchant = { ...createInitialState(1, P).merchants[1], reserve: { kind: 'fixed', targetPence: 1_000 } } as Merchant;
    const capture = (amount: number) => ({ signals: { amount } }) as Payment;
    // £200.00 at 2.40% is £4.80, leaving £195.20; 20% is £39.04 but only £10.00 − £7.00 is still to hold.
    expect(merchantSettlement(merchant, [capture(20_000)], 700, P)).toEqual({
      merchantId: 'm2',
      captures: 1,
      gross: 20_000,
      msc: 480,
      interchange: 180,
      margin: 300,
      refunds: 0,
      recoveries: 0,
      carried: 0,
      reserveHold: 300,
      payout: 19_220,
    });
  });
});

describe('missed cutoff (R35)', () => {
  it('moves the payouts one business day later, costs each affected merchant satisfaction and says who and how much', () => {
    let s = game([{ merchantId: 'm1', amount: 10_000 }], { m2: { satisfaction: 70 } });
    s = tick(s, DAY_MS - 1, P).state;
    const out = tick(s, 1, P);
    s = out.state;
    expect(out.events).toContainEqual({ type: 'payoutsDelayed', day: 1, earliestPayoutDay: 3, merchants: [{ merchantId: 'm1', payout: 9_850 }], total: 9_850 });
    expect(out.events).toContainEqual({ type: 'merchantSatisfactionChanged', merchantId: 'm1', from: 80, to: 70, cause: 'latePayout', day: 1 });
    // The delay is told at the cutoff, before the next day opens.
    const types = out.events.map((e) => e.type);
    expect(types.indexOf('payoutsDelayed')).toBeGreaterThan(types.indexOf('dayEnded'));
    expect(types.indexOf('payoutsDelayed')).toBeLessThan(types.indexOf('dayStarted'));
    expect(s.settlement.missed).toEqual([{ day: 1, merchants: [{ merchantId: 'm1', payout: 9_850 }], total: 9_850 }]);
    // A merchant with nothing to settle is not delayed.
    expect(sat(s, 'm1')).toBe(70);
    expect(sat(s, 'm2')).toBe(70);
    expect(unsettledCaptures(s).map((p) => p.id)).toEqual(['pay-1']);
    // Run on day 2: paid at the open of day 3, a business day later than a day-1 run would pay.
    s = apply(s, run()).state;
    expect(s.settlement.batches[0]).toMatchObject({ day: 2, payoutDay: 3, paymentIds: ['pay-1'] });
    s = toNextOpen(s).state;
    expect(s.clock.day).toBe(3);
    expect(unsettled(s, 'm1')).toBe(0);
  });

  it('delays every merchant waiting, with each one’s payout, and again for every cutoff missed', () => {
    let s = game([
      { merchantId: 'm1', amount: 10_000 },
      { merchantId: 'm2', amount: 18_000 },
    ]);
    const first = toNextOpen(s);
    expect(first.events).toContainEqual({
      type: 'payoutsDelayed',
      day: 1,
      earliestPayoutDay: 3,
      merchants: [
        { merchantId: 'm1', payout: 9_850 },
        { merchantId: 'm2', payout: 17_568 },
      ],
      total: 27_418,
    });
    s = toNextOpen(toNextOpen(first.state).state).state;
    expect(s.clock.day).toBe(4);
    expect(s.settlement.missed.map((x) => [x.day, x.total])).toEqual([
      [1, 27_418],
      [2, 27_418],
      [3, 27_418],
    ]);
    expect(sat(s, 'm1')).toBe(50);
    expect(sat(s, 'm2')).toBe(50);
  });

  it('does not delay a batch run before the cutoff, even in its last moment', () => {
    let s = game([{ merchantId: 'm1', amount: 10_000 }]);
    s = tick(s, DAY_MS - 1, P).state;
    expect(s.clock.day).toBe(1);
    s = apply(s, run()).state;
    const out = tick(s, 1, P);
    expect(out.events.some((e) => e.type === 'payoutsDelayed' || e.type === 'merchantSatisfactionChanged')).toBe(false);
    expect(out.state.settlement.missed).toEqual([]);
    expect(sat(out.state, 'm1')).toBe(80);
    expect(unsettled(out.state, 'm1')).toBe(0);
  });

  it('keeps satisfaction at 0 or more, and says nothing when there is nothing left to lose', () => {
    let s = game([{ merchantId: 'm1', amount: 1_000 }, { merchantId: 'm2', amount: 1_000 }], { m1: { satisfaction: 4 }, m2: { satisfaction: 0 } });
    const out = toNextOpen(s);
    s = out.state;
    expect(sat(s, 'm1')).toBe(0);
    expect(sat(s, 'm2')).toBe(0);
    const changes = out.events.filter((e) => e.type === 'merchantSatisfactionChanged');
    expect(changes).toEqual([{ type: 'merchantSatisfactionChanged', merchantId: 'm1', from: 4, to: 0, cause: 'latePayout', day: 1 }]);
    // Exactly the penalty: 10 → 0.
    const t = toNextOpen(game([{ merchantId: 'm1', amount: 1_000 }], { m1: { satisfaction: 10 } })).state;
    expect(sat(t, 'm1')).toBe(0);
    const u = toNextOpen(game([{ merchantId: 'm1', amount: 1_000 }], { m1: { satisfaction: 11 } })).state;
    expect(sat(u, 'm1')).toBe(1);
  });

  it('is silent when nothing was waiting to settle', () => {
    const out = toNextOpen(game([]));
    expect(out.events.some((e) => e.type === 'payoutsDelayed')).toBe(false);
    expect(out.state.settlement.missed).toEqual([]);
    expect(out.state.merchants.map((m) => m.satisfaction)).toEqual([80, 80]);
  });
});

// A small seeded generator for the property runs, separate from the game's own.
function rand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('random play (P1, P2)', () => {
  it('balances after every step, and accounts for every merchant’s captures to the penny', () => {
    const r = rand(20261128);
    const settings: ReserveSetting[] = [...P.reserves.choices];
    for (let game = 0; game < 40; game++) {
      let s = createInitialState(Math.floor(r() * 2 ** 32), P);
      let n = 0;
      const captured = new Map<string, number>();
      const days = 3 + Math.floor(r() * 12);
      while (s.clock.day <= days) {
        const roll = r();
        let out: { state: GameState; events: readonly SimEvent[] };
        const queue = s.payments.items.filter((p) => p.status === 'pending');
        if (roll < 0.45 && queue.length > 0) {
          const p = queue[Math.floor(r() * queue.length)];
          out = applyCommand(s, { id: `c${n++}`, type: r() < 0.8 ? 'approvePayment' : 'declinePayment', payload: { paymentId: p.id } }, P);
        } else if (roll < 0.55) {
          out = applyCommand(s, { id: `c${n++}`, type: 'runSettlement', payload: {} }, P);
        } else if (roll < 0.6) {
          const m = s.merchants[Math.floor(r() * s.merchants.length)];
          out = applyCommand(s, { id: `c${n++}`, type: 'setReserve', payload: { merchantId: m.id, reserve: settings[Math.floor(r() * settings.length)] } }, P);
        } else {
          out = tick(s, 1 + Math.floor(r() * 50_000), P);
        }
        s = out.state;
        for (const e of out.events) if (e.type === 'paymentCaptured') captured.set(e.merchantId, (captured.get(e.merchantId) ?? 0) + e.amount);
        expect(trialBalance(s.ledger)).toBe(0n);
      }
      let marginTotal = 0;
      for (const m of s.merchants) {
        const lines = s.settlement.batches.flatMap((b) => b.merchants.filter((l) => l.merchantId === m.id).map((l) => ({ ...l, paid: b.paidDay !== null })));
        const payouts = lines.filter((l) => l.paid).reduce((sum, l) => sum + l.payout - l.recovered, 0);
        const released = s.reserves.holds.filter((h) => h.merchantId === m.id && h.releasedDay !== null).reduce((sum, h) => sum + holdRemaining(s.reserves, h), 0);
        const margin = lines.reduce((sum, l) => sum + l.margin, 0);
        const interchange = lines.reduce((sum, l) => sum + l.interchange, 0);
        const refunded = s.refunds.items.filter((x) => x.merchantId === m.id).reduce((sum, x) => sum + x.amount, 0);
        const lost = s.disputes.items.filter((c) => c.merchantId === m.id && c.recovery !== null);
        const recovered = lost.reduce((sum, c) => sum + c.amount + c.fee, 0);
        const fromCash = lost.reduce((sum, c) => sum + c.recovery!.fromCash, 0);
        marginTotal += margin;
        // P2: captured + covered from cash = paid out (payouts and released reserve) + unsettled + reserve held + margin
        // + interchange + returned to cardholders (refunds, and lost chargebacks with their fees).
        expect((captured.get(m.id) ?? 0) + fromCash).toBe(payouts + released - unsettled(s, m.id) + reserveHeld(s.ledger, m.id) + margin + interchange + refunded + recovered);
      }
      expect(0 - balance(s.ledger, 'margin')).toBe(marginTotal);
    }
  });
});
