// Reconciliation breaks (R34; a non-core system, R81): when settlement runs, the card network's
// report is compared with the ledger, capture by capture; a duplicate capture, a missing capture or
// an amount mismatch shows at the parameter rates and holds that merchant's payout until the break
// is resolved. A settlement analyst who slips runs settlement over an unresolved break, and its
// amount is written off (R50, R53).
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params, type ReconParams, type WorkParams } from '../../src/params/params.ts';
import { flags } from '../../src/params/flags.ts';
import { migrateBody } from '../../src/save/migrate.ts';
import { compactState } from '../../src/save/compact.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import { moneyCauses, paymentTrails, postingPayments } from '../../src/sim/explain.ts';
import { balance, merchantAccount } from '../../src/sim/ledger.ts';
import { authorisationQueue, type Payment } from '../../src/sim/payments.ts';
import { breakAmount, findBreaks, openBreaks, payoutHeld, reconOf, reconParamsErrors, resolveBreaks, setReconEnabled, type ReconBreak } from '../../src/sim/recon.ts';
import { nextBelow, nextIntBetween } from '../../src/sim/rng.ts';
import { isHeld, payDuePayouts, pendingPayouts, unsettledCaptures, type SettledMerchant } from '../../src/sim/settlement.ts';
import type { StaffMember } from '../../src/sim/staff/hiring.ts';
import { SETTLEMENT_WORK, batchItemId } from '../../src/sim/staff/stations/settlement.ts';
import { setRules } from '../../src/sim/staff/work.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { feedEntries } from '../../src/ui/feed.ts';
import { settlementModel } from '../../src/ui/panels/settlement.ts';
import { member } from './bank.fixtures.ts';
import { createCommandFactory, createStore } from '../../src/app/dispatch.ts';
import { createRunEnd } from '../../src/app/rewind.ts';

const P = PARAMS;
const DAY_MS = P.clock.realMsPerBusinessDay;
const withRecon = (over: Partial<ReconParams>, p: Params = P): Params => ({ ...p, recon: { ...p.recon, ...over } });
const withWork = (p: Params, over: Partial<WorkParams>): Params => ({ ...p, work: { ...p.work, ...over } });
/** Every capture shows twice in the network's report. */
const ALL_DUPLICATE = withRecon({ duplicateBps: 10_000, missingBps: 0, mismatchBps: 0 });
/** No capture breaks. */
const NONE = withRecon({ duplicateBps: 0, missingBps: 0, mismatchBps: 0 });
const EXACT = (p: Params) => withWork(p, { slipBaseBps: 0, slipPerSkillBps: 0, judgementBaseBps: 0, judgementPerSkillBps: 0 });
const ALWAYS = (p: Params) => withWork(p, { slipBaseBps: 10_000, slipPerSkillBps: 0, judgementBaseBps: 10_000, judgementPerSkillBps: 0, maxSlipBps: 10_000 });

/** Half up to the penny, independently of the core's money.ts. */
const bpsOf = (amount: number, bps: number) => Math.floor((amount * bps + 5_000) / 10_000);

let ids = 0;
function run(s: GameState, type: Command['type'], payload: unknown, p: Params = P): { state: GameState; events: readonly SimEvent[] } {
  return applyCommand(s, { id: `rc${++ids}`, type, payload } as Command, p);
}
const rejection = (r: { events: readonly SimEvent[] }) => (r.events.find((e) => e.type === 'commandRejected') as { reason: string } | undefined)?.reason ?? null;

/** Day 1 with breaks on: the player approves every payment until 16:00. Settlement has not run. */
function approvedDay1(p: Params, seed = 1, recon = true): GameState {
  let s = createInitialState(seed, p, { reconciliationBreaks: recon });
  while (minuteOfDay(s.clock, p.clock) < 16 * 60) {
    for (const q of authorisationQueue(s)) s = run(s, 'approvePayment', { paymentId: q.id }, p).state;
    s = tick(s, 1_000, p).state;
  }
  for (const q of authorisationQueue(s)) s = run(s, 'approvePayment', { paymentId: q.id }, p).state;
  return s;
}

/** Day 1 approved and settled by the player at 16:00. */
const settledDay1 = (p: Params, seed = 1) => run(approvedDay1(p, seed), 'runSettlement', {}, p).state;

/** Plays on to the next open; returns every event on the way. */
function toNextOpen(s: GameState, p: Params): { state: GameState; events: SimEvent[] } {
  const r = tick(s, DAY_MS - s.clock.msIntoDay, p);
  return { state: r.state, events: [...r.events] };
}

const lineOf = (s: GameState, batchId: string, merchantId: string) => s.settlement.batches.find((b) => b.id === batchId)?.merchants.find((l) => l.merchantId === merchantId) as SettledMerchant;
const owed = (l: SettledMerchant) => l.payout - l.recovered;
const satisfaction = (s: GameState, merchantId: string) => s.merchants.find((m) => m.id === merchantId)?.satisfaction as number;
const ofType = <T extends SimEvent['type']>(events: readonly SimEvent[], type: T) => events.filter((e): e is Extract<SimEvent, { type: T }> => e.type === type);

describe('the network report compared with the ledger at settlement (R34)', () => {
  it('finds nothing and draws nothing while breaks are off, as a new game is unless the shell says', () => {
    const s = approvedDay1(ALL_DUPLICATE, 1, false);
    expect(reconOf(s).enabled).toBe(false);
    const ran = run(s, 'runSettlement', {}, ALL_DUPLICATE).state;
    expect(reconOf(ran).breaks).toEqual([]);
    expect(reconOf(ran).rng).toEqual(reconOf(s).rng);
    expect(createInitialState(1, P).recon?.enabled).toBe(false);
    expect(createInitialState(1, P, { reconciliationBreaks: true }).recon?.enabled).toBe(true);
    // The build's flag is on by default (R81).
    expect(flags.reconciliationBreaks).toBe(true);
  });

  it('shows a duplicate capture as the report showing it twice, a break of the capture’s amount, one per capture', () => {
    const before = approvedDay1(ALL_DUPLICATE);
    const captures = unsettledCaptures(before);
    expect(captures.length).toBeGreaterThan(3);
    const r = run(before, 'runSettlement', {}, ALL_DUPLICATE);
    const breaks = reconOf(r.state).breaks;
    expect(breaks).toEqual(
      captures.map((p, i) => ({
        id: `break-${i + 1}`,
        batchId: 'batch-1',
        merchantId: p.merchantId,
        paymentId: p.id,
        kind: 'duplicate',
        ledgerAmount: p.signals.amount,
        reportAmount: 2 * p.signals.amount,
        day: 1,
        minute: 16 * 60,
        status: 'open',
        closed: null,
      })),
    );
    expect(reconOf(r.state).nextId).toBe(captures.length + 1);
    expect(breaks.map(breakAmount)).toEqual(captures.map((p) => p.signals.amount));
    expect(ofType(r.events, 'breakFound')).toEqual(breaks.map((b) => ({ type: 'breakFound', breakId: b.id, batchId: 'batch-1', merchantId: b.merchantId, paymentId: b.paymentId, kind: 'duplicate', amount: b.ledgerAmount })));
  });

  it('shows a missing capture as nothing in the report', () => {
    const p = withRecon({ duplicateBps: 0, missingBps: 10_000, mismatchBps: 0 });
    const s = settledDay1(p);
    const breaks = reconOf(s).breaks;
    expect(breaks.length).toBe(unsettledCaptures(approvedDay1(p)).length);
    for (const b of breaks) expect(b).toMatchObject({ kind: 'missing', reportAmount: 0 });
    expect(breaks.map(breakAmount)).toEqual(breaks.map((b) => b.ledgerAmount));
  });

  it('shows an amount mismatch as the report short by the drawn share of the capture, half up to the penny', () => {
    const p = withRecon({ duplicateBps: 0, missingBps: 0, mismatchBps: 10_000, mismatchShare: { minBps: 1_234, maxBps: 1_234 } });
    const s = settledDay1(p);
    const breaks = reconOf(s).breaks;
    expect(breaks.length).toBeGreaterThan(3);
    for (const b of breaks) {
      expect(b.kind).toBe('mismatch');
      expect(b.reportAmount).toBe(b.ledgerAmount - bpsOf(b.ledgerAmount, 1_234));
      expect(breakAmount(b)).toBe(bpsOf(b.ledgerAmount, 1_234));
    }
  });

  it('draws the share of a mismatch from the parameters’ range, after the capture’s one draw', () => {
    const p = withRecon({ duplicateBps: 0, missingBps: 0, mismatchBps: 10_000, mismatchShare: { minBps: 100, maxBps: 4_000 } });
    const s = approvedDay1(p);
    const [first] = unsettledCaptures(s);
    const pick = nextBelow(reconOf(s).rng, 10_000);
    const share = nextIntBetween(pick.rng, 100, 4_000);
    const found = findBreaks(s, 'batch-x', [first], p);
    expect(reconOf(found.state).breaks[0].reportAmount).toBe(first.signals.amount - Math.max(1, bpsOf(first.signals.amount, share.value)));
    expect(reconOf(found.state).rng).toEqual(share.rng);
  });

  it('keeps a mismatch at least a penny short and never the whole capture; a 1p capture cannot mismatch', () => {
    const s = approvedDay1(NONE);
    const [base] = unsettledCaptures(s);
    const at = (id: string, amount: number): Payment => ({ ...base, id, signals: { ...base.signals, amount } });
    const tiny = withRecon({ duplicateBps: 0, missingBps: 0, mismatchBps: 10_000, mismatchShare: { minBps: 500, maxBps: 500 } });
    const most = withRecon({ duplicateBps: 0, missingBps: 0, mismatchBps: 10_000, mismatchShare: { minBps: 9_999, maxBps: 9_999 } });
    // 5% of 5p rounds to 0p: a penny short. 5% of 20p is exactly 1p.
    const small = reconOf(findBreaks(s, 'batch-x', [at('pa', 1), at('pb', 5), at('pc', 20), at('pd', 30)], tiny).state).breaks;
    expect(small.map((b) => [b.id, b.paymentId, b.reportAmount])).toEqual([
      ['break-1', 'pb', 4],
      ['break-2', 'pc', 19],
      ['break-3', 'pd', 28],
    ]);
    // 99.99% of £1 rounds to the whole £1: kept 1p short of it, or it would be a missing capture.
    const whole = reconOf(findBreaks(s, 'batch-x', [at('pe', 100), at('pf', 2)], most).state).breaks;
    expect(whole.map((b) => [b.paymentId, b.reportAmount])).toEqual([
      ['pe', 1],
      ['pf', 1],
    ]);
  });

  it('breaks a capture on exactly the draws below each rate, in the order duplicate, missing, mismatch', () => {
    const s = approvedDay1(NONE);
    const [first] = unsettledCaptures(s);
    const v = nextBelow(reconOf(s).rng, 10_000).value;
    expect(v).toBeGreaterThan(0);
    expect(v).toBeLessThan(9_999);
    const kindAt = (r: Partial<ReconParams>) => reconOf(findBreaks(s, 'b', [first], withRecon({ duplicateBps: 0, missingBps: 0, mismatchBps: 0, ...r })).state).breaks[0]?.kind ?? null;
    expect(kindAt({ duplicateBps: v })).toBe(null);
    expect(kindAt({ duplicateBps: v + 1 })).toBe('duplicate');
    expect(kindAt({ missingBps: v })).toBe(null);
    expect(kindAt({ missingBps: v + 1 })).toBe('missing');
    expect(kindAt({ mismatchBps: v })).toBe(null);
    expect(kindAt({ mismatchBps: v + 1 })).toBe('mismatch');
    // The bands follow one another: the draw past the duplicates lands in the next band along.
    expect(kindAt({ duplicateBps: v, missingBps: 1 })).toBe('missing');
    expect(kindAt({ duplicateBps: v - 1, missingBps: 1 })).toBe(null);
    expect(kindAt({ duplicateBps: v - 2, missingBps: 1, mismatchBps: 1 })).toBe(null);
    expect(kindAt({ duplicateBps: v - 1, missingBps: 1, mismatchBps: 1 })).toBe('mismatch');
    expect(kindAt({ duplicateBps: v - 1, missingBps: 2, mismatchBps: 1 })).toBe('missing');
    expect(kindAt({ duplicateBps: v, missingBps: 0, mismatchBps: 1 })).toBe('mismatch');
  });

  it('draws nothing for a failed merchant’s captures: its payout is withheld anyway (R32)', () => {
    const s = approvedDay1(NONE);
    const captures = unsettledCaptures(s);
    const failedId = captures[0].merchantId;
    const failed = { ...s, merchants: s.merchants.map((m) => (m.id === failedId ? { ...m, status: 'failed' as const, failedDay: 1 } : m)) };
    const found = findBreaks(failed, 'b', captures, ALL_DUPLICATE);
    const others = captures.filter((p) => p.merchantId !== failedId);
    expect(reconOf(found.state).breaks.map((b) => b.paymentId)).toEqual(others.map((p) => p.id));
    // One draw a capture it compares, and none for the failed merchant's.
    let rng = reconOf(s).rng;
    for (let i = 0; i < others.length; i++) rng = nextBelow(rng, 10_000).rng;
    expect(reconOf(found.state).rng).toEqual(rng);
  });

  it('keeps the payments, chargebacks and every other draw as they are with no break drawn (R20)', () => {
    const on = settledDay1(NONE);
    const off = run(approvedDay1(NONE, 1, false), 'runSettlement', {}, NONE).state;
    // Breaks on draws once a capture even at rates of 0, from its own stream only.
    expect(reconOf(on).rng).not.toEqual(reconOf(off).rng);
    const rest = (s: GameState) => ({ ...s, recon: null, appliedCommandIds: null });
    expect(rest(on)).toEqual(rest(off));
    const later = (s: GameState) => toNextOpen(toNextOpen(s, NONE).state, NONE).state;
    expect(rest(later(on))).toEqual(rest(later(off)));
  });
});

describe('a break holds the merchant’s payout until it is resolved (R34, R43)', () => {
  it('holds every payout with an open break at its payout day: not paid, kept in unsettled funds, one satisfaction penalty a merchant', () => {
    const s = settledDay1(ALL_DUPLICATE);
    const lines = s.settlement.batches[0].merchants.filter((l) => owed(l) > 0);
    expect(lines.length).toBeGreaterThan(1);
    const { state, events } = toNextOpen(s, ALL_DUPLICATE);
    expect(state.clock.day).toBe(2);
    expect(ofType(events, 'payoutPaid')).toEqual([]);
    expect(state.ledger.postings.filter((x) => x.memo.startsWith('Payout to'))).toEqual([]);
    const batch = state.settlement.batches[0];
    expect(batch.paidDay).toBe(2);
    for (const l of lines) {
      const now = lineOf(state, 'batch-1', l.merchantId);
      expect(now.held).toEqual({ day: 2, releasedDay: null });
      expect(isHeld(now)).toBe(true);
      expect(now.payoutPostingId).toBe(null);
      expect(pendingPayouts(state, l.merchantId)).toEqual([{ batchId: 'batch-1', amount: owed(now) }]);
      const breakIds = openBreaks(state).filter((b) => b.merchantId === l.merchantId).map((b) => b.id);
      expect(breakIds.length).toBeGreaterThan(0);
      expect(ofType(events, 'payoutHeld').filter((e) => e.merchantId === l.merchantId)).toEqual([{ type: 'payoutHeld', batchId: 'batch-1', merchantId: l.merchantId, amount: owed(now), breakIds }]);
      // Several breaks on one merchant cost it one penalty an open.
      expect(satisfaction(state, l.merchantId)).toBe(satisfaction(s, l.merchantId) - P.recon.heldPayoutPenalty);
      expect(ofType(events, 'merchantSatisfactionChanged').filter((e) => e.merchantId === l.merchantId && e.cause === 'heldPayout')).toEqual([
        { type: 'merchantSatisfactionChanged', merchantId: l.merchantId, from: satisfaction(s, l.merchantId), to: satisfaction(state, l.merchantId), cause: 'heldPayout', day: 2 },
      ]);
    }
  });

  it('holds it again at each open it stays held, and pays it at the first open after its breaks are resolved', () => {
    const p = ALL_DUPLICATE;
    const day2 = toNextOpen(settledDay1(p), p).state;
    const line = day2.settlement.batches[0].merchants.find((l) => owed(l) > 0) as SettledMerchant;
    const m = line.merchantId;
    const day3 = toNextOpen(run(day2, 'runSettlement', {}, p).state, p);
    expect(lineOf(day3.state, 'batch-1', m).held).toEqual({ day: 2, releasedDay: null });
    expect(satisfaction(day3.state, m)).toBe(satisfaction(day2, m) - P.recon.heldPayoutPenalty);
    expect(ofType(day3.events, 'payoutHeld').some((e) => e.batchId === 'batch-1' && e.merchantId === m)).toBe(true);
    // Resolve batch-1's breaks for this merchant; batch-2's stay open.
    let s = day3.state;
    const mine = openBreaks(s).filter((b) => b.batchId === 'batch-1' && b.merchantId === m);
    for (const b of mine) {
      const r = run(s, 'resolveBreak', { breakId: b.id }, p);
      expect(ofType(r.events, 'breakResolved')).toEqual([{ type: 'breakResolved', breakId: b.id, merchantId: m, by: 'player' }]);
      s = r.state;
    }
    expect(payoutHeld(s, 'batch-1', m)).toBe(false);
    const cashBefore = balance(s.ledger, 'cash');
    const unsettledBefore = balance(s.ledger, merchantAccount(m, 'unsettled'));
    const day4 = toNextOpen(s, p);
    const paid = lineOf(day4.state, 'batch-1', m);
    expect(paid.held).toEqual({ day: 2, releasedDay: 4 });
    expect(isHeld(paid)).toBe(false);
    const posting = day4.state.ledger.postings.find((x) => x.id === paid.payoutPostingId);
    expect(posting?.memo).toContain('released after reconciliation');
    expect(posting?.day).toBe(4);
    expect(posting?.lines).toEqual([
      { account: merchantAccount(m, 'unsettled'), amount: owed(paid) },
      { account: 'cash', amount: -owed(paid) },
    ]);
    expect(ofType(day4.events, 'payoutPaid').filter((e) => e.batchId === 'batch-1' && e.merchantId === m)).toEqual([{ type: 'payoutPaid', batchId: 'batch-1', merchantId: m, amount: owed(paid), postingId: paid.payoutPostingId }]);
    expect(ofType(day4.events, 'payoutHeld').some((e) => e.batchId === 'batch-1' && e.merchantId === m)).toBe(false);
    expect(balance(day4.state.ledger, merchantAccount(m, 'unsettled')) - unsettledBefore).toBeGreaterThanOrEqual(owed(paid));
    expect(cashBefore).toBeGreaterThan(0);
    // Paid once: the next open pays it no more.
    const day5 = toNextOpen(day4.state, p);
    expect(ofType(day5.events, 'payoutPaid').some((e) => e.batchId === 'batch-1' && e.merchantId === m)).toBe(false);
    expect(lineOf(day5.state, 'batch-1', m)).toEqual(paid);
  });

  it('keeps holding while any one of the merchant’s breaks on the batch is open', () => {
    const p = ALL_DUPLICATE;
    const s = settledDay1(p);
    const byMerchant = new Map<string, ReconBreak[]>();
    for (const b of openBreaks(s)) byMerchant.set(b.merchantId, [...(byMerchant.get(b.merchantId) ?? []), b]);
    const [m, breaks] = [...byMerchant].find(([, list]) => list.length > 1) as [string, ReconBreak[]];
    const partly = run(s, 'resolveBreak', { breakId: breaks[0].id }, p).state;
    expect(payoutHeld(partly, 'batch-1', m)).toBe(true);
    expect(lineOf(toNextOpen(partly, p).state, 'batch-1', m).held).toEqual({ day: 2, releasedDay: null });
  });

  it('pays on time, never held, when the breaks are resolved before the payout day', () => {
    const p = ALL_DUPLICATE;
    let s = settledDay1(p);
    for (const b of openBreaks(s)) s = run(s, 'resolveBreak', { breakId: b.id }, p).state;
    const { state, events } = toNextOpen(s, p);
    expect(ofType(events, 'payoutHeld')).toEqual([]);
    expect(ofType(events, 'merchantSatisfactionChanged').filter((e) => e.cause === 'heldPayout')).toEqual([]);
    for (const l of state.settlement.batches[0].merchants) {
      expect(l).not.toHaveProperty('held');
      if (owed(l) > 0) expect(l.payoutPostingId).not.toBe(null);
    }
  });

  it('costs no satisfaction with a penalty of 0, and holds all the same', () => {
    const p = withRecon({ heldPayoutPenalty: 0 }, ALL_DUPLICATE);
    const s = settledDay1(p);
    const { state, events } = toNextOpen(s, p);
    expect(ofType(events, 'payoutHeld').length).toBeGreaterThan(0);
    expect(ofType(events, 'merchantSatisfactionChanged').filter((e) => e.cause === 'heldPayout')).toEqual([]);
    expect(state.merchants.map((m) => m.satisfaction)).toEqual(s.merchants.map((m) => m.satisfaction));
  });

  it('pays a merchant with no break on time beside one held', () => {
    const s = settledDay1(NONE);
    const [line] = s.settlement.batches[0].merchants.filter((l) => owed(l) > 0);
    const target = s.payments.items.find((x) => x.merchantId === line.merchantId && x.status === 'captured') as Payment;
    // One break, on one merchant's capture, by hand.
    const broken = findBreaks(s, 'batch-1', [target], ALL_DUPLICATE);
    const { state, events } = toNextOpen({ ...broken.state, recon: { ...reconOf(broken.state), enabled: true } }, NONE);
    const held = ofType(events, 'payoutHeld');
    expect(held.map((e) => e.merchantId)).toEqual([line.merchantId]);
    for (const l of state.settlement.batches[0].merchants) if (l.merchantId !== line.merchantId && owed(l) > 0) expect(l.payoutPostingId).not.toBe(null);
  });

  it('keeps the batch’s payout day as the day it was paid when a held payout is released later', () => {
    const s = settledDay1(NONE);
    const [line] = s.settlement.batches[0].merchants.filter((l) => owed(l) > 0);
    const target = s.payments.items.find((x) => x.merchantId === line.merchantId && x.status === 'captured') as Payment;
    const broken = findBreaks(s, 'batch-1', [target], ALL_DUPLICATE);
    const day2 = toNextOpen({ ...broken.state, recon: { ...reconOf(broken.state), enabled: true } }, NONE).state;
    expect(day2.settlement.batches[0].paidDay).toBe(2);
    const [b] = openBreaks(day2);
    const day3 = toNextOpen(run(day2, 'resolveBreak', { breakId: b.id }, NONE).state, NONE).state;
    expect(lineOf(day3, 'batch-1', line.merchantId).held).toEqual({ day: 2, releasedDay: 3 });
    expect(day3.settlement.batches[0].paidDay).toBe(2);
  });

  it('lets a chargeback be recovered from a held payout first (R31)', () => {
    const p = ALL_DUPLICATE;
    const day2 = toNextOpen(settledDay1(p), p).state;
    const line = day2.settlement.batches[0].merchants.find((l) => owed(l) > 0) as SettledMerchant;
    expect(pendingPayouts(day2, line.merchantId)[0].amount).toBe(owed(line));
  });

  it('pays nothing and holds nothing for a line owed nothing, and still withholds a failed merchant’s (R32)', () => {
    const p = ALL_DUPLICATE;
    const s = settledDay1(p);
    const [a, b] = s.settlement.batches[0].merchants.filter((l) => owed(l) > 0);
    const zeroed = {
      ...s,
      merchants: s.merchants.map((m) => (m.id === b.merchantId ? { ...m, status: 'failed' as const, failedDay: 1 } : m)),
      settlement: { ...s.settlement, batches: s.settlement.batches.map((x) => ({ ...x, merchants: x.merchants.map((l) => (l.merchantId === a.merchantId ? { ...l, recovered: l.payout } : l)) })) },
    };
    const r = payDuePayouts(zeroed, 2, p);
    expect(ofType(r.events as SimEvent[], 'payoutHeld').map((e) => e.merchantId)).not.toContain(a.merchantId);
    expect(ofType(r.events as SimEvent[], 'payoutHeld').map((e) => e.merchantId)).not.toContain(b.merchantId);
    expect(ofType(r.events as SimEvent[], 'payoutWithheld').map((e) => e.merchantId)).toEqual([b.merchantId]);
    expect(lineOf(r.state, 'batch-1', a.merchantId)).not.toHaveProperty('held');
  });
});

describe('resolving a break (R34, R21)', () => {
  it('refuses a break that is not there or not open, and applies a repeated command once', () => {
    const p = ALL_DUPLICATE;
    const s = settledDay1(p);
    const [b] = openBreaks(s);
    expect(rejection(run(s, 'resolveBreak', { breakId: 'break-999' }, p))).toBe('no break break-999');
    expect(rejection(run(s, 'resolveBreak', { breakId: 7 }, p))).toBe('break id must be text');
    expect(rejection(run(s, 'resolveBreak', { breakId: b.id, extra: 1 }, p))).toBe('resolving takes a break id');
    const command = { id: 'once', type: 'resolveBreak', payload: { breakId: b.id } } as Command;
    const once = applyCommand(s, command, p);
    expect(reconOf(once.state).breaks.find((x) => x.id === b.id)).toMatchObject({ status: 'resolved', closed: { day: 1, minute: 16 * 60, by: 'player', postingId: null } });
    const twice = applyCommand(once.state, command, p);
    expect(twice.state).toBe(once.state);
    expect(twice.events).toEqual([{ type: 'commandIgnored', id: 'once', reason: 'already applied' }]);
    expect(rejection(run(once.state, 'resolveBreak', { breakId: b.id }, p))).toBe(`break ${b.id} is already resolved`);
    // Resolving moves no money.
    expect(once.state.ledger).toBe(s.ledger);
  });

  it('closes every open break when the build switches breaks off, so no payout stays held (R81)', () => {
    const p = ALL_DUPLICATE;
    const s = settledDay1(p);
    const open = openBreaks(s);
    const off = setReconEnabled(s, false, p);
    expect(reconOf(off.state).enabled).toBe(false);
    expect(openBreaks(off.state)).toEqual([]);
    expect(off.events).toEqual(open.map((b) => ({ type: 'breakResolved', breakId: b.id, merchantId: b.merchantId, by: 'flagOff' })));
    expect(ofType(toNextOpen(off.state, p).events, 'payoutHeld')).toEqual([]);
    // Switching to what it already is changes nothing; an old game without reconciliation is off.
    expect(setReconEnabled(off.state, false, p).state).toBe(off.state);
    const old: GameState = { ...createInitialState(5, P), recon: undefined };
    expect(setReconEnabled(old, false, P).state).toBe(old);
    const on = setReconEnabled(old, true, P).state;
    expect(on.recon).toEqual({ ...createInitialState(5, P).recon, enabled: true });
  });

  it('resolves only the breaks named, or all when none are', () => {
    const p = ALL_DUPLICATE;
    const s = settledDay1(p);
    const open = openBreaks(s);
    expect(openBreaks(resolveBreaks(s, 'player', p, [open[1].id]).state).map((b) => b.id)).toEqual(open.filter((b) => b.id !== open[1].id).map((b) => b.id));
    expect(openBreaks(resolveBreaks(s, 'player', p).state)).toEqual([]);
    expect(resolveBreaks(s, 'player', p, []).state).toBe(s);
  });
});

describe('the settlement and reconciliation analyst (R49, R50, R53)', () => {
  const analyst = (over: Partial<StaffMember> = {}): StaffMember => member({ id: 'staff-1', role: 'settlementAnalyst', skill: 3, capacity: 1, salaryPence: 0, ...over });
  /** Day 1 settled by the player with every capture broken, then the analyst on the books with `fallback`, played to 16:00 on day 2 and past it. */
  function day2With(p: Params, fallback: 'run' | 'judgement'): { state: GameState; events: SimEvent[]; before: GameState } {
    const settled = settledDay1(p);
    let s = toNextOpen(settled, p).state;
    for (const q of authorisationQueue(s)) s = run(s, 'approvePayment', { paymentId: q.id }, p).state;
    s = { ...s, staff: { ...s.staff, members: [...s.staff.members, analyst()] } };
    s = setRules(s, 'staff-1', { rules: [], fallback: { action: fallback } }, { day: 2, minute: 9 * 60 }).state;
    const before = s;
    const events: SimEvent[] = [];
    while (minuteOfDay(s.clock, p.clock) < 16 * 60 + 1) {
      for (const q of authorisationQueue(s)) s = run(s, 'approvePayment', { paymentId: q.id }, p).state;
      const r = tick(s, 1_000, p);
      s = r.state;
      events.push(...r.events);
    }
    return { state: s, events, before };
  }

  it('resolves every open break in their name before running the day’s batch', () => {
    const p = EXACT(ALL_DUPLICATE);
    const { state, before } = day2With(p, 'run');
    const day1Breaks = openBreaks(before);
    expect(day1Breaks.length).toBeGreaterThan(0);
    const decisions = state.work.decisions.filter((d) => d.station === 'settlement');
    expect(decisions).toEqual([expect.objectContaining({ itemId: batchItemId(2), done: 'run', mistake: null })]);
    for (const b of day1Breaks) expect(reconOf(state).breaks.find((x) => x.id === b.id)).toMatchObject({ status: 'resolved', closed: { day: 2, minute: 16 * 60, by: 'staff-1', postingId: null } });
    expect(state.settlement.batches.at(-1)).toMatchObject({ id: 'batch-2', by: 'staff-1', day: 2 });
    // Day 2's own breaks stay open for tomorrow; nothing was written off.
    expect(openBreaks(state).every((b) => b.batchId === 'batch-2')).toBe(true);
    expect(balance(state.ledger, 'reconciliationLosses')).toBe(0);
    expect(state.incidents.items).toEqual([]);
    // Tomorrow batch-1 is paid, released; batch-2 is held.
    const day3 = toNextOpen(state, p).state;
    for (const l of day3.settlement.batches[0].merchants) if (owed(l) > 0) expect(l.held).toEqual({ day: 2, releasedDay: 3 });
    for (const l of day3.settlement.batches[1].merchants) if (owed(l) > 0 && reconOf(day3).breaks.some((b) => b.batchId === 'batch-2' && b.merchantId === l.merchantId)) expect(isHeld(l)).toBe(true);
  });

  it('waits for them with nothing captured: a break open is the batch to work', () => {
    const p = EXACT(ALL_DUPLICATE);
    let s = toNextOpen(settledDay1(p), p).state;
    s = { ...s, staff: { ...s.staff, members: [...s.staff.members, analyst()] } };
    s = setRules(s, 'staff-1', { rules: [], fallback: { action: 'run' } }, { day: 2, minute: 9 * 60 }).state;
    // Decline the day's payments: nothing captured waits.
    while (minuteOfDay(s.clock, p.clock) < 16 * 60 + 1) {
      for (const q of authorisationQueue(s)) s = run(s, 'declinePayment', { paymentId: q.id }, p).state;
      s = tick(s, 1_000, p).state;
    }
    expect(openBreaks(s)).toEqual([]);
    expect(s.work.decisions.filter((d) => d.station === 'settlement')).toEqual([expect.objectContaining({ done: 'run' })]);
    expect(s.settlement.batches.map((b) => b.id)).toEqual(['batch-1']);
  });

  it('on a slip runs the batch over the open breaks: each written off from cash, traced to an incident', () => {
    const p = ALWAYS(ALL_DUPLICATE);
    const { state, events, before } = day2With(p, 'run');
    const open = openBreaks(before);
    const decision = state.work.decisions.find((d) => d.station === 'settlement');
    expect(decision).toMatchObject({ itemId: batchItemId(2), intended: 'run', done: 'runOverBreak', mistake: 'slip', errorBps: 10_000 });
    const written = open.map((b) => reconOf(state).breaks.find((x) => x.id === b.id) as ReconBreak);
    let total = 0;
    for (const b of written) {
      expect(b).toMatchObject({ status: 'paidOver', closed: { day: 2, minute: 16 * 60, by: 'staff-1' } });
      const posting = state.ledger.postings.find((x) => x.id === b.closed?.postingId);
      expect(posting?.lines).toEqual([
        { account: 'reconciliationLosses', amount: breakAmount(b) },
        { account: 'cash', amount: -breakAmount(b) },
      ]);
      total += breakAmount(b);
    }
    expect(balance(state.ledger, 'reconciliationLosses')).toBe(total);
    expect(ofType(events, 'breakPaidOver').map((e) => [e.breakId, e.amount, e.by])).toEqual(written.map((b) => [b.id, breakAmount(b), 'staff-1']));
    // The batch still ran, in their name.
    expect(state.settlement.batches.at(-1)).toMatchObject({ id: 'batch-2', by: 'staff-1' });
    // One incident, a slip, with a cost for each break.
    expect(state.incidents.items).toHaveLength(1);
    const incident = state.incidents.items[0];
    expect(incident).toMatchObject({ staffId: 'staff-1', station: 'settlement', mistake: 'slip', status: 'open' });
    expect(incident.costs).toEqual(
      written.map((b) => ({
        cause: 'paidOverBreak',
        decisionId: decision?.id,
        paymentId: b.paymentId,
        chargebackId: null,
        settlementDay: 2,
        day: 2,
        minute: 16 * 60,
        amount: breakAmount(b),
        fromCash: breakAmount(b),
        postingIds: [b.closed?.postingId],
      })),
    );
    // The payouts they held are released at the next open.
    const day3 = toNextOpen(state, p).state;
    for (const l of day3.settlement.batches[0].merchants) if (owed(l) > 0) expect(l.payoutPostingId).not.toBe(null);
  });

  it('on a wrong judgement call runs over them too, as judgement', () => {
    const p = ALWAYS(ALL_DUPLICATE);
    const { state } = day2With(p, 'judgement');
    expect(state.work.decisions.find((d) => d.station === 'settlement')).toMatchObject({ intended: 'judgement', done: 'runOverBreak', mistake: 'judgement' });
    expect(state.incidents.items).toHaveLength(1);
    expect(state.incidents.items[0].mistake).toBe('judgement');
    expect(state.incidents.items[0].costs.map((c) => c.cause)).toEqual(state.incidents.items[0].costs.map(() => 'paidOverBreak'));
    expect(state.incidents.items[0].costs.length).toBeGreaterThan(0);
  });

  it('slips into running over the breaks with exactly one open, and into leaving the batch unrun with none', () => {
    const s = settledDay1(NONE);
    const target = s.payments.items.find((x) => x.status === 'captured') as Payment;
    const one = findBreaks({ ...s, recon: { ...reconOf(s), enabled: true } }, 'batch-1', [target], ALL_DUPLICATE).state;
    expect(openBreaks(one)).toHaveLength(1);
    const slip = SETTLEMENT_WORK.slip as NonNullable<typeof SETTLEMENT_WORK.slip>;
    expect(slip(one, batchItemId(1), 'run')).toBe('runOverBreak');
    expect(slip(s, batchItemId(1), 'run')).toBe('skip');
  });

  it('on a slip with no break open leaves the batch unrun, as before', () => {
    const p = ALWAYS(NONE);
    const { state } = day2With(p, 'run');
    expect(state.work.decisions.find((d) => d.station === 'settlement')).toMatchObject({ done: 'skip', mistake: 'slip' });
    expect(balance(state.ledger, 'reconciliationLosses')).toBe(0);
  });

  it('names every write-off and held payout in the feed and the payment’s trail (R57, R58)', () => {
    const p = ALWAYS(ALL_DUPLICATE);
    const day3 = toNextOpen(day2With(p, 'run').state, p).state;
    const index = postingPayments(paymentTrails(day3, p.clock));
    for (const b of reconOf(day3).breaks.filter((x) => x.status === 'paidOver')) expect(index.get(b.closed?.postingId as string)).toEqual([b.paymentId]);
    const causes = moneyCauses(day3, p.clock);
    expect(causes.filter((c) => c.kind === 'breakWrittenOff').length).toBe(reconOf(day3).breaks.filter((x) => x.status === 'paidOver').length);
    const heldLines = day3.settlement.batches.flatMap((b) => b.merchants.filter((l) => l.held !== undefined));
    expect(heldLines.length).toBeGreaterThan(0);
    expect(causes.filter((c) => c.kind === 'payoutHeld').length).toBe(heldLines.length);
    const feed = feedEntries(day3, p);
    expect(JSON.stringify(feed)).not.toMatch(/undefined|NaN/);
    expect(feed.some((e) => e.kind === 'breakWrittenOff' && e.text.includes('written off from your cash'))).toBe(true);
    expect(feed.some((e) => e.kind === 'payoutHeld' && e.text.includes('reconciliation break'))).toBe(true);
  });
});

describe('the settlement panel shows the breaks (R34)', () => {
  it('lists each open break with what it holds, and the breaks closed', () => {
    const p = ALL_DUPLICATE;
    const s = settledDay1(p);
    const model = settlementModel(s, p);
    expect(model.reconOn).toBe(true);
    expect(model.breaks.map((r) => r.id)).toEqual(openBreaks(s).map((b) => b.id));
    const [b] = openBreaks(s);
    expect(model.breaks[0].text).toContain(`Duplicate capture in batch-1: ${b.paymentId}`);
    expect(model.breaks[0].text).toContain('shows it twice');
    expect(model.status).toContain(`${openBreaks(s).length} reconciliation breaks open`);
    const resolved = run(s, 'resolveBreak', { breakId: b.id }, p).state;
    expect(settlementModel(resolved, p).closedBreaks[0]).toContain(`${b.id}, duplicate capture on ${b.paymentId}: resolved by you`);
    const held = toNextOpen(resolved, p).state;
    expect(settlementModel(held, p).due.some((d) => d.startsWith('Held since Day 2'))).toBe(true);
    expect(settlementModel(createInitialState(1, P), P).reconOn).toBe(false);
  });
});

describe('a game with breaks saves, compacts and migrates (R69, R73, P9)', () => {
  it('round-trips its breaks and held payouts through a save', () => {
    const p = ALL_DUPLICATE;
    const s = toNextOpen(settledDay1(p), p).state;
    const read = readSave(serialiseSave(s, { build: 't', generation: 1 }, p));
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.state).toEqual(compactState(s, p));
    expect(read.state.recon).toEqual(s.recon);
  });

  it('migrates a format 3 game with no reconciliation to format 4 unchanged but for its state version', () => {
    const body = JSON.parse(JSON.stringify({ ...createInitialState(2, P), stateVersion: 2, recon: undefined, prearb: undefined, office: undefined }));
    expect(Object.hasOwn(body, 'recon')).toBe(false);
    // The chain goes on to the running format: pre-arbitration (format 5) and the office (format 6) add nothing either.
    expect(migrateBody(body, 3)).toEqual({ ok: true, body: { ...body, stateVersion: 5 } });
    expect(migrateBody({ ...body, recon: {} }, 3)).toEqual({ ok: false, problem: 'migration from format 3 failed: format 3 has no reconciliation' });
    expect(migrateBody({ ...body, stateVersion: 3 }, 3)).toEqual({ ok: false, problem: 'migration from format 3 failed: not a format 3 game state' });
  });

  it('folds old resolved breaks and keeps open and paid-over ones', () => {
    const p = ALL_DUPLICATE;
    const s = settledDay1(p);
    const [a, b, c] = openBreaks(s);
    const resolved = resolveBreaks(s, 'player', p, [a.id]).state;
    const recon = reconOf(resolved);
    const paidOver = { ...c, status: 'paidOver' as const, closed: { day: 1, minute: 960, by: 'staff-1' as const, postingId: 'p1' } };
    const late: GameState = { ...resolved, clock: { day: 40, msIntoDay: 0 }, recon: { ...recon, breaks: recon.breaks.map((x) => (x.id === c.id ? paidOver : x)) } };
    const kept = reconOf(compactState(late, p)).breaks.map((x) => x.id);
    expect(kept).not.toContain(a.id);
    expect(kept).toContain(b.id);
    expect(kept).toContain(c.id);
  });
});

describe('the reconciliation parameters', () => {
  const errors = (over: Partial<ReconParams>) => reconParamsErrors(withRecon(over));
  const RATES = 'duplicateBps, missingBps and mismatchBps must each be from 0 to 10000 basis points, and together at most 10000';
  const SHARE = 'mismatchShare must run from at least 1 to below 10000 basis points, min no more than max';

  it('accepts the game’s own, and every edge of the sound range', () => {
    expect(reconParamsErrors(P)).toEqual([]);
    expect(errors({ duplicateBps: 5_000, missingBps: 3_000, mismatchBps: 2_000 })).toEqual([]);
    expect(errors({ duplicateBps: 0, missingBps: 0, mismatchBps: 0 })).toEqual([]);
    expect(errors({ mismatchShare: { minBps: 1, maxBps: 1 } })).toEqual([]);
    expect(errors({ mismatchShare: { minBps: 1, maxBps: 9_999 } })).toEqual([]);
    expect(errors({ heldPayoutPenalty: 0 })).toEqual([]);
  });

  it('refuses each way past it', () => {
    expect(errors({ duplicateBps: 5_000, missingBps: 3_000, mismatchBps: 2_001 })).toEqual([RATES]);
    expect(errors({ duplicateBps: -1 })).toEqual([RATES]);
    expect(errors({ missingBps: 10_001 })).toEqual([RATES]);
    expect(errors({ mismatchBps: 0.5 })).toEqual([RATES]);
    expect(errors({ mismatchShare: { minBps: 0, maxBps: 10 } })).toEqual([SHARE]);
    expect(errors({ mismatchShare: { minBps: 11, maxBps: 10 } })).toEqual([SHARE]);
    expect(errors({ mismatchShare: { minBps: 1, maxBps: 10_000 } })).toEqual([SHARE]);
    expect(errors({ heldPayoutPenalty: -1 })).toEqual(['heldPayoutPenalty must be a whole number, 0 or more']);
    expect(errors({ heldPayoutPenalty: 1.5 })).toEqual(['heldPayoutPenalty must be a whole number, 0 or more']);
  });
});

describe('the shell gives each game the build’s reconciliation flag (R81)', () => {
  it('a new game and a continued one take it: switched off, a continued game’s open breaks are resolved', () => {
    const p = ALL_DUPLICATE;
    const broken = settledDay1(p);
    expect(openBreaks(broken).length).toBeGreaterThan(0);
    const command = createCommandFactory('t');
    const off = createStore(createInitialState(1, P), P);
    const offControls = createRunEnd(off, P, { newSeed: () => 5, command, reconciliationBreaks: false });
    offControls.restart(broken);
    expect(openBreaks(off.state)).toEqual([]);
    expect(reconOf(off.state).enabled).toBe(false);
    offControls.onNewGame();
    expect(reconOf(off.state).enabled).toBe(false);
    const on = createStore(createInitialState(1, P), P);
    const onControls = createRunEnd(on, P, { newSeed: () => 5, command, reconciliationBreaks: true });
    onControls.restart(broken);
    expect(on.state).toBe(broken);
    onControls.onNewGame();
    expect(reconOf(on.state)).toMatchObject({ enabled: true, breaks: [] });
    // The shell passes this build's flag, which is on by default.
    expect(flags.reconciliationBreaks).toBe(true);
  });
});
