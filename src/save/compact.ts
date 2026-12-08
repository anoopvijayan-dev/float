// Save compaction (R73, P15; design: Data changes). A save keeps the detail of the last few business
// days and folds older detail into totals, so a save stays small however long the game runs. Every
// ledger balance is unchanged, and nothing whose chargeback window is still open is touched.
//
// A business day's detail can fold once it is past the fold horizon (`foldThroughDay`): its payments'
// chargeback windows have all closed, and it is outside the monitoring period and the collateral
// volume days the sponsor bank still counts. On such a day:
// - a decided payment folds away, unless it is captured and not yet settled, or something kept still
//   needs it (a scheduled chargeback, a chargeback something can still happen to, an escalation, an
//   incident, a refund still to settle). Its amount and count live on in its batch's merchant line.
//   A chargeback stays whatever its age: its record and postings are what losses by reason, the
//   disputes history and the feed are counted from;
// - a staff decision folds away once its item has, unless an escalation, the first-mistake story or
//   the trace of an incident (its first cost) names it. An incident keeps its staff member, rule or
//   slip, costs and postings;
// - a refund that has settled folds away;
// - paid settlement batches fold into one carried-forward batch whose lines are each merchant's
//   totals, so the run's settled payments and volume stay on record. A batch holding a payment that is
//   kept stays with only that merchant's lines, postings and all, so the payment is never settled
//   twice and its ledger trail (R58) reads as it did. The last batches the settlement panel lists, and
//   a batch that withheld a failed merchant's payout, stay whole. Who ran each stays where the feed
//   still names it (R57): the carried batch is run by whoever ran the last it carries, and a folded
//   batch a staff member ran that a kept record names stays as that batch with no lines;
// - a reserve hold released, or used up by chargeback recoveries, folds away with its uses;
// - a payday folds away;
// - a collateral assessment folds away unless it is the latest or it took a top-up;
// - every posting that nothing kept names folds into one posting per merchant per day (and one for
//   the day's postings that touch no merchant): the day's net on each account.
//
// So what a save keeps grows with the days played only by those daily totals and the chargebacks, which
// stay small however the game is played: about 2 to 2.5 KB a day with two merchants (R73).
//
// Compaction is pure, deterministic and idempotent, and compacting a game saved several times gives
// what compacting it once gives. The game in memory keeps its detail; only the save is compacted, and
// the core never reads what folds away, so a game continued from a compacted save plays on the same.

import type { Params } from '../params/params.ts';
import { foldPostings, type FoldGroup, type Posting } from '../sim/ledger.ts';
import type { Chargeback } from '../sim/disputes.ts';
import type { Payment } from '../sim/payments.ts';
import type { Refund } from '../sim/refunds.ts';
import type { ReserveHold } from '../sim/reserves.ts';
import type { SettledMerchant, SettlementBatch } from '../sim/settlement.ts';
import type { StaffDecision } from '../sim/staff/work.ts';
import type { GameState } from '../sim/state.ts';
import { MAX_AMOUNT_PENCE } from './schema/state.ts';

/** The last business day whose detail can fold: 0 while there is none. */
export function foldThroughDay(state: GameState, params: Params): number {
  const kept = Math.max(params.disputes.windowDays, params.bank.collateralVolumeDays, params.bank.monitoringPeriodDays);
  return Math.max(0, state.clock.day - 1 - kept);
}

/** `state` with the detail past the fold horizon folded into totals. */
export function compactState(state: GameState, params: Params): GameState {
  const through = foldThroughDay(state, params);
  if (through < 1) return state;
  const old = (day: number) => day <= through;

  const refunds = state.refunds.items.filter((r) => r.batchId === null || !old(r.day));
  const payments = foldPayments(state, refunds, old);
  const keptPayments = new Set(payments.map((p) => p.id));
  const holds = foldHolds(state, old);
  const keptHolds = new Set(holds.map((h) => h.id));
  const uses = state.reserves.uses.filter((u) => keptHolds.has(u.holdId));
  const paydays = state.payroll.paydays.filter((p) => !old(p.day));
  const assessments = state.bank.assessments.filter((a, i, all) => !old(a.day) || a.topUp > 0 || i === all.length - 1);
  const decisions = foldDecisions(state, keptPayments, old);

  const rest: GameState = {
    ...state,
    payments: payments.length === state.payments.items.length ? state.payments : { ...state.payments, items: payments },
    refunds: refunds.length === state.refunds.items.length ? state.refunds : { ...state.refunds, items: refunds },
    reserves: holds.length === state.reserves.holds.length ? state.reserves : { ...state.reserves, holds, uses },
    payroll: paydays.length === state.payroll.paydays.length ? state.payroll : { ...state.payroll, paydays },
    bank: assessments.length === state.bank.assessments.length ? state.bank : { ...state.bank, assessments },
    work: decisions === state.work.decisions ? state.work : { ...state.work, decisions },
  };
  // What every kept record outside the batches names: a batch named here keeps who ran it (R57).
  const named = new Set<string>();
  collectText({ ...rest, settlement: null, ledger: null }, named);
  const seqOf = new Map(state.ledger.postings.map((p) => [p.id, p.seq]));
  const batches = foldBatches(state.settlement.batches, old, payments, seqOf, named);
  const next: GameState = { ...rest, settlement: batches === state.settlement.batches ? state.settlement : { ...state.settlement, batches } };
  const ledger = foldPostings(state.ledger, dailyGroups(next, old), MAX_AMOUNT_PENCE);
  return ledger === state.ledger ? next : { ...next, ledger };
}

// The reserve holds that stay: every one but those released on a folded day, and those used up on
// folded days by chargeback recoveries, which are never released (P5) and so nothing reads again.
function foldHolds(state: GameState, old: (day: number) => boolean): readonly ReserveHold[] {
  const used = new Map<string, { amount: number; recent: boolean }>();
  for (const u of state.reserves.uses) {
    const sum = used.get(u.holdId) ?? { amount: 0, recent: false };
    used.set(u.holdId, { amount: sum.amount + u.amount, recent: sum.recent || !old(u.day) });
  }
  const spent = (h: ReserveHold) => {
    const u = used.get(h.id);
    return old(h.takenDay) && u !== undefined && !u.recent && u.amount === h.amount;
  };
  const kept = state.reserves.holds.filter((h) => (h.releasedDay === null ? !spent(h) : !old(h.releasedDay)));
  return kept.length === state.reserves.holds.length ? state.reserves.holds : kept;
}

// The payments that stay: every one not decided on a folded day, and every one still needed. A
// chargeback needs its payment until it is settled for good on a folded day: resolved, its recovery
// netted, and nothing left to happen to it. The chargeback itself stays (its record and postings are
// what the losses by reason and the feed are counted from), naming a payment that has folded, as a
// refund that has folded does.
function foldPayments(state: GameState, refunds: readonly Refund[], old: (day: number) => boolean): readonly Payment[] {
  const named = new Set<string>();
  for (const c of state.disputes.scheduled) named.add(c.paymentId);
  for (const c of state.disputes.items) if (!chargebackDone(c, old)) named.add(c.paymentId);
  for (const r of state.refunds.scheduled) named.add(r.paymentId);
  for (const r of refunds) named.add(r.paymentId);
  for (const e of state.work.escalations) named.add(e.itemId);
  collectText([state.incidents, state.story], named);
  const settled = new Set(state.settlement.batches.flatMap((b) => b.paymentIds));
  const folds = (p: Payment) =>
    p.decision !== null && old(p.decision.day) && !named.has(p.id) && (p.status === 'declined' || (p.status === 'captured' && settled.has(p.id)));
  const kept = state.payments.items.filter((p) => !folds(p));
  return kept.length === state.payments.items.length ? state.payments.items : kept;
}

/** Whether nothing more can happen to chargeback `c`, all of it on folded days. */
export function chargebackDone(c: Chargeback, old: (day: number) => boolean): boolean {
  if (c.outcome === null || !old(c.arrivedDay) || !old(c.outcome.day)) return false;
  const r = c.recovery;
  return r === null || (old(r.day) && (r.fromNextBatch === 0 || r.batchId !== null));
}

// The staff decisions that stay: those made on a day not folded, those whose item is still kept or
// still open, and those something kept names.
function foldDecisions(state: GameState, keptPayments: ReadonlySet<string>, old: (day: number) => boolean): readonly StaffDecision[] {
  const named = new Set<string>();
  for (const e of state.work.escalations) named.add(e.decisionId);
  const story = state.story.firstMistake?.decisionId;
  if (story != null) named.add(story);
  for (const i of state.incidents.items) {
    const first = i.costs[0]?.decisionId;
    if (first != null) named.add(first);
  }
  const unresolved = new Set(state.disputes.items.filter((c) => c.outcome === null).map((c) => c.id));
  const itemKept = (d: StaffDecision) => (d.station === 'authorisation' ? keptPayments.has(d.itemId) : d.station === 'disputes' ? unresolved.has(d.itemId) : false);
  const kept = state.work.decisions.filter((d) => !old(d.day) || named.has(d.id) || itemKept(d));
  return kept.length === state.work.decisions.length ? state.work.decisions : kept;
}

/** The settlement batches a save always keeps as they are: the ones the settlement panel lists (HISTORY_SHOWN). */
export const KEEP_LAST_BATCHES = 5;

// The batches that stay. Every paid batch of a folded day is carried forward into one, in the place of
// the last of them: its lines are each merchant's totals, it names no payment or hold, and each line
// names the latest payout posting folded into it (by ledger seq, not by the batches' order: a batch kept
// for one merchant by an earlier save sits before the carried batch), so what was paid still reads as
// paid, and a game saved several times carries the same line as one saved once. A batch holding
// a payment that is kept stays (so the payment is never settled twice), with only the lines of the
// merchants whose payments are kept, which keep their postings so the payment's trail stays true; its
// other lines join the carried totals. A batch stays whole while it withheld a failed merchant's payout,
// so what was withheld stays apart from what was paid, and so do the last KEEP_LAST_BATCHES batches.
//
// Who ran each batch stays on record wherever the feed can still name it (R57): the carried batch is
// run by whoever ran the last of those it carries, and a folded batch a staff member ran that a kept
// record names (a reserve hold, a collateral assessment, a chargeback's recovery) stays as a batch
// with no lines, its totals carried. One the player ran needs nothing kept: a batch the records lost
// is the player's.
function foldBatches(
  batches: readonly SettlementBatch[],
  old: (day: number) => boolean,
  kept: readonly Payment[],
  seqOf: ReadonlyMap<string, number>,
  named: ReadonlySet<string>,
): readonly SettlementBatch[] {
  const merchantOf = new Map(kept.map((p) => [p.id, p.merchantId]));
  const withheld = (b: SettlementBatch) => b.merchants.some((l) => l.payoutPostingId === null && l.payout - l.recovered > 0);
  const recent = new Set(batches.slice(-KEEP_LAST_BATCHES));
  const foldable = (b: SettlementBatch) => old(b.day) && b.paidDay !== null && !withheld(b) && !recent.has(b);
  const keptIds = (b: SettlementBatch) => b.paymentIds.filter((id) => merchantOf.has(id));
  const folding = batches.filter((b) => foldable(b) && keptIds(b).length === 0);
  if (folding.length === 0) return batches;
  const last = folding[folding.length - 1];
  const lines = new Map<string, SettledMerchant>();
  const trimmed = new Map<SettlementBatch, SettlementBatch>();
  for (const batch of batches) {
    if (!foldable(batch)) continue;
    const paymentIds = keptIds(batch);
    const stays = new Set(paymentIds.map((id) => merchantOf.get(id)));
    for (const line of batch.merchants) {
      if (stays.has(line.merchantId)) continue;
      const sum = lines.get(line.merchantId);
      lines.set(line.merchantId, sum === undefined ? carriedLine(line) : addLines(sum, line, seqOf));
    }
    if (paymentIds.length > 0 && (paymentIds.length < batch.paymentIds.length || stays.size < batch.merchants.length)) {
      trimmed.set(batch, { ...batch, paymentIds, merchants: batch.merchants.filter((l) => stays.has(l.merchantId)) });
    }
  }
  const carried: SettlementBatch = {
    id: last.id,
    day: last.day,
    minute: last.minute,
    by: last.by,
    paymentIds: [],
    merchants: [...lines.keys()].sort().map((id) => lines.get(id) as SettledMerchant),
    payoutDay: last.payoutDay,
    paidDay: last.paidDay,
  };
  const ranBy = (b: SettlementBatch): SettlementBatch[] => (b.by !== 'player' && named.has(b.id) ? [{ ...b, paymentIds: [], merchants: [] }] : []);
  const next = batches.flatMap((b) => (b === last ? [carried] : folding.includes(b) ? ranBy(b) : [trimmed.get(b) ?? b]));
  return next.length === batches.length && next.every((b, i) => b === batches[i] || sameBatch(b, batches[i])) ? batches : next;
}

const sameBatch = (a: SettlementBatch, b: SettlementBatch) => JSON.stringify(a) === JSON.stringify(b);

const carriedLine = (line: SettledMerchant): SettledMerchant => ({ ...line, postingId: null, holdId: null });

function addLines(a: SettledMerchant, b: SettledMerchant, seqOf: ReadonlyMap<string, number>): SettledMerchant {
  const seq = (id: string | null) => (id === null ? -1 : (seqOf.get(id) ?? -1));
  return {
    merchantId: a.merchantId,
    captures: a.captures + b.captures,
    gross: a.gross + b.gross,
    msc: a.msc + b.msc,
    interchange: a.interchange + b.interchange,
    margin: a.margin + b.margin,
    refunds: a.refunds + b.refunds,
    recoveries: a.recoveries + b.recoveries,
    carried: a.carried + b.carried,
    reserveHold: a.reserveHold + b.reserveHold,
    payout: a.payout + b.payout,
    recovered: a.recovered + b.recovered,
    postingId: null,
    holdId: null,
    payoutPostingId: seq(b.payoutPostingId) >= seq(a.payoutPostingId) ? (b.payoutPostingId ?? a.payoutPostingId) : a.payoutPostingId,
  };
}

// Every text value in `value`: anything that might name a posting.
function collectText(value: unknown, into: Set<string>): void {
  if (typeof value === 'string') into.add(value);
  else if (Array.isArray(value)) for (const v of value) collectText(v, into);
  else if (typeof value === 'object' && value !== null) for (const v of Object.values(value)) collectText(v, into);
}

/**
 * How the postings of folded days group: by day and by the merchants they touch. A posting that
 * anything kept still names is never folded, so every record that is kept finds its postings as
 * they were; the check is over every text value kept, so a record added later is covered too.
 *
 * A group is keyed by the merchants its total still touches: when a merchant's lines net to nothing
 * over the day, its group joins the group of the merchants that are left, and so on until no key
 * changes. So a folded posting is keyed as the group it came from, and compacting again changes nothing.
 */
function dailyGroups(state: GameState, old: (day: number) => boolean): (posting: Posting) => FoldGroup | null {
  const named = new Set<string>();
  collectText({ ...state, ledger: null }, named);
  const names = new Map(state.merchants.map((m) => [m.id, m.name]));
  const merchantsOf = (lines: Iterable<readonly [string, bigint]>) =>
    [...new Set([...lines].flatMap(([account, amount]) => (amount !== 0n && account.startsWith('merchant:') ? [account.split(':')[1]] : [])))].sort();
  const keyOf = new Map<string, string>();
  for (const posting of state.ledger.postings) {
    if (!old(posting.day) || named.has(posting.id)) continue;
    keyOf.set(posting.id, `${posting.day}|${merchantsOf(posting.lines.map((l) => [l.account, BigInt(l.amount)] as const)).join(',')}`);
  }
  for (let changed = true; changed; ) {
    const nets = new Map<string, Map<string, bigint>>();
    for (const posting of state.ledger.postings) {
      const key = keyOf.get(posting.id);
      if (key === undefined) continue;
      const net = nets.get(key) ?? new Map<string, bigint>();
      for (const l of posting.lines) net.set(l.account, (net.get(l.account) ?? 0n) + BigInt(l.amount));
      nets.set(key, net);
    }
    const rekey = new Map<string, string>();
    for (const [key, net] of nets) rekey.set(key, `${key.split('|')[0]}|${merchantsOf(net).join(',')}`);
    changed = false;
    for (const [id, key] of keyOf) {
      const next = rekey.get(key) as string;
      if (next !== key) {
        keyOf.set(id, next);
        changed = true;
      }
    }
  }
  return (posting) => {
    const key = keyOf.get(posting.id);
    if (key === undefined) return null;
    const [day, list] = key.split('|');
    const who = list === '' ? '' : ` for ${list.split(',').map((id) => names.get(id) ?? id).join(', ')}`;
    return { key, memo: `Day ${day} totals${who}, folded` };
  };
}
