// Save compaction (R73, P15): detail past the fold horizon folds into totals while every ledger
// balance, every open chargeback window and everything the core still reads stays as it was. The
// runs are seeded long plays (compact.play.ts) under the game's own parameters.
import { describe, expect, it } from 'vitest';
import { CHARGEBACK_REASONS, PARAMS, type Params } from '../../src/params/params.ts';
import { chargebackDone, compactState, FOLD_WEEK_DAYS, foldThroughDay, KEEP_COMMAND_IDS, KEEP_LAST_BATCHES, KEEP_LAST_CHARGEBACKS, weekOf } from '../../src/save/compact.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { applyCommand, type Command } from '../../src/sim/core.ts';
import { MAX_CHAIN_LINKS, collateralRequirement, currentRatio, type BankReview } from '../../src/sim/bank.ts';
import type { Chargeback, ChargebackOutcome, ChargebackRecovery, Holder } from '../../src/sim/disputes.ts';
import { accountEntries, ledgerAccounts, moneyCauses, paymentTrails, type TrailStep } from '../../src/sim/explain.ts';
import { balances, trialBalance, type Posting } from '../../src/sim/ledger.ts';
import type { Payment } from '../../src/sim/payments.ts';
import { holdRemaining, reserveHeld, type ReserveHold } from '../../src/sim/reserves.ts';
import { settlementPreview, unsettledCaptures, type SettledMerchant, type SettlementBatch } from '../../src/sim/settlement.ts';
import type { Escalation } from '../../src/sim/staff/work.ts';
import type { GameState } from '../../src/sim/state.ts';
import { firstReviewReport, lossesByReason } from '../../src/sim/story.ts';
import { feedEntries } from '../../src/ui/feed.ts';
import { incidentsModel } from '../../src/ui/incident.ts';
import { boardModel } from '../../src/ui/panels/board.ts';
import { DISPUTE_HISTORY_SHOWN, disputesModel, refundsModel } from '../../src/ui/panels/disputes.ts';
import { accountView, paymentView } from '../../src/ui/panels/ledger.ts';
import { merchantCards } from '../../src/ui/panels/merchants.ts';
import { settlementModel } from '../../src/ui/panels/settlement.ts';
import { hudModel } from '../../src/ui/hud.ts';
import { longRunner, playUntil } from './compact.play.ts';

const W = PARAMS.disputes.windowDays;

// Each played once and shared: an unstaffed run to day 40, and a run whose payments analyst works by rules.
const RUN = playUntil(4, PARAMS, 40);
const STAFFED = playUntil(4, PARAMS, 40, { hire: true, rules: true });

/** Every posting id a record names, by the naming convention of the state's fields. */
function namedPostingIds(state: GameState): string[] {
  const ids: string[] = [];
  const walk = (value: unknown, key: string) => {
    if (Array.isArray(value)) {
      for (const v of value) walk(v, key);
    } else if (typeof value === 'object' && value !== null) {
      for (const [k, v] of Object.entries(value)) walk(v, k);
    } else if (typeof value === 'string' && /postingIds?$/i.test(key)) ids.push(value);
  };
  walk({ ...state, ledger: null }, '');
  return ids;
}

const merchantTotals = (batches: readonly SettlementBatch[]) => {
  const totals = new Map<string, number[]>();
  for (const b of batches) {
    for (const l of b.merchants) {
      const t = totals.get(l.merchantId) ?? Array(11).fill(0);
      [l.captures, l.gross, l.msc, l.interchange, l.margin, l.refunds, l.recoveries, l.carried, l.reserveHold, l.payout, l.recovered].forEach((v, i) => (t[i] += v));
      totals.set(l.merchantId, t);
    }
  }
  return totals;
};

describe('foldThroughDay', () => {
  const at = (day: number, params: Params = PARAMS) => foldThroughDay({ ...RUN, clock: { day, msIntoDay: 0 } }, params);

  it('is the day before the chargeback window, the monitoring period and the collateral volume days that still count', () => {
    // Defaults: a 12-day window, 3-day periods, 3 collateral volume days.
    expect(at(40)).toBe(27);
    expect(at(14)).toBe(1);
    expect(at(13)).toBe(0);
    expect(at(1)).toBe(0);
    expect(at(40, { ...PARAMS, bank: { ...PARAMS.bank, collateralVolumeDays: 20 } })).toBe(19);
    expect(at(40, { ...PARAMS, bank: { ...PARAMS.bank, monitoringPeriodDays: 15 } })).toBe(24);
    expect(at(40, { ...PARAMS, disputes: { ...PARAMS.disputes, windowDays: 16 } })).toBe(23);
  });

  it('leaves a game with nothing past the horizon as it is', () => {
    const young = playUntil(4, PARAMS, 13);
    expect(young.clock.day).toBe(13);
    expect(compactState(young, PARAMS)).toBe(young);
  });
});

describe('P15 and R73: compacting a 40-day game', () => {
  const H = foldThroughDay(RUN, PARAMS);
  const c = compactState(RUN, PARAMS);

  it('folds a great deal and leaves the game it is given unchanged', () => {
    const before = structuredClone(RUN);
    const again = compactState(RUN, PARAMS);
    expect(RUN).toStrictEqual(before);
    expect(again).toStrictEqual(c);
    expect(JSON.stringify(c).length).toBeLessThan(JSON.stringify(RUN).length / 2);
    expect(c.payments.items.length).toBeLessThan(RUN.payments.items.length / 2);
    expect(c.ledger.postings.length).toBeLessThan(RUN.ledger.postings.length / 2);
  });

  it('keeps every ledger balance and the trial balance at zero', () => {
    expect(balances(c.ledger)).toEqual(balances(RUN.ledger));
    expect(trialBalance(c.ledger)).toBe(0n);
    for (const p of c.ledger.postings) expect(p.lines.reduce((s, l) => s + l.amount, 0)).toBe(0);
  });

  it('keeps every posting after the horizon, in order, and every posting a kept record names', () => {
    expect(c.ledger.postings.filter((p) => p.day > H)).toEqual(RUN.ledger.postings.filter((p) => p.day > H));
    const ids = new Map(RUN.ledger.postings.map((p) => [p.id, p]));
    const kept = new Map(c.ledger.postings.map((p) => [p.id, p]));
    const named = namedPostingIds(c);
    expect(named.length).toBeGreaterThan(100);
    for (const id of named) expect(kept.get(id), id).toEqual(ids.get(id));
    expect(c.ledger.nextSeq).toBe(RUN.ledger.nextSeq);
    expect(c.ledger.postings.map((p) => p.seq)).toEqual([...c.ledger.postings.map((p) => p.seq)].sort((a, b) => a - b));
  });

  it('folds the rest of each week of folded days into one posting, every merchant’s together', () => {
    const totals = c.ledger.postings.filter((p) => p.memo.includes(' totals'));
    // Days 1 to 27 are folded: weeks 0 to 5 (days 1 to 30, the last only to day 27).
    expect(H).toBe(27);
    expect(totals.map((p) => weekOf(p.day))).toEqual([0, 1, 2, 3, 4, 5]);
    for (const p of totals) {
      expect(p.day).toBeLessThanOrEqual(H);
      const first = weekOf(p.day) * FOLD_WEEK_DAYS + 1;
      expect(p.memo).toBe(`Days ${first} to ${first + FOLD_WEEK_DAYS - 1} totals, folded`);
    }
    // A week's totals are every merchant's: the first week's touches both starting merchants.
    const merchants = new Set(totals[0].lines.flatMap((l) => (l.account.startsWith('merchant:') ? [l.account.split(':')[1]] : [])));
    expect([...merchants].sort()).toEqual(RUN.merchants.slice(0, 2).map((m) => m.id).sort());
    // Day H's captures now sit in the week's totals: no capture posting is left on a folded day for a folded payment.
    const folded = (p: Posting) => p.day <= H && p.memo.startsWith('Capture ');
    const keptCaptures = new Set(c.payments.items.map((p) => p.capturePostingId));
    expect(c.ledger.postings.filter(folded).every((p) => keptCaptures.has(p.id))).toBe(true);
    // Nothing after the horizon folds, though day 28 shares week 5 with day 27.
    expect(weekOf(H + 1)).toBe(weekOf(H));
    expect(c.ledger.postings.filter((p) => p.day === H + 1)).toEqual(RUN.ledger.postings.filter((p) => p.day === H + 1));
  });

  it('numbers the fold weeks from day 1 in fives', () => {
    expect([1, 5, 6, 10, 11].map(weekOf)).toEqual([0, 0, 1, 1, 2]);
    expect(FOLD_WEEK_DAYS).toBe(5);
  });

  it('folds each payment decided on or before the horizon, and keeps those decided after it, unchanged', () => {
    const ids = new Set(c.payments.items.map((p) => p.id));
    const decidedOn = (day: number) => RUN.payments.items.filter((p) => p.decision?.day === day);
    expect(decidedOn(H).length).toBeGreaterThan(0);
    expect(decidedOn(H + 1).length).toBeGreaterThan(0);
    const named = new Set(RUN.disputes.items.map((x) => x.paymentId));
    const needed = new Set(RUN.disputes.items.filter((x) => !chargebackDone(x, (d) => d <= H)).map((x) => x.paymentId));
    expect(needed.size).toBeLessThan(named.size);
    for (const p of decidedOn(H)) expect(ids.has(p.id), p.id).toBe(needed.has(p.id));
    for (const p of decidedOn(H + 1)) expect(ids.has(p.id), p.id).toBe(true);
    const after = RUN.payments.items.filter((p) => p.decision === null || p.decision.day > H);
    expect(c.payments.items.filter((p) => p.decision === null || p.decision.day > H)).toEqual(after);
    for (const p of after) expect(c.payments.items.find((x) => x.id === p.id)).toBe(p);
    expect(c.payments.nextSeq).toBe(RUN.payments.nextSeq);
  });

  it('leaves every open chargeback window as it was: its payment, its scheduled chargeback and every chargeback', () => {
    const open = RUN.payments.items.filter((p) => p.decision === null || p.decision.day + W >= RUN.clock.day);
    expect(open.length).toBeGreaterThan(20);
    for (const p of open) expect(c.payments.items).toContain(p);
    expect(c.disputes.scheduled).toBe(RUN.disputes.scheduled);
    expect(c.disputes.rng).toBe(RUN.disputes.rng);
    expect(c.disputes.nextSeq).toBe(RUN.disputes.nextSeq);
    expect(c.refunds.scheduled).toBe(RUN.refunds.scheduled);
    expect(c.payments.scheduled).toBe(RUN.payments.scheduled);
    // Every chargeback something can still happen to stays as it was, and finds the payment it is on.
    const old = (day: number) => day <= H;
    const live = RUN.disputes.items.filter((x) => !chargebackDone(x, old));
    expect(live.length).toBeGreaterThan(0);
    for (const x of live) {
      expect(c.disputes.items, x.id).toContain(x);
      expect(c.payments.items.some((p) => p.id === x.paymentId), x.id).toBe(true);
    }
  });

  it('folds each chargeback settled for good whose payment has folded, but the latest resolved ones the disputes panel lists', () => {
    const old = (day: number) => day <= H;
    const keptPayments = new Set(c.payments.items.map((p) => p.id));
    const shown = new Set(RUN.disputes.items.filter((x) => x.outcome !== null).slice(-KEEP_LAST_CHARGEBACKS));
    expect(KEEP_LAST_CHARGEBACKS).toBe(DISPUTE_HISTORY_SHOWN);
    // Every text a kept record outside the chargebacks holds: a reserve hold's uses name the chargebacks they recovered.
    const texts = new Set<string>();
    const walk = (v: unknown): void => {
      if (typeof v === 'string') texts.add(v);
      else if (typeof v === 'object' && v !== null) for (const x of Object.values(v)) walk(x);
    };
    walk({ ...c, ledger: null, disputes: { ...c.disputes, items: null } });
    const named = (x: Chargeback) => [x.id, x.debitPostingId, x.recovery?.postingId, x.outcome?.returnPostingId].some((id) => id != null && texts.has(id));
    expect(RUN.disputes.items.some((x) => chargebackDone(x, old) && !keptPayments.has(x.paymentId) && !shown.has(x) && named(x))).toBe(true);
    const folds = (x: Chargeback) => chargebackDone(x, old) && !keptPayments.has(x.paymentId) && !shown.has(x) && !named(x);
    expect(RUN.disputes.items.filter(folds).length).toBeGreaterThanOrEqual(3);
    expect(c.disputes.items).toEqual(RUN.disputes.items.filter((x) => !folds(x)));
    // The disputes panel reads the same.
    expect(disputesModel(c, PARAMS)).toEqual(disputesModel(RUN, PARAMS));
  });

  it('carries what the folded chargebacks cost by reason, so the losses by reason are the same', () => {
    expect(c.folded?.chargebacksThroughDay).toBe(H);
    const gone = RUN.disputes.items.filter((x) => !c.disputes.items.includes(x));
    const byId = new Map(RUN.ledger.postings.map((p) => [p.id, p]));
    const expected = Object.fromEntries(CHARGEBACK_REASONS.map((r) => [r, 0])) as Record<string, number>;
    let lines = 0;
    for (const x of gone) {
      for (const id of [x.debitPostingId, x.recovery?.postingId ?? null, x.outcome?.returnPostingId ?? null]) {
        if (id === null) continue;
        for (const l of (byId.get(id) as Posting).lines) if (l.account === 'chargebackLosses' || l.account === 'chargebackFees') {
          expected[x.reason] += l.amount;
          lines += 1;
        }
      }
    }
    expect(c.folded?.chargebackLosses).toEqual(expected);
    // A chargeback recovered in full nets to nothing on chargebackLosses; its fee still counts.
    expect(lines).toBeGreaterThanOrEqual(gone.length * 2);
    expect(gone.length).toBeGreaterThanOrEqual(3);
    expect(lossesByReason(c, c.ledger.postings)).toEqual(lossesByReason(RUN, RUN.ledger.postings));
    // Their postings fold with the week's: none is left that no chargeback names.
    const keptIds = new Set(c.ledger.postings.map((p) => p.id));
    for (const x of gone) expect(keptIds.has(x.debitPostingId), x.debitPostingId).toBe(false);
  });

  it('carries the paid batches of folded days forward into one, keeping each merchant’s totals', () => {
    expect(merchantTotals(c.settlement.batches)).toEqual(merchantTotals(RUN.settlement.batches));
    const carried = c.settlement.batches.filter((b) => b.paymentIds.length === 0);
    expect(carried).toHaveLength(1);
    const last = RUN.settlement.batches.filter((b) => b.day <= H).at(-1) as SettlementBatch;
    expect(carried[0]).toMatchObject({ id: last.id, day: last.day, minute: last.minute, by: 'player', payoutDay: last.payoutDay, paidDay: last.paidDay });
    expect(carried[0].merchants.every((l) => l.postingId === null && l.holdId === null)).toBe(true);
    // Each carried line names the last payout posting folded into it, so what was paid reads as paid.
    const lastPayout = new Map<string, string>();
    const original = new Map(RUN.settlement.batches.map((b) => [b.id, b]));
    for (const b of RUN.settlement.batches) {
      if (b.day > H || c.settlement.batches.some((x) => x.id === b.id && x !== carried[0] && x.merchants.length === b.merchants.length)) continue;
      const kept = c.settlement.batches.find((x) => x.id === b.id && x !== carried[0]);
      for (const l of b.merchants) if (l.payoutPostingId !== null && !kept?.merchants.some((k) => k.merchantId === l.merchantId)) lastPayout.set(l.merchantId, l.payoutPostingId);
    }
    for (const l of carried[0].merchants) expect(l.payoutPostingId, l.merchantId).toBe(lastPayout.get(l.merchantId));
    expect(carried[0].merchants.map((l) => l.merchantId)).toEqual([...carried[0].merchants.map((l) => l.merchantId)].sort());
    // Batches after the horizon are the same objects. One before it stays only for a payment that stays,
    // with only that payment's merchant's lines, as they were.
    expect(c.settlement.batches.filter((b) => b.day > H)).toEqual(RUN.settlement.batches.filter((b) => b.day > H));
    const merchantOf = new Map(c.payments.items.map((p) => [p.id, p.merchantId]));
    const kept = c.settlement.batches.filter((x) => x.day <= H && x !== carried[0]);
    expect(kept.length).toBeGreaterThan(0);
    for (const b of kept) {
      const was = original.get(b.id) as SettlementBatch;
      expect(b.paymentIds, b.id).toEqual(was.paymentIds.filter((id) => merchantOf.has(id)));
      expect(b.paymentIds.length, b.id).toBeGreaterThan(0);
      const stays = new Set(b.paymentIds.map((id) => merchantOf.get(id)));
      expect(b.merchants, b.id).toEqual(was.merchants.filter((l) => stays.has(l.merchantId)));
    }
    expect(c.settlement.nextBatchSeq).toBe(RUN.settlement.nextBatchSeq);
  });

  it('never settles a payment twice, and settles the same next batch', () => {
    expect(unsettledCaptures(c).map((p) => p.id)).toEqual(unsettledCaptures(RUN).map((p) => p.id));
    expect(settlementPreview(c, PARAMS)).toEqual(settlementPreview(RUN, PARAMS));
  });

  it('folds reserve holds released on or before the horizon, and keeps every other hold and what is left of it', () => {
    const kept = new Set(c.reserves.holds.map((h) => h.id));
    let spent = 0;
    for (const h of RUN.reserves.holds) {
      if (h.releasedDay === null || h.releasedDay > H) {
        // A hold used up by recoveries on folded days folds too: nothing is left of it to release.
        if (!kept.has(h.id)) {
          spent++;
          expect(h.takenDay, h.id).toBeLessThanOrEqual(H);
          expect(RUN.reserves.uses.filter((u) => u.holdId === h.id).every((u) => u.day <= H), h.id).toBe(true);
          expect(holdRemaining(RUN.reserves, h), h.id).toBe(0);
        } else expect(holdRemaining(c.reserves, h)).toBe(holdRemaining(RUN.reserves, h));
      }
    }
    expect(spent).toBeLessThan(RUN.reserves.holds.length);
    expect(RUN.reserves.holds.some((h) => h.releasedDay !== null && h.releasedDay <= H && !kept.has(h.id))).toBe(true);
    for (const m of RUN.merchants) expect(reserveHeld(c.ledger, m.id)).toBe(reserveHeld(RUN.ledger, m.id));
    for (const u of c.reserves.uses) expect(kept.has(u.holdId)).toBe(true);
  });

  it('keeps the latest collateral assessment, every top-up and every one after the horizon', () => {
    const a = RUN.bank.assessments;
    const expected = a.filter((x, i) => x.day > H || x.topUp > 0 || i === a.length - 1);
    expect(c.bank.assessments).toEqual(expected);
    expect(expected.length).toBeLessThan(a.length);
    // Every review here passed and no incident waits on a report, so only the latest and those after the horizon stay.
    const reviews = RUN.bank.reviews;
    expect(reviews.every((r) => r.outcome === 'pass')).toBe(true);
    expect(c.bank.reviews).toEqual(reviews.filter((r, i) => r.day > H || i === reviews.length - 1));
    expect(c.bank.reviews.length).toBeLessThan(reviews.length);
    expect(collateralRequirement(c, PARAMS)).toEqual(collateralRequirement(RUN, PARAMS));
    expect(currentRatio(c, PARAMS)).toEqual(currentRatio(RUN, PARAMS));
  });

  it('touches nothing else', () => {
    // A 40-day game has applied fewer commands than a save keeps.
    expect(RUN.appliedCommandIds.length).toBeLessThan(KEEP_COMMAND_IDS);
    for (const key of ['seed', 'rng', 'clock', 'merchants', 'merchantRng', 'tutorial', 'staff', 'incidents', 'story', 'appliedCommandIds', 'companyName'] as const) {
      expect(c[key], key).toBe(RUN[key]);
    }
  });
});

describe('compaction’s boundaries, on crafted records', () => {
  const H = foldThroughDay(RUN, PARAMS);

  it('keeps the latest KEEP_COMMAND_IDS applied command ids, oldest first, and all of them while there are no more', () => {
    const ids = (n: number) => Array.from({ length: n }, (_, i) => `s-${i + 1}`);
    const exactly = ids(KEEP_COMMAND_IDS);
    const at = compactState({ ...RUN, appliedCommandIds: exactly }, PARAMS);
    expect(at.appliedCommandIds).toBe(exactly);
    const over = compactState({ ...RUN, appliedCommandIds: ids(KEEP_COMMAND_IDS + 1) }, PARAMS).appliedCommandIds;
    expect(over).toEqual(ids(KEEP_COMMAND_IDS + 1).slice(1));
    expect(over[0]).toBe('s-2');
    expect(KEEP_COMMAND_IDS).toBe(1_000);
    // The ids it keeps are still refused a second time (R21).
    const last = over[over.length - 1];
    const played = compactState({ ...RUN, appliedCommandIds: over }, PARAMS);
    expect(applyCommand(played, { id: last, type: 'runSettlement', payload: {} } as Command, PARAMS).events[0]).toMatchObject({ type: 'commandIgnored', id: last });
  });

  it('keeps a chargeback settled for good that a kept record names, or whose postings a kept record names, and one whose payment is kept', () => {
    const old = (day: number) => day <= H;
    const keptPayments = new Set(compactState(RUN, PARAMS).payments.items.map((p) => p.id));
    const shown = new Set(RUN.disputes.items.filter((x) => x.outcome !== null).slice(-KEEP_LAST_CHARGEBACKS));
    const [a, b, d] = RUN.disputes.items.filter((x) => chargebackDone(x, old) && !keptPayments.has(x.paymentId) && !shown.has(x));
    expect(d).toBeDefined();
    const kept = (s: GameState) => new Set(compactState(s, PARAMS).disputes.items.map((x) => x.id));
    expect(kept(RUN).has(a.id)).toBe(false);
    // Named by an escalation's item, by a record naming its debit posting, or its payment kept by an escalation.
    const esc = (itemId: string): Escalation => ({ id: 'esc-9', decisionId: 'dec-9', staffId: 'staff-1', station: 'disputes', itemId, day: H, minute: 600, deadlineDay: H, deadlineMinute: 1020 });
    expect(kept({ ...RUN, work: { ...RUN.work, escalations: [esc(a.id)] } }).has(a.id)).toBe(true);
    expect(kept({ ...RUN, bank: { ...RUN.bank, runEnd: null, assessments: [...RUN.bank.assessments.slice(0, -1), { ...(RUN.bank.assessments.at(-1) as (typeof RUN.bank.assessments)[number]), postingId: b.debitPostingId }] } }).has(b.id)).toBe(true);
    expect(kept({ ...RUN, work: { ...RUN.work, escalations: [{ ...esc(d.paymentId), station: 'authorisation' as const }] } }).has(d.id)).toBe(true);
    // Not yet settled for good: its outcome falls the day after the horizon.
    const late = { ...a, outcome: { ...(a.outcome as ChargebackOutcome), day: H + 1 } };
    expect(kept({ ...RUN, disputes: { ...RUN.disputes, items: RUN.disputes.items.map((x) => (x === a ? late : x)) } }).has(a.id)).toBe(true);
    const onH = { ...a, outcome: { ...(a.outcome as ChargebackOutcome), day: H } };
    expect(kept({ ...RUN, disputes: { ...RUN.disputes, items: RUN.disputes.items.map((x) => (x === a ? onH : x)) } }).has(a.id)).toBe(false);
  });

  it('counts losses by reason from the carried totals, skipping a folded loss posting on or before the day folded through and no later', () => {
    const zero = Object.fromEntries(CHARGEBACK_REASONS.map((r) => [r, 0])) as Record<(typeof CHARGEBACK_REASONS)[number], number>;
    const state: GameState = { ...RUN, disputes: { ...RUN.disputes, items: [] }, folded: { chargebacksThroughDay: 10, chargebackLosses: { ...zero, fraud: 2_500, duplicate: 40 } } };
    const loss = (day: number): Posting => ({ id: `fold-${day}`, seq: 1, currency: 'GBP', day, minute: 600, memo: 'Days totals, folded', lines: [{ account: 'chargebackLosses', amount: 900 }, { account: 'cash', amount: -900 }] });
    expect(lossesByReason(state, [loss(9), loss(10)])).toEqual({ ...zero, fraud: 2_500, duplicate: 40 });
    expect(() => lossesByReason(state, [loss(11)])).toThrow(/for no chargeback/);
    expect(() => lossesByReason({ ...state, folded: undefined }, [loss(1)])).toThrow(/for no chargeback/);
    expect(lossesByReason({ ...state, folded: undefined }, [])).toEqual(zero);
  });

  it('keeps the horizon it folded through moving with every save, and nothing to carry until a chargeback folds', () => {
    const young = playUntil(4, PARAMS, 15);
    const first = compactState(young, PARAMS);
    expect(first.folded).toBeUndefined();
    const prior = { chargebacksThroughDay: H - 3, chargebackLosses: Object.fromEntries(CHARGEBACK_REASONS.map((r) => [r, 7])) as Record<(typeof CHARGEBACK_REASONS)[number], number> };
    const noneToFold = { ...RUN, disputes: { ...RUN.disputes, items: RUN.disputes.items.filter((x) => !chargebackDone(x, (d) => d <= H)) }, folded: prior };
    expect(compactState(noneToFold, PARAMS).folded).toEqual({ ...prior, chargebacksThroughDay: H });
    const ahead = { ...noneToFold, folded: { ...prior, chargebacksThroughDay: H } };
    expect(compactState(ahead, PARAMS).folded).toBe(ahead.folded);
  });
  const ids = (s: GameState) => new Set(s.payments.items.map((p) => p.id));

  it('keeps a captured payment past the horizon that no batch has settled, and folds a declined one', () => {
    const victim = RUN.payments.items.find((p) => p.status === 'captured' && p.decision !== null && p.decision.day === H && !RUN.disputes.items.some((x) => x.paymentId === p.id)) as Payment;
    const unbatched: GameState = { ...RUN, settlement: { ...RUN.settlement, batches: RUN.settlement.batches.map((b) => ({ ...b, paymentIds: b.paymentIds.filter((id) => id !== victim.id) })) } };
    expect(ids(compactState(unbatched, PARAMS)).has(victim.id)).toBe(true);
    expect(ids(compactState(RUN, PARAMS)).has(victim.id)).toBe(false);
    const declined = RUN.payments.items.find((p) => p.status === 'declined' && p.decision !== null && p.decision.day <= H);
    expect(declined).toBeDefined();
    expect(ids(compactState(RUN, PARAMS)).has((declined as Payment).id)).toBe(false);
  });

  it('keeps an undecided payment however old, and a payment an escalation or a refund still to settle names', () => {
    const old = RUN.payments.items.filter((p) => p.decision !== null && p.decision.day === H && p.status === 'captured' && !RUN.disputes.items.some((x) => x.paymentId === p.id));
    const [a, b, d] = old;
    expect(d).toBeDefined();
    const state: GameState = {
      ...RUN,
      payments: { ...RUN.payments, items: RUN.payments.items.map((p) => (p.id === a.id ? { ...p, status: 'pending', decision: null, capturePostingId: null } : p)) },
      work: { ...RUN.work, escalations: [{ id: 'esc-1', decisionId: 'dec-1', staffId: 'staff-1', station: 'authorisation', itemId: b.id, day: H, minute: 600, deadlineDay: H, deadlineMinute: 1020 }] },
      refunds: { ...RUN.refunds, items: [{ id: 'refund-99', paymentId: d.id, merchantId: d.merchantId, amount: 1, day: H, minute: 600, postingId: 'p1', batchId: null }] },
    };
    const kept = ids(compactState(state, PARAMS));
    expect([a.id, b.id, d.id].map((id) => kept.has(id))).toEqual([true, true, true]);
  });

  it('folds a refund that has settled on or before the horizon, and keeps one after it, still to settle, or on a payment that stays', () => {
    // Each on its own payment, which folds once nothing names it; a refund on a payment that stays, stays.
    const [p, q, r, k] = RUN.payments.items.filter((x) => x.status === 'captured' && x.decision !== null && x.decision.day <= H && !RUN.disputes.items.some((c) => c.paymentId === x.id));
    const refund = (id: string, on: Payment, day: number, batchId: string | null) => ({ id, paymentId: on.id, merchantId: on.merchantId, amount: 1, day, minute: 600, postingId: 'p1', batchId });
    const state: GameState = { ...RUN, refunds: { ...RUN.refunds, items: [refund('r-at', p, H, 'batch-1'), refund('r-after', q, H + 1, 'batch-1'), refund('r-open', r, H, null), refund('r-kept', k, H, 'batch-1'), refund('r-kept-open', k, H, null)] } };
    expect(compactState(state, PARAMS).refunds.items.map((x) => x.id)).toEqual(['r-after', 'r-open', 'r-kept', 'r-kept-open']);
  });

  it('folds a hold released on the horizon, keeps one released the day after or never, and drops the uses of a folded hold', () => {
    const [h1, h2, h3] = RUN.reserves.holds;
    const state: GameState = {
      ...RUN,
      reserves: {
        ...RUN.reserves,
        holds: [
          { ...h1, releasedDay: H, releasePostingId: h1.postingId },
          { ...h2, releasedDay: H + 1, releasePostingId: h2.postingId },
          { ...h3, releasedDay: null, releasePostingId: null },
        ],
        uses: [
          { holdId: h1.id, merchantId: h1.merchantId, chargebackId: 'cb-1', amount: 1, day: 2 },
          { holdId: h2.id, merchantId: h2.merchantId, chargebackId: 'cb-1', amount: 1, day: 2 },
        ],
      },
    };
    const c = compactState(state, PARAMS);
    expect(c.reserves.holds.map((h) => h.id)).toEqual([h2.id, h3.id]);
    expect(c.reserves.uses.map((u) => u.holdId)).toEqual([h2.id]);
  });

  it('folds a hold released before the horizon even while a kept batch names it', () => {
    const victim = RUN.payments.items.find((p) => p.status === 'captured' && p.decision !== null && p.decision.day === 2) as Payment;
    const batch = RUN.settlement.batches.find((b) => b.paymentIds.includes(victim.id)) as SettlementBatch;
    const holdId = batch.merchants.find((l) => l.holdId !== null)?.holdId as string;
    const named: GameState = { ...RUN, disputes: { ...RUN.disputes, scheduled: [...RUN.disputes.scheduled, { paymentId: victim.id, reason: 'fraud', approvedDay: 2, arrivalDay: 99 }] } };
    const released = (s: GameState): GameState => ({ ...s, reserves: { ...s.reserves, holds: s.reserves.holds.map((h) => (h.id === holdId ? { ...h, releasedDay: 3, releasePostingId: h.postingId } : h)) } });
    const c = compactState(released(named), PARAMS);
    expect(c.payments.items.some((p) => p.id === victim.id)).toBe(true);
    expect(c.settlement.batches.some((b) => b.paymentIds.includes(victim.id))).toBe(true);
    expect(c.reserves.holds.some((h) => h.id === holdId)).toBe(false);
    expect(compactState(released(RUN), PARAMS).reserves.holds.some((h) => h.id === holdId)).toBe(false);
  });

  it('keeps a batch past the horizon until it is paid', () => {
    const last = RUN.settlement.batches.filter((b) => b.day <= H).at(-1) as SettlementBatch;
    const unpaid: GameState = { ...RUN, settlement: { ...RUN.settlement, batches: RUN.settlement.batches.map((b) => (b === last ? { ...b, paidDay: null } : b)) } };
    const c = compactState(unpaid, PARAMS);
    expect(c.settlement.batches.find((b) => b.id === last.id)).toEqual({ ...last, paidDay: null });
    expect(c.settlement.batches.filter((b) => b.paymentIds.length === 0)).toHaveLength(1);
  });

  describe('sponsor bank reviews (R39, R40, R62)', () => {
    const base = RUN.bank.reviews.find((r) => r.outcome === 'pass') as BankReview;
    const review = (day: number, outcome: BankReview['outcome'] = 'pass'): BankReview => ({ ...base, day, period: day, outcome });
    const kept = (reviews: BankReview[], over: Partial<GameState> = {}) => compactState({ ...RUN, ...over, bank: { ...RUN.bank, reviews } }, PARAMS).bank.reviews.map((r) => r.day);

    it('folds a review on the horizon and keeps one the day after it, and always the latest', () => {
      expect(kept([review(1), review(H), review(H + 1)])).toEqual([H + 1]);
      expect(kept([review(1), review(H - 1), review(H)])).toEqual([H]);
      expect(kept([review(H)])).toEqual([H]);
      expect(kept([])).toEqual([]);
    });

    it('keeps the run of reviews that were not a pass ending at the latest, and folds the pass before it', () => {
      expect(kept([review(1, 'warning'), review(2), review(3, 'warning'), review(4, 'fine'), review(H, 'warning')])).toEqual([3, 4, H]);
      // A run of exactly one: the latest only.
      expect(kept([review(1, 'warning'), review(2), review(H, 'fine')])).toEqual([H]);
      // A pass at the end keeps none of the run before it.
      expect(kept([review(1, 'warning'), review(2, 'fine'), review(H)])).toEqual([H]);
    });

    it(`keeps at most ${MAX_CHAIN_LINKS} of the run, the chain that ends a run`, () => {
      const run = Array.from({ length: MAX_CHAIN_LINKS + 1 }, (_, i) => review(i + 1, 'warning'));
      expect(H).toBeGreaterThan(MAX_CHAIN_LINKS + 1);
      expect(kept(run)).toEqual(run.slice(1).map((r) => r.day));
      expect(kept(run.slice(1))).toEqual(run.slice(1).map((r) => r.day));
    });

    it('keeps every review from the first incident’s day while the first-review report is still to come, and none before it', () => {
      const incident = STAFFED.incidents.items[0];
      expect(incident).toBeDefined();
      const at = (day: number) => ({ incidents: { ...RUN.incidents, items: [{ ...incident, day }] }, story: { ...RUN.story, firstReview: null } });
      expect(kept([review(2), review(3), review(4), review(H)], at(3))).toEqual([3, 4, H]);
      expect(kept([review(2), review(3), review(4), review(H)], at(4))).toEqual([4, H]);
      // No incident yet: nothing waits on the report.
      expect(kept([review(2), review(3), review(H)], { story: { ...RUN.story, firstReview: null } })).toEqual([H]);
      // The report raised: they fold.
      const raised = { open: false } as unknown as NonNullable<GameState['story']['firstReview']>;
      expect(kept([review(2), review(3), review(H)], { ...at(2), story: { ...RUN.story, firstReview: raised } })).toEqual([H]);
    });
  });

  it('keeps the latest assessment when it is before the horizon too', () => {
    const old = RUN.bank.assessments.filter((a) => a.day <= H && a.topUp === 0);
    const c = compactState({ ...RUN, bank: { ...RUN.bank, assessments: old } }, PARAMS);
    expect(c.bank.assessments).toEqual([old.at(-1)]);
  });

  it('carries forward the batches nothing names as run by whoever ran the last of them, with one line per merchant in merchant order, in whatever order their lines were', () => {
    const folding = RUN.settlement.batches.filter((b) => b.day <= H);
    const shuffled = (s: GameState, by: (b: SettlementBatch) => Holder): GameState => ({
      ...s,
      settlement: { ...s.settlement, batches: s.settlement.batches.map((b) => (folding.includes(b) ? { ...b, by: by(b), merchants: [...b.merchants].reverse() } : b)) },
    });
    const unnamed: GameState = { ...RUN, reserves: { ...RUN.reserves, holds: [], uses: [] }, bank: { ...RUN.bank, assessments: [] }, disputes: { ...RUN.disputes, items: [] } };
    // More than KEEP_LAST_BATCHES batches come after the horizon, so the last before it is the last to fold.
    expect(RUN.settlement.batches.length - folding.length).toBeGreaterThan(KEEP_LAST_BATCHES);
    const paid = folding.filter((b) => b.paidDay !== null);
    for (const [last, others] of [['staff-1', 'player'], ['player', 'staff-1']] as const) {
      const lastId = paid.at(-1)?.id;
      const c = compactState(shuffled(unnamed, (b) => (b.id === lastId ? last : others)), PARAMS).settlement.batches;
      const carried = c.filter((b) => b.paymentIds.length === 0);
      expect(carried).toHaveLength(1);
      // Nothing names these batches, so a staff member's are carried too, as run by whoever ran the last.
      expect(carried[0].id).toBe(lastId);
      expect(carried[0].by).toBe(last);
      const merchants = carried[0].merchants.map((l) => l.merchantId);
      expect(merchants.length).toBeGreaterThan(1);
      expect(merchants).toEqual([...new Set(RUN.merchants.map((m) => m.id))].filter((id) => merchants.includes(id)).sort());
    }
  });

  it('keeps who ran a folded batch that a kept record names, when it was not you, as a batch with no lines (R57)', () => {
    const folding = RUN.settlement.batches.filter((b) => b.day <= H && b.paidDay !== null);
    const [named, unnamedStaff, namedPlayer, last] = [folding[0], folding[1], folding[2], folding.at(-1) as SettlementBatch];
    const by = new Map<string, Holder>([[named.id, 'staff-1'], [unnamedStaff.id, 'staff-1'], [namedPlayer.id, 'player'], [last.id, 'staff-2']]);
    const holds = RUN.reserves.holds.filter((h) => h.releasedDay === null || h.releasedDay > H);
    const keptHold = (holds[0] ?? RUN.reserves.holds[0]) as ReserveHold;
    const state: GameState = {
      ...RUN,
      settlement: { ...RUN.settlement, batches: RUN.settlement.batches.map((b) => ({ ...b, by: by.get(b.id) ?? 'player' })) },
      reserves: { ...RUN.reserves, holds: [{ ...keptHold, batchId: named.id, releasedDay: null, releasePostingId: null }, { ...keptHold, id: `${keptHold.id}-p`, batchId: namedPlayer.id, releasedDay: null, releasePostingId: null }], uses: [] },
      bank: { ...RUN.bank, assessments: [] },
      disputes: { ...RUN.disputes, items: [] },
    };
    const c = compactState(state, PARAMS);
    const batches = c.settlement.batches;
    // The batch a hold names stays, with who ran it and nothing else: its lines are in the carried totals.
    expect(batches.find((b) => b.id === named.id)).toEqual({ ...named, by: 'staff-1', paymentIds: [], merchants: [] });
    // One run by no one else, or that nothing names, folds away.
    expect(batches.some((b) => b.id === namedPlayer.id)).toBe(false);
    expect(batches.some((b) => b.id === unnamedStaff.id)).toBe(false);
    expect(batches.find((b) => b.id === last.id)?.by).toBe('staff-2');
    expect(merchantTotals(batches)).toEqual(merchantTotals(state.settlement.batches));
    expect(compactState(c, PARAMS)).toEqual(c);
    const read = readSave(serialiseSave(c, { build: 'b', generation: 1 }));
    expect(read.ok && read.state).toEqual(c);
  });

  it('keeps a folded batch a staff member ran that holds a kept payment as itself, with every line, so the feed tells the run as it was (R57)', () => {
    const folding = RUN.settlement.batches.filter((b) => b.day <= H && b.paidDay !== null);
    const target = folding.find((b) => b.merchants.length > 1 && b.paymentIds.length > 1) as SettlementBatch;
    const stay = RUN.payments.items.find((p) => target.paymentIds.includes(p.id)) as Payment;
    const state: GameState = {
      ...RUN,
      settlement: { ...RUN.settlement, batches: RUN.settlement.batches.map((b) => (b === target ? { ...b, by: 'staff-1' } : b)) },
      work: { ...RUN.work, escalations: [{ id: 'esc-1', decisionId: 'dec-1', staffId: 'staff-1', station: 'authorisation', itemId: stay.id, day: H, minute: 600, deadlineDay: H, deadlineMinute: 1020 }] },
    };
    const c = compactState(state, PARAMS);
    const now = c.settlement.batches.find((b) => b.id === target.id) as SettlementBatch;
    const keptHere = target.paymentIds.filter((id) => c.payments.items.some((p) => p.id === id));
    expect(keptHere).toContain(stay.id);
    expect(keptHere.length).toBeLessThan(target.paymentIds.length);
    const stays = new Set(c.payments.items.filter((p) => keptHere.includes(p.id)).map((p) => p.merchantId));
    expect(now).toEqual({ ...target, by: 'staff-1', paymentIds: keptHere, merchants: target.merchants.map((l) => (stays.has(l.merchantId) ? l : { ...l, postingId: null, holdId: null })) });
    // The feed tells the run as it did: every capture it settled and every payout.
    const run = moneyCauses(c, PARAMS.clock).find((x) => x.key === `${target.id}:run`);
    if (run?.kind !== 'staffSettlement') throw new Error('no run entry');
    expect(run.batch.merchants.reduce((n, l) => n + l.captures, 0)).toBe(target.paymentIds.length);
    expect(run.batch.merchants.reduce((n, l) => n + l.payout, 0)).toBe(target.merchants.reduce((n, l) => n + l.payout, 0));
    expect(merchantTotals(c.settlement.batches)).toEqual(merchantTotals(state.settlement.batches));
    expect(compactState(c, PARAMS)).toStrictEqual(c);
  });

  it('keeps the feed naming who ran each batch a kept hold, release or top-up came from (R57)', () => {
    const staffId = STAFFED.staff.members[0]?.id as Holder;
    expect(staffId).toBeDefined();
    const ranByStaff: GameState = { ...STAFFED, settlement: { ...STAFFED.settlement, batches: STAFFED.settlement.batches.map((b) => ({ ...b, by: staffId })) } };
    const c = compactState(ranByStaff, PARAMS);
    expect(c.settlement.batches).not.toEqual(ranByStaff.settlement.batches);
    const before = new Map(feedEntries(ranByStaff, PARAMS).map((e) => [e.key, e.text]));
    const after = feedEntries(c, PARAMS);
    const both = after.filter((e) => before.has(e.key));
    expect(both.length).toBeGreaterThan(0);
    for (const e of both) expect(e.text, e.key).toBe(before.get(e.key));
    // Every batch a kept record names is still on record, with who ran it.
    const named = [...c.reserves.holds.map((h) => h.batchId), ...c.bank.assessments.map((a) => a.batchId)];
    const old = named.filter((id) => (ranByStaff.settlement.batches.find((b) => b.id === id)?.day ?? Infinity) <= foldThroughDay(ranByStaff, PARAMS));
    expect(old.length).toBeGreaterThan(0);
    for (const id of named) expect(c.settlement.batches.find((b) => b.id === id)?.by, id).toBe(staffId);
  });

  it('folds paydays on or before the horizon and keeps those after it', () => {
    const payday = (day: number) => ({ day, minute: 1020, fromDay: day, toDay: day, lines: [], total: 0, postingId: null });
    const state: GameState = { ...RUN, payroll: { paydays: [payday(H - 1), payday(H), payday(H + 1)] } };
    expect(compactState(state, PARAMS).payroll.paydays.map((p) => p.day)).toEqual([H + 1]);
  });
});

describe('what a chargeback, a used-up hold and the last batches keep, on crafted records', () => {
  const H = foldThroughDay(RUN, PARAMS);
  const old = (day: number) => day <= H;
  const done = RUN.disputes.items.find((x) => x.outcome !== null && x.recovery !== null) as Chargeback;
  const recovery = done.recovery as ChargebackRecovery;
  const outcome = done.outcome as ChargebackOutcome;
  const at = (arrivedDay: number, outcomeDay: number | null, rec: Partial<ChargebackRecovery> | null): Chargeback => ({
    ...done,
    arrivedDay,
    outcome: outcomeDay === null ? null : { ...outcome, day: outcomeDay },
    recovery: rec === null ? null : { ...recovery, day: H, fromNextBatch: 0, batchId: null, ...rec },
  });

  it('counts a chargeback done only once it arrived, was resolved and was recovered on folded days', () => {
    expect(done).toBeDefined();
    expect(chargebackDone(at(H, H, null), old)).toBe(true);
    expect(chargebackDone(at(H, H, {}), old)).toBe(true);
    expect(chargebackDone(at(H, null, null), old)).toBe(false);
    expect(chargebackDone(at(H + 1, H + 1, null), old)).toBe(false);
    expect(chargebackDone(at(H + 1, H, null), old)).toBe(false);
    expect(chargebackDone(at(H, H + 1, null), old)).toBe(false);
    expect(chargebackDone(at(H, H, { day: H + 1 }), old)).toBe(false);
    // Netted from a next batch: done only once that batch has run.
    expect(chargebackDone(at(H, H, { fromNextBatch: 1, batchId: null }), old)).toBe(false);
    expect(chargebackDone(at(H, H, { fromNextBatch: 1, batchId: 'batch-9' }), old)).toBe(true);
    expect(chargebackDone(at(H, H, { fromNextBatch: 0, batchId: 'batch-9' }), old)).toBe(true);
  });

  it('keeps a chargeback’s payment until the chargeback is done, and the chargeback always', () => {
    const p = RUN.payments.items.find((x) => x.id === done.paymentId) as Payment;
    const decided = { ...p, decision: { ...(p.decision as NonNullable<Payment['decision']>), day: H } };
    const withCb = (cb: Chargeback): GameState => ({
      ...RUN,
      payments: { ...RUN.payments, items: RUN.payments.items.map((x) => (x.id === p.id ? decided : x)) },
      disputes: { ...RUN.disputes, scheduled: [], items: [cb] },
    });
    const finished = compactState(withCb(at(H, H, null)), PARAMS);
    expect(finished.payments.items.some((x) => x.id === p.id)).toBe(false);
    expect(finished.disputes.items).toEqual([at(H, H, null)]);
    expect(compactState(withCb(at(H, H + 1, null)), PARAMS).payments.items.some((x) => x.id === p.id)).toBe(true);
    expect(compactState(withCb(at(H, null, null)), PARAMS).payments.items.some((x) => x.id === p.id)).toBe(true);
  });

  it('keeps an old payment an incident or the story names, though its chargeback is done', () => {
    const p = RUN.payments.items.find((x) => x.id === done.paymentId) as Payment;
    const incident = STAFFED.incidents.items[0];
    expect(incident).toBeDefined();
    const base: GameState = {
      ...RUN,
      payments: { ...RUN.payments, items: RUN.payments.items.map((x) => (x.id === p.id ? { ...x, decision: { ...(x.decision as NonNullable<Payment['decision']>), day: H } } : x)) },
      disputes: { ...RUN.disputes, scheduled: [], items: [at(H, H, null)] },
      incidents: { ...RUN.incidents, items: [] },
    };
    const kept = (s: GameState) => compactState(s, PARAMS).payments.items.some((x) => x.id === p.id);
    expect(kept(base)).toBe(false);
    expect(kept({ ...base, incidents: { ...base.incidents, items: [{ ...incident, costs: [{ ...incident.costs[0], paymentId: p.id }] }] } })).toBe(true);
  });

  it('folds a hold used up on folded days by recoveries, with its uses, and keeps one with anything left or used since', () => {
    const [h1, h2, h3, h4] = RUN.reserves.holds.filter((h) => h.amount > 1);
    expect(h4).toBeDefined();
    const unreleased = (h: ReserveHold, takenDay: number): ReserveHold => ({ ...h, takenDay, releasedDay: null, releasePostingId: null });
    const use = (h: ReserveHold, amount: number, day: number) => ({ holdId: h.id, merchantId: h.merchantId, chargebackId: done.id, amount, day });
    const state: GameState = {
      ...RUN,
      reserves: {
        ...RUN.reserves,
        holds: [unreleased(h1, H), unreleased(h2, H), unreleased(h3, H), unreleased(h4, H + 1)],
        uses: [
          // h1: used up exactly, in two uses on the horizon.
          use(h1, h1.amount - 1, H),
          use(h1, 1, H),
          // h2: a penny left.
          use(h2, h2.amount - 1, H),
          // h3: used up, but the last use is after the horizon.
          use(h3, h3.amount - 1, H),
          use(h3, 1, H + 1),
          // h4: used up, but taken after the horizon.
          use(h4, h4.amount, H + 1),
        ],
      },
    };
    const c = compactState(state, PARAMS);
    expect(c.reserves.holds.map((h) => h.id)).toEqual([h2.id, h3.id, h4.id]);
    expect(c.reserves.uses).toEqual(state.reserves.uses.slice(2));
    // Another hold's uses never count towards this one.
    const shared: GameState = { ...state, reserves: { ...state.reserves, uses: [use(h1, h1.amount - 1, H), use(h2, 1, H)] } };
    expect(compactState(shared, PARAMS).reserves.holds.some((h) => h.id === h1.id)).toBe(true);
  });

  // A game whose every batch is paid and old, and nothing names a payment, so each batch can fold.
  const bare = (batches: readonly SettlementBatch[]): GameState => ({
    ...RUN,
    disputes: { ...RUN.disputes, scheduled: [], items: [] },
    refunds: { ...RUN.refunds, scheduled: [], items: [] },
    settlement: { ...RUN.settlement, batches },
  });
  const oldBatches = RUN.settlement.batches.filter((b) => b.day <= H && b.paidDay !== null);

  it(`keeps the last ${KEEP_LAST_BATCHES} batches whole, the settlement panel’s history, and folds the one before them`, () => {
    expect(oldBatches.length).toBeGreaterThan(KEEP_LAST_BATCHES + 2);
    const c = compactState(bare(oldBatches), PARAMS).settlement.batches;
    expect(c).toHaveLength(KEEP_LAST_BATCHES + 1);
    oldBatches.slice(-KEEP_LAST_BATCHES).forEach((b, i) => expect(c[i + 1], b.id).toBe(b));
    const sixth = oldBatches.at(-KEEP_LAST_BATCHES - 1) as SettlementBatch;
    expect(c[0].id).toBe(sixth.id);
    expect(c[0].paymentIds).toEqual([]);
    expect(merchantTotals(c)).toEqual(merchantTotals(oldBatches));
    const history = settlementModel(bare(c), PARAMS).batches;
    expect(history).toHaveLength(KEEP_LAST_BATCHES);
    expect(history).toEqual(settlementModel(bare(oldBatches), PARAMS).batches);
  });

  it('keeps whole a batch that withheld a failed merchant’s payout, and folds one whose line was owed nothing', () => {
    const target = oldBatches[1];
    const line = target.merchants[0];
    const withLine = (l: SettledMerchant): SettlementBatch => ({ ...target, merchants: [l, ...target.merchants.slice(1)] });
    const owed = (payout: number) => {
      const b = withLine({ ...line, payoutPostingId: null, payout, recovered: 100 });
      return compactState(bare(oldBatches.map((x) => (x === target ? b : x))), PARAMS).settlement.batches.includes(b);
    };
    expect(owed(101)).toBe(true);
    expect(owed(100)).toBe(false);
    expect(owed(99)).toBe(false);
  });

  it('keeps of an old batch only the lines of the merchants whose payments stay, and carries the rest', () => {
    const target = oldBatches.find((b) => b.merchants.length > 1) as SettlementBatch;
    const stay = RUN.payments.items.find((p) => target.paymentIds.includes(p.id)) as Payment;
    const state: GameState = { ...bare(oldBatches), work: { ...RUN.work, escalations: [{ id: 'esc-1', decisionId: 'dec-1', staffId: 'staff-1', station: 'authorisation', itemId: stay.id, day: H, minute: 600, deadlineDay: H, deadlineMinute: 1020 }] } };
    const c = compactState(state, PARAMS).settlement.batches;
    const kept = c.find((b) => b.id === target.id) as SettlementBatch;
    expect(kept.paymentIds).toEqual([stay.id]);
    expect(kept.merchants).toEqual(target.merchants.filter((l) => l.merchantId === stay.merchantId));
    expect(merchantTotals(c)).toEqual(merchantTotals(oldBatches));
  });
});

describe('a compacted save tells the same story of every payment it keeps (R58)', () => {
  const APPROVING = playUntil(2, PARAMS, 60, { hire: false, approveAll: true });
  // A payment's ledger trail, without the steps of reserve holds, which fold once released or used up.
  const story = (trails: ReadonlyMap<string, readonly TrailStep[]>, id: string) =>
    (trails.get(id) ?? []).filter((st) => st.stage !== 'reserveHeld' && st.stage !== 'reserveReleased').map((st) => ({ stage: st.stage, day: st.day, minute: st.minute, postingId: st.postingId }));
  for (const [name, state] of [
    ['unstaffed', RUN],
    ['staffed', STAFFED],
    ['approving every payment', APPROVING],
  ] as const) {
    it(`${name}: same trail for each kept payment, nothing paid shown as withheld, and the same settlement history`, () => {
      const c = compactState(state, PARAMS);
      const H = foldThroughDay(state, PARAMS);
      const before = paymentTrails(state, PARAMS.clock);
      const after = paymentTrails(c, PARAMS.clock);
      const oldKept = c.payments.items.filter((p) => p.decision !== null && p.decision.day <= H);
      expect(oldKept.length).toBeGreaterThan(0);
      for (const p of c.payments.items) {
        expect(story(after, p.id), p.id).toEqual(story(before, p.id));
        const withheld = (s: GameState, t: ReadonlyMap<string, readonly TrailStep[]>) => JSON.stringify(paymentView(s, p.id, PARAMS, t)).includes('has failed');
        expect(withheld(c, after), p.id).toBe(withheld(state, before));
      }
      expect(settlementModel(c, PARAMS)).toEqual(settlementModel(state, PARAMS));
      // The carried batch: no payment of its own, and no line with a settlement posting (a batch kept for a refund has one).
      const carried = c.settlement.batches.filter((b) => b.paymentIds.length === 0 && b.day <= H && b.merchants.length > 0 && b.merchants.every((l) => l.postingId === null));
      expect(carried).toHaveLength(1);
      expect(JSON.stringify(settlementModel({ ...c, settlement: { ...c.settlement, batches: carried } }, PARAMS))).not.toContain('withheld');
    });
  }
});

describe('compacting a game with staff', () => {
  const H = foldThroughDay(STAFFED, PARAMS);
  const c = compactState(STAFFED, PARAMS);

  it('is a game where a payments analyst decided payments on both sides of the horizon', () => {
    expect(STAFFED.staff.members.length + STAFFED.staff.former.length).toBeGreaterThan(0);
    const on = (day: number) => STAFFED.work.decisions.filter((d) => d.station === 'authorisation' && d.day === day);
    expect(on(H).length).toBeGreaterThan(0);
    expect(on(H + 1).length).toBeGreaterThan(0);
    expect(STAFFED.incidents.items.length).toBeGreaterThan(0);
  });

  it('folds a decision once its item has, and keeps every decision after the horizon and every one still named', () => {
    const kept = new Set(c.work.decisions.map((d) => d.id));
    const payments = new Set(c.payments.items.map((p) => p.id));
    const named = new Set([...STAFFED.work.escalations.map((e) => e.decisionId), ...STAFFED.incidents.items.flatMap((i) => (i.costs[0]?.decisionId == null ? [] : [i.costs[0].decisionId]))]);
    if (STAFFED.story.firstMistake?.decisionId != null) named.add(STAFFED.story.firstMistake.decisionId);
    expect(named.size).toBeGreaterThan(0);
    for (const d of STAFFED.work.decisions) {
      const stays = d.day > H || named.has(d.id) || (d.station === 'authorisation' && payments.has(d.itemId));
      if (d.station !== 'disputes') expect(kept.has(d.id), d.id).toBe(stays);
    }
    expect(c.work.decisions.filter((d) => d.day > H)).toEqual(STAFFED.work.decisions.filter((d) => d.day > H));
    expect(c.work.decisions.length).toBeLessThan(STAFFED.work.decisions.length);
    expect(c.incidents).toBe(STAFFED.incidents);
    expect(c.work.rules).toBe(STAFFED.work.rules);
    expect(c.work.escalations).toBe(STAFFED.work.escalations);
  });

  it('keeps an old decision an escalation names, though its payment folds', () => {
    const decision = STAFFED.work.decisions.find((d) => d.station === 'authorisation' && d.day <= H && !c.work.decisions.some((x) => x.id === d.id));
    expect(decision).toBeDefined();
    if (decision === undefined) return;
    const escalation: Escalation = { id: 'esc-x', decisionId: decision.id, staffId: decision.staffId, station: 'disputes', itemId: 'cb-none', day: decision.day, minute: decision.minute, deadlineDay: decision.day, deadlineMinute: 1020 };
    const named: GameState = { ...STAFFED, work: { ...STAFFED.work, escalations: [escalation] } };
    const kept = compactState(named, PARAMS);
    expect(kept.work.decisions.some((d) => d.id === decision.id)).toBe(true);
    expect(kept.payments.items.some((p) => p.id === decision.itemId)).toBe(false);
  });

  it('keeps a disputes decision while its chargeback is unresolved', () => {
    const cb = STAFFED.disputes.items[0];
    const decision = { ...STAFFED.work.decisions[0], id: 'dec-x', station: 'disputes' as const, itemId: cb.id, day: 2 };
    const open: GameState = { ...STAFFED, work: { ...STAFFED.work, decisions: [decision, ...STAFFED.work.decisions] }, disputes: { ...STAFFED.disputes, items: STAFFED.disputes.items.map((x) => (x === cb ? { ...x, outcome: null } : x)) } };
    expect(compactState(open, PARAMS).work.decisions.some((d) => d.id === 'dec-x')).toBe(true);
    const resolved: GameState = { ...open, disputes: STAFFED.disputes };
    expect(cb.outcome).not.toBeNull();
    expect(compactState(resolved, PARAMS).work.decisions.some((d) => d.id === 'dec-x')).toBe(false);
  });

  it('keeps every balance', () => {
    expect(balances(c.ledger)).toEqual(balances(STAFFED.ledger));
  });
});

describe('the game and its screens read a compacted save', () => {
  for (const [name, state] of [
    ['unstaffed', RUN],
    ['staffed', STAFFED],
  ] as const) {
    it(`builds every view of the ${name} game without error, with the same figures where they still count`, () => {
      const c = compactState(state, PARAMS);
      expect(() => moneyCauses(c, PARAMS.clock)).not.toThrow();
      expect(feedEntries(c, PARAMS).length).toBeGreaterThan(0);
      const trails = paymentTrails(c, PARAMS.clock);
      for (const p of c.payments.items) expect(() => paymentView(c, p.id, PARAMS, trails)).not.toThrow();
      for (const a of ledgerAccounts(c)) {
        expect(accountEntries(c.ledger, a.account).at(-1)?.balanceAfter ?? 0).toBe(a.balance);
        expect(() => accountView(c, a.account, PARAMS)).not.toThrow();
      }
      expect(merchantCards(c, PARAMS).map((m) => m.fields)).toEqual(merchantCards(state, PARAMS).map((m) => m.fields));
      expect(hudModel(c, PARAMS)).toEqual(hudModel(state, PARAMS));
      expect(() => settlementModel(c, PARAMS)).not.toThrow();
      expect(disputesModel(c, PARAMS)).toEqual(disputesModel(state, PARAMS));
      expect(() => refundsModel(c)).not.toThrow();
      expect(() => boardModel(c, PARAMS)).not.toThrow();
      expect(() => incidentsModel(c, PARAMS)).not.toThrow();
      expect(lossesByReason(c, c.ledger.postings)).toEqual(lossesByReason(state, state.ledger.postings));
    });
  }

  it('gives the same first-review report from a compacted game: settled payments and volume come from the batches’ lines', () => {
    const review = STAFFED.bank.reviews.at(-1);
    const incident = STAFFED.incidents.items[0];
    expect(review).toBeDefined();
    if (review === undefined) return;
    const c = compactState(STAFFED, PARAMS);
    const full = firstReviewReport(STAFFED, review, incident.id);
    expect(firstReviewReport(c, review, incident.id)).toEqual(full);
    // The lines agree with the payments they settled.
    const amount = new Map(STAFFED.payments.items.map((p) => [p.id, p.signals.amount]));
    for (const b of STAFFED.settlement.batches) {
      expect(b.merchants.reduce((n, l) => n + l.captures, 0)).toBe(b.paymentIds.length);
      expect(b.merchants.reduce((n, l) => n + l.gross, 0)).toBe(b.paymentIds.reduce((n, id) => n + (amount.get(id) as number), 0));
    }
    expect(full.settledPayments).toBe(STAFFED.settlement.batches.filter((b) => b.day <= review.day).reduce((n, b) => n + b.paymentIds.length, 0));
  });
});

describe('saving compacts, and a game continued from a compacted save plays on the same', () => {
  it('writes the compacted game and reads it back whole', () => {
    const raw = serialiseSave(RUN, { build: 'b', generation: 1 });
    const read = readSave(raw);
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.state).toEqual(compactState(RUN, PARAMS));
    expect(read.header.day).toBe(RUN.clock.day);
    expect(serialiseSave(read.state, { build: 'b', generation: 1 })).toBe(raw);
  });

  for (const [seed, style] of [
    [4, { hire: false }],
    [9, { hire: true, rules: true }],
    [2, { hire: true }],
  ] as const) {
    it(`reaches what the uninterrupted game reaches, compacted (seed ${seed}, ${style.hire ? 'staffed' : 'unstaffed'})`, () => {
      const whole = longRunner(seed, PARAMS, style).until(70);
      const resumed = longRunner(seed, PARAMS, style);
      for (const stop of [16, 23, 31, 47, 60]) {
        resumed.until(stop);
        const read = readSave(serialiseSave(resumed.state, { build: 'b', generation: 1 }));
        if (!read.ok) throw new Error(`save on day ${stop} did not read: ${read.reason}`);
        resumed.state = read.state;
      }
      const end = resumed.until(70);
      expect(end.clock).toEqual(whole.clock);
      expect(balances(end.ledger)).toEqual(balances(whole.ledger));
      expect(compactState(end, PARAMS)).toStrictEqual(compactState(whole, PARAMS));
    });
  }
});

describe('R73: a save stays under 512 KB for 180 business days of play', () => {
  const LIMIT = 512 * 1024;
  // Under today's balance, payroll ends every staffed bot run by about day 45, so a staffed run here
  // starts with £500,000 to reach day 181; the cash changes the save's size by a few digits.
  const RICH: Params = { ...PARAMS, money: { ...PARAMS.money, startingCashPence: 50_000_000 } };
  const size = (state: GameState, params: Params) => new TextEncoder().encode(serialiseSave(state, { build: 'b', generation: 1 }, params)).length;
  for (const [name, params, style, bound] of [
    // The most chargebacks an unstaffed run draws: every payment approved, fraud and all.
    ['approving every payment', PARAMS, { hire: false, approveAll: true }, 0.85],
    ['staffed on rules', RICH, { hire: true, rules: true }, 0.5],
    ['staffed using judgement', RICH, { hire: true }, 0.5],
  ] as const) {
    for (const seed of [1, 2, 4, 6, 9, 10]) {
      it(`${name}, seed ${seed}`, () => {
        const state = longRunner(seed, params, style).until(181);
        expect(state.bank.runEnd).toBeNull();
        expect(state.clock.day).toBe(181);
        if (style.hire) expect(state.staff.members.length).toBeGreaterThan(0);
        else expect(state.disputes.items.length).toBeGreaterThan(60);
        expect(size(state, params)).toBeLessThan(bound * LIMIT);
      });
    }
  }
  // A save keeps who ran each folded batch a kept record names when a settlement analyst ran it (R57):
  // the most of them when every batch of the run with the most chargebacks is the analyst's.
  for (const seed of [1, 4]) {
    it(`approving every payment, seed ${seed}, with every batch run by a settlement analyst`, () => {
      const state = longRunner(seed, PARAMS, { hire: false, approveAll: true }).until(181);
      const analyst: GameState = { ...state, settlement: { ...state.settlement, batches: state.settlement.batches.map((b) => ({ ...b, by: 'staff-1' })) } };
      const kept = compactState(analyst, PARAMS).settlement.batches;
      expect(kept.filter((b) => b.merchants.length === 0 && b.by === 'staff-1').length).toBeGreaterThan(0);
      expect(size(analyst, PARAMS)).toBeLessThan(0.85 * LIMIT);
    });
  }
  for (const seed of [1, 2, 4, 6, 9, 10]) {
    it(`seed ${seed}`, () => {
      const state = playUntil(seed, PARAMS, 181);
      expect(state.bank.runEnd).toBeNull();
      expect(state.clock.day).toBe(181);
      const raw = serialiseSave(state, { build: 'b', generation: 1 });
      const bytes = new TextEncoder().encode(raw).length;
      expect(bytes).toBeLessThan(LIMIT);
      // Without compaction the same game is several times the limit.
      expect(JSON.stringify(state).length).toBeGreaterThan(2 * LIMIT);
      const read = readSave(raw);
      expect(read.ok).toBe(true);
      if (read.ok) expect(balances(read.state.ledger)).toEqual(balances(state.ledger));
    });
  }
});
