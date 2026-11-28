// Merchant reserves (R36, P5): rolling and fixed holds taken from payouts, each shown as it is held
// and released, released exactly once and never before its hold period ends; the reserve set at
// sign-up and changed later from the merchant panel's command.
import { describe, expect, it } from 'vitest';
import { PARAMS, type ReserveSetting } from '../../src/params/params.ts';
import { steady } from './steady.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import { balance, merchantAccount, trialBalance } from '../../src/sim/ledger.ts';
import { createStartingMerchants, type Merchant } from '../../src/sim/merchants.ts';
import type { Payment } from '../../src/sim/payments.ts';
import { holdbackFor, holdReleaseDay, holdRemaining, holdWaitsForChargebacks, parseReserveSetting, reserveChangeCount, reserveHeld, takeHold, type ReserveHold } from '../../src/sim/reserves.ts';
import { createRng } from '../../src/sim/rng.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const P = steady(PARAMS);
const R = P.reserves;
const DAY_MS = P.clock.realMsPerBusinessDay;
const ROLLING_10: ReserveSetting = { kind: 'rolling', bps: 1_000 };

let n = 0;
function apply(s: GameState, command: Omit<Command, 'id'>): { state: GameState; events: readonly SimEvent[] } {
  const out = applyCommand(s, { id: `r${++n}`, ...command } as Command, P);
  const rejected = out.events.find((e) => e.type === 'commandRejected');
  if (rejected !== undefined) throw new Error(`rejected: ${JSON.stringify(rejected)}`);
  return out;
}
const run = (s: GameState) => apply(s, { type: 'runSettlement', payload: {} });
const toNextOpen = (s: GameState) => tick(s, DAY_MS - s.clock.msIntoDay, P);
const held = (s: GameState, id = 'm1') => reserveHeld(s.ledger, id);
const m = (s: GameState, id = 'm1') => s.merchants.find((x) => x.id === id)!;

/** Day 1 with nothing scheduled and m1 (the café, 1.50% charge) set to `reserve`. */
function game(reserve: ReserveSetting, merchant: Partial<Merchant> = {}): GameState {
  const base = createInitialState(1, P);
  return {
    ...base,
    merchants: base.merchants.map((x) => (x.id === 'm1' ? { ...x, reserve, ...merchant } : x)),
    payments: { ...base.payments, scheduled: [] },
  };
}

/** Captures `amount` for m1 now. */
function capture(s: GameState, amount: number): GameState {
  const template = createInitialState(1, P).payments.scheduled[0];
  const id = `pay-x${s.payments.nextSeq}`;
  const payment: Payment = { ...template, id, merchantId: 'm1', status: 'pending', decision: null, capturePostingId: null, signals: { ...template.signals, amount } };
  const next = { ...s, payments: { ...s.payments, items: [...s.payments.items, payment], nextSeq: s.payments.nextSeq + 1 } };
  return apply(next, { type: 'approvePayment', payload: { paymentId: id } }).state;
}

/** Captures `amount` for m1, runs settlement and moves to the next open. */
function settleDay(s: GameState, amount: number): { state: GameState; events: SimEvent[] } {
  const ran = run(capture(s, amount));
  const next = toNextOpen(ran.state);
  return { state: next.state, events: [...ran.events, ...next.events] };
}

describe('how much a reserve holds (R36)', () => {
  it('rolling: its share of the payout, rounded half-up', () => {
    expect(holdbackFor({ kind: 'rolling', bps: 1_000 }, 10_000, 0, R)).toBe(1_000);
    expect(holdbackFor({ kind: 'rolling', bps: 1_000 }, 10_005, 0, R)).toBe(1_001);
    expect(holdbackFor({ kind: 'rolling', bps: 1_000 }, 10_004, 0, R)).toBe(1_000);
    // A rolling reserve has no target: what is already held does not change it.
    expect(holdbackFor({ kind: 'rolling', bps: 500 }, 10_000, 9_999_999, R)).toBe(500);
    expect(holdbackFor({ kind: 'rolling', bps: 0 }, 10_000, 0, R)).toBe(0);
  });

  it('fixed: the fixed share of the payout until the target is held, and no more', () => {
    const fixed: ReserveSetting = { kind: 'fixed', targetPence: 25_000 };
    // 20% of £100.00 is £20.00, with £250.00 still to hold.
    expect(holdbackFor(fixed, 10_000, 0, R)).toBe(2_000);
    expect(holdbackFor(fixed, 10_003, 0, R)).toBe(2_001);
    // £5.00 short of the target: only £5.00 more.
    expect(holdbackFor(fixed, 10_000, 24_500, R)).toBe(500);
    // Exactly the share left: the share.
    expect(holdbackFor(fixed, 10_000, 23_000, R)).toBe(2_000);
    expect(holdbackFor(fixed, 10_000, 23_001, R)).toBe(1_999);
    expect(holdbackFor(fixed, 10_000, 25_000, R)).toBe(0);
    // Above the target (after a lower target is set): nothing, never a negative hold.
    expect(holdbackFor(fixed, 10_000, 30_000, R)).toBe(0);
  });

  it('holds nothing from a payout of nothing', () => {
    expect(holdbackFor(ROLLING_10, 0, 0, R)).toBe(0);
    expect(holdbackFor(ROLLING_10, -500, 0, R)).toBe(0);
    expect(holdbackFor({ kind: 'fixed', targetPence: 25_000 }, 0, 0, R)).toBe(0);
    expect(holdbackFor(ROLLING_10, 1, 0, R)).toBe(0);
    expect(holdbackFor(ROLLING_10, 5, 0, R)).toBe(1);
  });
});

describe('rolling reserve holds and releases (R36, P5)', () => {
  it('shows the hold when it is taken, with its release day', () => {
    // £100.00 less 1.50% is £98.50; 10% is 985p.
    const out = run(capture(game(ROLLING_10), 10_000));
    const hold = out.state.reserves.holds[0];
    expect(hold).toEqual({
      id: 'hold-1',
      merchantId: 'm1',
      kind: 'rolling',
      amount: 985,
      batchId: 'batch-1',
      takenDay: 1,
      postingId: hold.postingId,
      releaseDay: 1 + R.rollingHoldDays,
      releasedDay: null,
      releasePostingId: null,
    });
    const posting = out.state.ledger.postings.find((p) => p.id === hold.postingId)!;
    expect(posting.lines).toEqual([
      { account: 'merchant:m1:unsettled', amount: 985 },
      { account: 'merchant:m1:reserve', amount: -985 },
    ]);
    expect(out.events).toContainEqual({ type: 'reserveHeld', holdId: 'hold-1', merchantId: 'm1', amount: 985, batchId: 'batch-1', releaseDay: 10, postingId: hold.postingId });
    expect(held(out.state)).toBe(985);
    expect(out.state.reserves.nextHoldSeq).toBe(2);
  });

  it('releases each hold to the merchant at the open of its release day, not a day sooner, and once only', () => {
    let s = settleDay(game(ROLLING_10), 10_000).state;
    s = settleDay(s, 20_000).state;
    // Day 2's hold: £200.00 less £3.00 is £197.00; 10% is £19.70.
    expect(s.reserves.holds.map((h) => [h.amount, h.takenDay, h.releaseDay])).toEqual([
      [985, 1, 10],
      [1_970, 2, 11],
    ]);
    while (s.clock.day < 9) s = toNextOpen(s).state;
    // The last moment of day 9: nothing released yet.
    s = tick(s, DAY_MS - 1, P).state;
    expect(held(s)).toBe(2_955);
    const cashBefore = balance(s.ledger, 'cash');
    const day10 = tick(s, 1, P);
    s = day10.state;
    expect(s.clock.day).toBe(10);
    const release = s.ledger.postings.find((p) => p.memo.startsWith('Reserve release'))!;
    expect(release).toMatchObject({ day: 10, minute: 540 });
    expect(release.lines).toEqual([
      { account: 'merchant:m1:reserve', amount: 985 },
      { account: 'cash', amount: -985 },
    ]);
    expect(day10.events.filter((e) => e.type === 'reserveReleased')).toEqual([{ type: 'reserveReleased', holdId: 'hold-1', merchantId: 'm1', amount: 985, postingId: release.id }]);
    expect(s.reserves.holds[0]).toMatchObject({ releasedDay: 10, releasePostingId: release.id });
    expect(s.reserves.holds[1].releasedDay).toBeNull();
    expect(balance(s.ledger, 'cash')).toBe(cashBefore - 985);
    expect(held(s)).toBe(1_970);
    s = toNextOpen(s).state;
    expect(s.reserves.holds[1].releasedDay).toBe(11);
    expect(held(s)).toBe(0);
    for (let i = 0; i < 5; i++) s = toNextOpen(s).state;
    expect(s.ledger.postings.filter((p) => p.memo.startsWith('Reserve release'))).toHaveLength(2);
    expect(held(s)).toBe(0);
    expect(trialBalance(s.ledger)).toBe(0n);
  });

  it('refuses to take a hold of nothing or less', () => {
    const s = game(ROLLING_10);
    for (const amount of [0, -1]) expect(() => takeHold(s, m(s), amount, { batchId: 'batch-1', day: 1, minute: 540 }, P, [])).toThrow(`a reserve hold must be above zero (got ${amount})`);
    expect(takeHold(s, m(s), 1, { batchId: 'batch-1', day: 1, minute: 540 }, P, []).reserves.holds[0].amount).toBe(1);
  });

  it('takes no hold record or posting when the reserve holds nothing', () => {
    const s = run(capture(game({ kind: 'rolling', bps: 0 }), 10_000)).state;
    expect(s.reserves.holds).toEqual([]);
    expect(s.settlement.batches[0].merchants[0]).toMatchObject({ reserveHold: 0, holdId: null, payout: 9_850 });
    expect(s.ledger.postings.some((p) => p.lines.some((l) => l.account === 'merchant:m1:reserve'))).toBe(false);
  });
});

describe('fixed reserve holds and releases (R36, P5)', () => {
  const FIXED: ReserveSetting = { kind: 'fixed', targetPence: 3_000 };

  it('holds its share of each payout until the target is reached, then holds nothing', () => {
    // Each day £100.00 less £1.50 is £98.50: 20% is £19.70, then the last £10.30, then nothing.
    let s = game(FIXED);
    for (let i = 0; i < 3; i++) s = settleDay(s, 10_000).state;
    expect(s.reserves.holds.map((h) => [h.kind, h.amount, h.releaseDay])).toEqual([
      ['fixed', 1_970, null],
      ['fixed', 1_030, null],
    ]);
    expect(held(s)).toBe(3_000);
    expect(s.settlement.batches.map((b) => b.merchants[0].payout)).toEqual([7_880, 8_820, 9_850]);
  });

  it('keeps the reserve while the merchant trades, however long', () => {
    let s = settleDay(game(FIXED), 10_000).state;
    for (let i = 0; i < 40; i++) s = toNextOpen(s).state;
    expect(held(s)).toBe(1_970);
    expect(s.reserves.holds[0].releasedDay).toBeNull();
  });

  it('releases it after the merchant leaves and its window has closed, not a day sooner', () => {
    let s = settleDay(game(FIXED), 10_000).state;
    s = settleDay(s, 10_000).state;
    // The merchant leaves on day 3 (churn arrives with its own system): released on day 3 + 12.
    s = { ...s, merchants: s.merchants.map((x) => (x.id === 'm1' ? { ...x, status: 'left', leftDay: 3 } : x)) };
    expect(holdReleaseDay(s.reserves.holds[0], m(s), R)).toBe(3 + R.fixedReleaseAfterDays);
    while (s.clock.day < 14) s = toNextOpen(s).state;
    expect(held(s)).toBe(3_000);
    const out = toNextOpen(s);
    s = out.state;
    expect(s.clock.day).toBe(15);
    expect(out.events.filter((e) => e.type === 'reserveReleased').map((e) => e.type === 'reserveReleased' && e.amount)).toEqual([1_970, 1_030]);
    expect(held(s)).toBe(0);
    expect(s.reserves.holds.map((h) => h.releasedDay)).toEqual([15, 15]);
    s = toNextOpen(s).state;
    expect(s.ledger.postings.filter((p) => p.memo.startsWith('Reserve release'))).toHaveLength(2);
  });

  it('knows no release day for a fixed hold while the merchant is active', () => {
    const s = settleDay(game(FIXED), 10_000).state;
    expect(holdReleaseDay(s.reserves.holds[0], m(s), R)).toBeNull();
    const rolling = settleDay(game(ROLLING_10), 10_000).state;
    expect(holdReleaseDay(rolling.reserves.holds[0], { ...m(rolling), leftDay: 2 }, R)).toBe(10);
  });
});

describe('setting the reserve (R36)', () => {
  it('signs each starting merchant up with its type’s reserve', () => {
    const { merchants } = createStartingMerchants(createRng(3), P.merchants, R);
    expect(merchants.map((x) => [x.type, x.reserve])).toEqual([
      ['cafe', { kind: 'fixed', targetPence: 25_000 }],
      ['electronics', { kind: 'rolling', bps: 1_000 }],
    ]);
    expect(merchants.map((x) => [x.status, x.leftDay])).toEqual([
      ['active', null],
      ['active', null],
    ]);
  });

  it('changes the setting from the next batch, keeping money already held on the terms it was held under', () => {
    let s = settleDay(game(ROLLING_10), 10_000).state;
    const out = apply(s, { type: 'setReserve', payload: { merchantId: 'm1', reserve: { kind: 'fixed', targetPence: 100_000 } } });
    expect(out.events).toContainEqual({ type: 'reserveChanged', merchantId: 'm1', from: ROLLING_10, to: { kind: 'fixed', targetPence: 100_000 } });
    s = out.state;
    expect(m(s).reserve).toEqual({ kind: 'fixed', targetPence: 100_000 });
    expect(s.reserves.changes).toEqual([{ merchantId: 'm1', day: 2, minute: 540, from: ROLLING_10, to: { kind: 'fixed', targetPence: 100_000 } }]);
    expect(reserveChangeCount(s, 'm1')).toBe(1);
    expect(reserveChangeCount(s, 'm2')).toBe(0);
    s = settleDay(s, 10_000).state;
    expect(s.reserves.holds.map((h) => [h.kind, h.amount, h.releaseDay])).toEqual([
      ['rolling', 985, 10],
      ['fixed', 1_970, null],
    ]);
    // Back to rolling: the fixed hold still waits for the merchant to leave.
    s = apply(s, { type: 'setReserve', payload: { merchantId: 'm1', reserve: { kind: 'rolling', bps: 500 } } }).state;
    while (s.clock.day < 12) s = toNextOpen(s).state;
    expect(s.reserves.holds.map((h) => h.releasedDay)).toEqual([10, null]);
    expect(held(s)).toBe(1_970);
    expect(reserveChangeCount(s, 'm1')).toBe(2);
  });

  it('accepts each choice the panel offers, and every value up to the limits', () => {
    for (const choice of R.choices) expect(parseReserveSetting(choice, R)).toEqual(choice);
    expect(parseReserveSetting({ kind: 'rolling', bps: 0 }, R)).toEqual({ kind: 'rolling', bps: 0 });
    expect(parseReserveSetting({ kind: 'rolling', bps: R.maxRollingBps }, R)).toEqual({ kind: 'rolling', bps: 5_000 });
    expect(parseReserveSetting({ kind: 'fixed', targetPence: 1 }, R)).toEqual({ kind: 'fixed', targetPence: 1 });
    expect(parseReserveSetting({ kind: 'fixed', targetPence: R.maxFixedTargetPence }, R)).toEqual({ kind: 'fixed', targetPence: 2_000_000 });
  });

  it('refuses a setting out of range or malformed, and says why', () => {
    const rolling = "a rolling reserve's share must be a whole number of basis points from 0 to 5000";
    const fixed = "a fixed reserve's target must be a whole number of pence from 1 to 2000000";
    const cases: [unknown, string][] = [
      [{ kind: 'rolling', bps: -1 }, rolling],
      [{ kind: 'rolling', bps: R.maxRollingBps + 1 }, rolling],
      [{ kind: 'rolling', bps: 2.5 }, rolling],
      [{ kind: 'rolling', bps: '500' }, rolling],
      [{ kind: 'fixed', targetPence: 0 }, fixed],
      [{ kind: 'fixed', targetPence: R.maxFixedTargetPence + 1 }, fixed],
      [{ kind: 'fixed', targetPence: 99.5 }, fixed],
      [{ kind: 'rolling', bps: 500, targetPence: 1 }, 'a rolling reserve takes only a share in basis points'],
      [{ kind: 'rolling', targetPence: 1 }, 'a rolling reserve takes only a share in basis points'],
      [{ kind: 'fixed', targetPence: 1, bps: 1 }, 'a fixed reserve takes only a target in pence'],
      [{ kind: 'fixed', bps: 1 }, 'a fixed reserve takes only a target in pence'],
      [{ kind: 'both', bps: 1 }, 'reserve kind must be rolling or fixed'],
      [null, 'reserve must be a setting'],
      [[1, 2], 'reserve must be a setting'],
      ['rolling', 'reserve must be a setting'],
    ];
    for (const [value, reason] of cases) expect(parseReserveSetting(value, R)).toBe(reason);
  });

  it('refuses the command for an unknown, departed or unchanged merchant, leaving the game as it was', () => {
    const s = game(ROLLING_10, {});
    const left = { ...s, merchants: s.merchants.map((x) => (x.id === 'm2' ? { ...x, status: 'left' as const, leftDay: 1 } : x)) };
    const cases: [GameState, unknown, string][] = [
      [s, { merchantId: 'm9', reserve: ROLLING_10 }, 'no merchant m9'],
      [s, { merchantId: '', reserve: ROLLING_10 }, 'merchant id must be 1 to 32 characters'],
      [s, { merchantId: 'm'.repeat(33), reserve: ROLLING_10 }, 'merchant id must be 1 to 32 characters'],
      [s, { merchantId: 'm'.repeat(32), reserve: ROLLING_10 }, `no merchant ${'m'.repeat(32)}`],
      [s, { merchantId: 7, reserve: ROLLING_10 }, 'merchant id must be 1 to 32 characters'],
      [s, { merchantId: 'm1', reserve: ROLLING_10 }, `${m(s).name}'s reserve is already set so`],
      [left, { merchantId: 'm2', reserve: ROLLING_10 }, `${m(s, 'm2').name} has left`],
      [s, { merchantId: 'm1', reserve: { kind: 'rolling', bps: 9_999 } }, "a rolling reserve's share must be a whole number of basis points from 0 to 5000"],
      [s, null, 'merchant id must be text'],
    ];
    for (const [state, payload, reason] of cases) {
      const out = applyCommand(state, { id: 'x', type: 'setReserve', payload } as Command, P);
      expect(out.state).toBe(state);
      expect(out.events).toEqual([{ type: 'commandRejected', id: 'x', reason }]);
    }
    // A different value of the same kind is a change.
    expect(m(apply(s, { type: 'setReserve', payload: { merchantId: 'm1', reserve: { kind: 'rolling', bps: 1_001 } } }).state).reserve).toEqual({ kind: 'rolling', bps: 1_001 });
    const fixed = game({ kind: 'fixed', targetPence: 500 });
    expect(applyCommand(fixed, { id: 'y', type: 'setReserve', payload: { merchantId: 'm1', reserve: { kind: 'fixed', targetPence: 500 } } }, P).events[0].type).toBe('commandRejected');
    expect(m(apply(fixed, { type: 'setReserve', payload: { merchantId: 'm1', reserve: { kind: 'fixed', targetPence: 501 } } }).state).reserve).toEqual({ kind: 'fixed', targetPence: 501 });
  });

  it('copies the setting, so a later change to the payload cannot reach into the game', () => {
    const reserve = { kind: 'rolling' as const, bps: 700 };
    const s = apply(game(ROLLING_10), { type: 'setReserve', payload: { merchantId: 'm1', reserve } }).state;
    (reserve as { bps: number }).bps = 4_000;
    expect(m(s).reserve).toEqual({ kind: 'rolling', bps: 700 });
  });
});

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

describe('random play (P5)', () => {
  it('releases every hold exactly once, on its release day and never before, and the ledger holds the rest', () => {
    const r = rand(5_202_611);
    const settings: ReserveSetting[] = [...R.choices, { kind: 'fixed', targetPence: 1_500 }];
    let releases = 0;
    let holds = 0;
    for (let g = 0; g < 30; g++) {
      let s = createInitialState(Math.floor(r() * 2 ** 32), P);
      let c = 0;
      const releasedAt = new Map<string, number[]>();
      // Chargebacks unresolved, by id, to their merchant; and each merchant's opens at which one was.
      const openCb = new Map<string, string>();
      const blocked = new Map<string, Set<number>>();
      const days = 8 + Math.floor(r() * 25);
      while (s.clock.day <= days) {
        const roll = r();
        let out: { state: GameState; events: readonly SimEvent[] };
        const queue = s.payments.items.filter((p) => p.status === 'pending');
        if (roll < 0.5 && queue.length > 0) {
          out = applyCommand(s, { id: `c${c++}`, type: 'approvePayment', payload: { paymentId: queue[Math.floor(r() * queue.length)].id } }, P);
        } else if (roll < 0.6) {
          out = applyCommand(s, { id: `c${c++}`, type: 'runSettlement', payload: {} }, P);
        } else if (roll < 0.65) {
          const merchant = s.merchants[Math.floor(r() * s.merchants.length)];
          out = applyCommand(s, { id: `c${c++}`, type: 'setReserve', payload: { merchantId: merchant.id, reserve: settings[Math.floor(r() * settings.length)] } }, P);
        } else if (roll < 0.66) {
          // A merchant leaves (as churn will make it): its fixed reserve's window starts today.
          const merchant = s.merchants[Math.floor(r() * s.merchants.length)];
          if (merchant.status === 'active') s = { ...s, merchants: s.merchants.map((x) => (x.id === merchant.id ? { ...x, status: 'left', leftDay: s.clock.day } : x)) };
          continue;
        } else {
          out = tick(s, 1 + Math.floor(r() * 60_000), P);
        }
        s = out.state;
        for (const e of out.events) {
          if (e.type === 'dayStarted') for (const m of openCb.values()) blocked.set(m, (blocked.get(m) ?? new Set()).add(e.day));
          if (e.type === 'chargebackArrived') openCb.set(e.chargebackId, e.merchantId);
          if (e.type === 'chargebackAccepted' || e.type === 'chargebackWon' || e.type === 'chargebackLost' || e.type === 'chargebackLostByDefault') openCb.delete(e.chargebackId);
          if (e.type === 'reserveReleased') releasedAt.set(e.holdId, [...(releasedAt.get(e.holdId) ?? []), s.clock.day]);
        }
        expect(trialBalance(s.ledger)).toBe(0n);
      }
      const byId = new Map(s.merchants.map((x) => [x.id, x]));
      for (const hold of s.reserves.holds as ReserveHold[]) {
        holds++;
        const merchant = byId.get(hold.merchantId)!;
        let due = holdReleaseDay(hold, merchant, R);
        // A hold that waits for chargebacks goes at the first open from its day with none unresolved.
        if (due !== null && holdWaitsForChargebacks(hold, merchant)) while (blocked.get(hold.merchantId)?.has(due) === true) due++;
        const seen = releasedAt.get(hold.id) ?? [];
        if (holdRemaining(s.reserves, hold) === 0) {
          // Used up recovering chargebacks before its day: there is nothing left to release (P5).
          expect(seen).toEqual([]);
          expect(hold.releasedDay).toBeNull();
        } else if (due !== null && due <= s.clock.day) {
          // Due by now: released exactly once, on its day (every open passes in play).
          expect(seen).toEqual([due]);
          expect(hold.releasedDay).toBe(due);
          expect(due).toBeGreaterThan(hold.takenDay);
          releases++;
        } else {
          expect(seen).toEqual([]);
          expect(hold.releasedDay).toBeNull();
        }
      }
      for (const merchant of s.merchants) {
        const stillHeld = s.reserves.holds.filter((h) => h.merchantId === merchant.id && h.releasedDay === null).reduce((sum, h) => sum + holdRemaining(s.reserves, h), 0);
        expect(held(s, merchant.id)).toBe(stillHeld);
        expect(balance(s.ledger, merchantAccount(merchant.id, 'reserve'))).toBeLessThanOrEqual(0);
      }
    }
    // The runs reach both outcomes.
    expect(holds).toBeGreaterThan(100);
    expect(releases).toBeGreaterThan(20);
  });
});
