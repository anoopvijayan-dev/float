// Save compaction (R73, P15): detail past the fold horizon folds into totals while every ledger
// balance, every open chargeback window and everything the core still reads stays as it was. The
// runs are seeded long plays (compact.play.ts) under the game's own parameters.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { compactState, foldThroughDay } from '../../src/save/compact.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { collateralRequirement, currentRatio } from '../../src/sim/bank.ts';
import { accountEntries, ledgerAccounts, moneyCauses, paymentTrails } from '../../src/sim/explain.ts';
import { balances, trialBalance, type Posting } from '../../src/sim/ledger.ts';
import type { Payment } from '../../src/sim/payments.ts';
import { holdRemaining, reserveHeld } from '../../src/sim/reserves.ts';
import { settlementPreview, unsettledCaptures, type SettlementBatch } from '../../src/sim/settlement.ts';
import type { Escalation } from '../../src/sim/staff/work.ts';
import type { GameState } from '../../src/sim/state.ts';
import { firstReviewReport, lossesByReason } from '../../src/sim/story.ts';
import { feedEntries } from '../../src/ui/feed.ts';
import { incidentsModel } from '../../src/ui/incident.ts';
import { boardModel } from '../../src/ui/panels/board.ts';
import { disputesModel, refundsModel } from '../../src/ui/panels/disputes.ts';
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

  it('folds the rest of a day into one posting per merchant, and one for postings on no merchant', () => {
    const name = new Map(RUN.merchants.map((m) => [m.id, m.name]));
    const totals = c.ledger.postings.filter((p) => p.memo.includes(' totals'));
    expect(totals.length).toBeGreaterThan(H);
    const groups = new Set<string>();
    for (const p of totals) {
      expect(p.day).toBeLessThanOrEqual(H);
      const merchants = [...new Set(p.lines.flatMap((l) => (l.account.startsWith('merchant:') ? [l.account.split(':')[1]] : [])))].sort();
      const who = merchants.length === 0 ? '' : ` for ${merchants.map((m) => name.get(m)).join(', ')}`;
      expect(p.memo).toBe(`Day ${p.day} totals${who}, folded`);
      const key = `${p.day}|${merchants.join(',')}`;
      expect(groups.has(key), key).toBe(false);
      groups.add(key);
    }
    // Day H's captures for the first merchant now sit in its daily totals: no capture posting is left on a folded day for a folded payment.
    const folded = (p: Posting) => p.day <= H && p.memo.startsWith('Capture ');
    const keptCaptures = new Set(c.payments.items.map((p) => p.capturePostingId));
    expect(c.ledger.postings.filter(folded).every((p) => keptCaptures.has(p.id))).toBe(true);
  });

  it('folds each payment decided on or before the horizon, and keeps those decided after it, unchanged', () => {
    const ids = new Set(c.payments.items.map((p) => p.id));
    const decidedOn = (day: number) => RUN.payments.items.filter((p) => p.decision?.day === day);
    expect(decidedOn(H).length).toBeGreaterThan(0);
    expect(decidedOn(H + 1).length).toBeGreaterThan(0);
    const named = new Set(RUN.disputes.items.map((x) => x.paymentId));
    for (const p of decidedOn(H)) expect(ids.has(p.id), p.id).toBe(named.has(p.id));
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
    expect(c.disputes).toBe(RUN.disputes);
    expect(c.refunds.scheduled).toBe(RUN.refunds.scheduled);
    expect(c.payments.scheduled).toBe(RUN.payments.scheduled);
    // Every chargeback still finds the payment it is on.
    for (const x of c.disputes.items) expect(c.payments.items.some((p) => p.id === x.paymentId), x.id).toBe(true);
  });

  it('carries the paid batches of folded days forward into one, keeping each merchant’s totals', () => {
    expect(merchantTotals(c.settlement.batches)).toEqual(merchantTotals(RUN.settlement.batches));
    const carried = c.settlement.batches.filter((b) => b.paymentIds.length === 0);
    expect(carried).toHaveLength(1);
    const last = RUN.settlement.batches.filter((b) => b.day <= H).at(-1) as SettlementBatch;
    expect(carried[0]).toMatchObject({ id: last.id, day: last.day, minute: last.minute, by: 'player', payoutDay: last.payoutDay, paidDay: last.paidDay });
    expect(carried[0].merchants.every((l) => l.postingId === null && l.holdId === null && l.payoutPostingId === null)).toBe(true);
    expect(carried[0].merchants.map((l) => l.merchantId)).toEqual([...carried[0].merchants.map((l) => l.merchantId)].sort());
    // Batches after the horizon are the same objects; one before it stays only for a payment that stays, naming no posting.
    expect(c.settlement.batches.filter((b) => b.day > H)).toEqual(RUN.settlement.batches.filter((b) => b.day > H));
    const keptPayments = new Set(c.payments.items.map((p) => p.id));
    for (const b of c.settlement.batches.filter((x) => x.day <= H && x !== carried[0])) {
      expect(b.paymentIds.some((id) => keptPayments.has(id)), b.id).toBe(true);
      expect(b.merchants.every((l) => l.postingId === null && l.payoutPostingId === null)).toBe(true);
    }
    expect(c.settlement.nextBatchSeq).toBe(RUN.settlement.nextBatchSeq);
  });

  it('never settles a payment twice, and settles the same next batch', () => {
    expect(unsettledCaptures(c).map((p) => p.id)).toEqual(unsettledCaptures(RUN).map((p) => p.id));
    expect(settlementPreview(c, PARAMS)).toEqual(settlementPreview(RUN, PARAMS));
  });

  it('folds reserve holds released on or before the horizon, and keeps every other hold and what is left of it', () => {
    const kept = new Set(c.reserves.holds.map((h) => h.id));
    for (const h of RUN.reserves.holds) {
      if (h.releasedDay === null || h.releasedDay > H) {
        expect(kept.has(h.id), h.id).toBe(true);
        expect(holdRemaining(c.reserves, h)).toBe(holdRemaining(RUN.reserves, h));
      }
    }
    expect(RUN.reserves.holds.some((h) => h.releasedDay !== null && h.releasedDay <= H && !kept.has(h.id))).toBe(true);
    for (const m of RUN.merchants) expect(reserveHeld(c.ledger, m.id)).toBe(reserveHeld(RUN.ledger, m.id));
    for (const u of c.reserves.uses) expect(kept.has(u.holdId)).toBe(true);
  });

  it('keeps the latest collateral assessment, every top-up and every one after the horizon', () => {
    const a = RUN.bank.assessments;
    const expected = a.filter((x, i) => x.day > H || x.topUp > 0 || i === a.length - 1);
    expect(c.bank.assessments).toEqual(expected);
    expect(expected.length).toBeLessThan(a.length);
    expect(c.bank.reviews).toBe(RUN.bank.reviews);
    expect(collateralRequirement(c, PARAMS)).toEqual(collateralRequirement(RUN, PARAMS));
    expect(currentRatio(c, PARAMS)).toEqual(currentRatio(RUN, PARAMS));
  });

  it('touches nothing else', () => {
    for (const key of ['seed', 'rng', 'clock', 'merchants', 'merchantRng', 'disputes', 'tutorial', 'staff', 'incidents', 'story', 'appliedCommandIds', 'companyName'] as const) {
      expect(c[key], key).toBe(RUN[key]);
    }
  });
});

describe('compaction’s boundaries, on crafted records', () => {
  const H = foldThroughDay(RUN, PARAMS);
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

  it('folds a refund that has settled on or before the horizon, and keeps one after it or still to settle', () => {
    const p = RUN.payments.items.find((x) => x.status === 'captured') as Payment;
    const refund = (id: string, day: number, batchId: string | null) => ({ id, paymentId: p.id, merchantId: p.merchantId, amount: 1, day, minute: 600, postingId: 'p1', batchId });
    const state: GameState = { ...RUN, refunds: { ...RUN.refunds, items: [refund('r-at', H, 'batch-1'), refund('r-after', H + 1, 'batch-1'), refund('r-open', H, null)] } };
    expect(compactState(state, PARAMS).refunds.items.map((r) => r.id)).toEqual(['r-after', 'r-open']);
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

  it('keeps a hold released before the horizon while a kept batch names it', () => {
    const victim = RUN.payments.items.find((p) => p.status === 'captured' && p.decision !== null && p.decision.day === 2) as Payment;
    const batch = RUN.settlement.batches.find((b) => b.paymentIds.includes(victim.id)) as SettlementBatch;
    const holdId = batch.merchants.find((l) => l.holdId !== null)?.holdId as string;
    const named: GameState = { ...RUN, disputes: { ...RUN.disputes, scheduled: [...RUN.disputes.scheduled, { paymentId: victim.id, reason: 'fraud', approvedDay: 2, arrivalDay: 99 }] } };
    const released = (s: GameState): GameState => ({ ...s, reserves: { ...s.reserves, holds: s.reserves.holds.map((h) => (h.id === holdId ? { ...h, releasedDay: 3, releasePostingId: h.postingId } : h)) } });
    expect(compactState(released(named), PARAMS).reserves.holds.some((h) => h.id === holdId)).toBe(true);
    expect(compactState(released(RUN), PARAMS).reserves.holds.some((h) => h.id === holdId)).toBe(false);
  });

  it('keeps a batch past the horizon until it is paid', () => {
    const last = RUN.settlement.batches.filter((b) => b.day <= H).at(-1) as SettlementBatch;
    const unpaid: GameState = { ...RUN, settlement: { ...RUN.settlement, batches: RUN.settlement.batches.map((b) => (b === last ? { ...b, paidDay: null } : b)) } };
    const c = compactState(unpaid, PARAMS);
    expect(c.settlement.batches.find((b) => b.id === last.id)).toEqual({ ...last, paidDay: null });
    expect(c.settlement.batches.filter((b) => b.paymentIds.length === 0)).toHaveLength(1);
  });

  it('keeps the latest assessment when it is before the horizon too', () => {
    const old = RUN.bank.assessments.filter((a) => a.day <= H && a.topUp === 0);
    const c = compactState({ ...RUN, bank: { ...RUN.bank, assessments: old } }, PARAMS);
    expect(c.bank.assessments).toEqual([old.at(-1)]);
  });

  it('carries batches forward as run by you, with one line per merchant in merchant order, whoever ran them and in whatever order their lines were', () => {
    const folding = RUN.settlement.batches.filter((b) => b.day <= H);
    const shuffled: GameState = {
      ...RUN,
      settlement: { ...RUN.settlement, batches: RUN.settlement.batches.map((b) => (folding.includes(b) ? { ...b, by: 'staff-1', merchants: [...b.merchants].reverse() } : b)) },
    };
    const carried = compactState(shuffled, PARAMS).settlement.batches.filter((b) => b.paymentIds.length === 0);
    expect(carried).toHaveLength(1);
    expect(carried[0].by).toBe('player');
    const merchants = carried[0].merchants.map((l) => l.merchantId);
    expect(merchants.length).toBeGreaterThan(1);
    expect(merchants).toEqual([...new Set(RUN.merchants.map((m) => m.id))].filter((id) => merchants.includes(id)).sort());
  });

  it('folds paydays on or before the horizon and keeps those after it', () => {
    const payday = (day: number) => ({ day, minute: 1020, fromDay: day, toDay: day, lines: [], total: 0, postingId: null });
    const state: GameState = { ...RUN, payroll: { paydays: [payday(H - 1), payday(H), payday(H + 1)] } };
    expect(compactState(state, PARAMS).payroll.paydays.map((p) => p.day)).toEqual([H + 1]);
  });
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
