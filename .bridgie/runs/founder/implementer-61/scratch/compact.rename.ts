// Save compaction (R73, P15; design: Data changes). A save keeps the detail of the last few business
// days and folds older detail into totals, so a save stays small however long the game runs. Every
// ledger balance is unchanged, and nothing whose chargeback window is still open is touched.
//
// A business day's detail can fold once it is past the fold horizon (`foldThroughDay`): its payments'
// chargeback windows have all closed, and it is outside the monitoring period and the collateral
// volume days the sponsor bank still counts. On such a day:
// - a decided payment folds away, unless it is captured and not yet settled, or something kept still
//   needs it (a chargeback, an escalation, a refund still to settle). Its amount and count live on in
//   its settlement batch's merchant line;
// - a staff decision folds away once its item has, unless an escalation, the first-mistake story or
//   the trace of an incident (its first cost) names it. An incident keeps its staff member, rule or
//   slip, costs and postings;
// - a refund that has settled folds away;
// - settlement batches paid out fold into one carried-forward batch, whose merchant lines are each
//   merchant's totals, so the run's settled payments and volume stay on record. Its line for a
//   merchant names the payout of the latest batch it folds that paid that merchant. A batch stays,
//   naming only the payments kept, while it holds a payment that is kept, so the payment is never
//   settled twice; a batch stays too while a line of it was withheld from a failed merchant, so no
//   payout withheld is ever shown as paid, and none paid as withheld;
// - a reserve hold released, or used up by chargebacks, folds away with the record of the uses made
//   of it, unless a batch kept names it;
// - a payday folds away;
// - a collateral assessment folds away unless it is the latest or it took a top-up;
// - every posting of the day folds into one posting per merchant per day (and one for the day's
//   postings that touch no merchant): the day's net on each account. A chargeback's postings (its
//   debit, its recovery, its win) fold with the others of its reason only, so the losses of each
//   reason stay on record. A record kept that named a posting folded away names the posting it
//   folded into, so every posting a record names is still there, and its day is the day it was made.
//
// Compaction is pure, deterministic and idempotent, and compacting a game saved several times gives
// what compacting it once gives. The game in memory keeps its detail; only the save is compacted, and
// the core never reads what folds away, so a game continued from a compacted save plays on the same.

import type { Params } from '../params/params.ts';
import type { ChargebackReason } from '../params/params.ts';
import { foldPostingsInto, type FoldGroup, type Posting } from '../sim/ledger.ts';
import { REASON_LABELS, type Chargeback } from '../sim/disputes.ts';
import type { Payment } from '../sim/payments.ts';
import { holdRemaining, type ReserveHold } from '../sim/reserves.ts';
import type { Refund } from '../sim/refunds.ts';
import type { SettledMerchant, SettlementBatch } from '../sim/settlement.ts';
import type { StaffDecision } from '../sim/staff/work.ts';
import type { GameState } from '../sim/state.ts';
import { MAX_AMOUNT_PENCE } from './schema/state.ts';

/** How many of the latest command ids a compacted save keeps (R21). */
export const KEPT_COMMAND_IDS = 256;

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
  const seqs = new Map(state.ledger.postings.map((p) => [p.id, p.seq]));
  const batches = foldBatches(state.settlement.batches, old, new Map(payments.map((p) => [p.id, p.merchantId])), (id) => seqs.get(id) ?? 0);
  const holds = foldHolds(state, old, new Set(batches.flatMap((b) => b.merchants.flatMap((l) => (l.holdId === null ? [] : [l.holdId])))));
  const keptHolds = new Set(holds.map((h) => h.id));
  const uses = state.reserves.uses.filter((u) => keptHolds.has(u.holdId));
  const paydays = state.payroll.paydays.filter((p) => !old(p.day));
  const assessments = state.bank.assessments.filter((a, i, all) => !old(a.day) || a.topUp > 0 || i === all.length - 1);
  const decisions = foldDecisions(state, keptPayments, old);

  const next: GameState = {
    ...state,
    payments: payments.length === state.payments.items.length ? state.payments : { ...state.payments, items: payments },
    refunds: refunds.length === state.refunds.items.length ? state.refunds : { ...state.refunds, items: refunds },
    settlement: batches === state.settlement.batches ? state.settlement : { ...state.settlement, batches },
    reserves: holds.length === state.reserves.holds.length ? state.reserves : { ...state.reserves, holds, uses },
    payroll: paydays.length === state.payroll.paydays.length ? state.payroll : { ...state.payroll, paydays },
    bank: assessments.length === state.bank.assessments.length ? state.bank : { ...state.bank, assessments },
    work: decisions === state.work.decisions ? state.work : { ...state.work, decisions },
    // Command ids are unique to the page that sent them (app/dispatch.ts), so none from before a save
    // is read back can come again; the latest are kept all the same.
    appliedCommandIds: state.appliedCommandIds.length > KEPT_COMMAND_IDS ? state.appliedCommandIds.slice(-KEPT_COMMAND_IDS) : state.appliedCommandIds,
  };
  const { ledger, into } = foldPostingsInto(state.ledger, dailyGroups(state, old), MAX_AMOUNT_PENCE);
  if (ledger === state.ledger) return next;
  // The ledger is left out of the renaming: its postings keep their own ids.
  return { ...(renamePostings({ ...next, ledger: null }, into, '') as GameState), ledger };
}
// The payments that stay: every one not decided on a folded day, and every one still needed.
function foldPayments(state: GameState, refunds: readonly Refund[], old: (day: number) => boolean): readonly Payment[] {
  const named = new Set<string>();
  for (const c of state.disputes.scheduled) named.add(c.paymentId);
  // A chargeback names its payment until it is done with on a folded day: resolved, and its recovery
  // made in full, the part netted from a later batch included.
  const done = (c: Chargeback) =>
    c.outcome !== null && old(c.outcome.day) && (c.recovery === null || (old(c.recovery.day) && (c.recovery.fromNextBatch === 0 || c.recovery.batchId !== null)));
  for (const c of state.disputes.items) if (!done(c)) named.add(c.paymentId);
  for (const r of state.refunds.scheduled) named.add(r.paymentId);
  for (const r of refunds) named.add(r.paymentId);
  for (const e of state.work.escalations) named.add(e.itemId);
  const settled = new Set(state.settlement.batches.flatMap((b) => b.paymentIds));
  const folds = (p: Payment) =>
    p.decision !== null && old(p.decision.day) && !named.has(p.id) && (p.status === 'declined' || (p.status === 'captured' && settled.has(p.id)));
  const kept = state.payments.items.filter((p) => !folds(p));
  return kept.length === state.payments.items.length ? state.payments.items : kept;
}

// The reserve holds that stay: every one still holding money, every one done with only since the
// horizon, and every one a kept batch names. A hold is done once released, or once chargebacks have
// used all of it (it is then never released, P5).
function foldHolds(state: GameState, old: (day: number) => boolean, named: ReadonlySet<string>): readonly ReserveHold[] {
  const lastUse = new Map<string, number>();
  for (const u of state.reserves.uses) lastUse.set(u.holdId, Math.max(u.day, lastUse.get(u.holdId) ?? 0));
  const done = (h: ReserveHold) =>
    h.releasedDay !== null ? old(h.releasedDay) : old(h.takenDay) && old(lastUse.get(h.id) ?? h.takenDay) && holdRemaining(state.reserves, h) === 0;
  const kept = state.reserves.holds.filter((h) => !done(h) || named.has(h.id));
  return kept.length === state.reserves.holds.length ? state.reserves.holds : kept;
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

/** The id of the batch that carries forward what the paid batches of folded days settled. */
export const CARRIED_BATCH_ID = 'carried-forward';

// The batches that stay, with what each paid batch of a folded day settled carried forward into one
// batch, in the place of the last of them. Its lines are each merchant's totals; it names no payment
// or hold, and for each merchant the payout posting of the latest batch that paid it. A paid batch of
// a folded day stays while it holds a kept payment or a line of it was withheld from a failed
// merchant, with only those lines and payments: the rest of it is carried.
function foldBatches(
  batches: readonly SettlementBatch[],
  old: (day: number) => boolean,
  keptPayments: ReadonlyMap<string, string>,
  seqOf: (postingId: string) => number,
): readonly SettlementBatch[] {
  const paidBefore = (b: SettlementBatch) => old(b.day) && b.paidDay !== null;
  // A line was withheld when it was owed money and nothing paid it: its merchant had failed.
  const withheld = (l: SettledMerchant) => l.payoutPostingId === null && l.payout - l.recovered > 0;
  const lines = new Map<string, SettledMerchant>();
  // The latest payout to each merchant, by its place in the ledger: a batch kept by an earlier save
  // may come before the batch that carries the rest, so the order of the batches does not say.
  const paidAt = new Map<string, string>();
  let last: SettlementBatch | null = null;
  const kept = new Map<SettlementBatch, SettlementBatch>();
  for (const b of batches) {
    if (!paidBefore(b)) continue;
    const paymentIds = b.paymentIds.filter((id) => keptPayments.has(id));
    const named = new Set(paymentIds.map((id) => keptPayments.get(id)));
    const stays = (l: SettledMerchant) => named.has(l.merchantId) || withheld(l);
    for (const line of b.merchants) {
      if (stays(line)) continue;
      const sum = lines.get(line.merchantId);
      lines.set(line.merchantId, sum === undefined ? carriedLine(line) : addLines(sum, line));
      const paid = paidAt.get(line.merchantId);
      if (line.payoutPostingId !== null && (paid === undefined || seqOf(line.payoutPostingId) > seqOf(paid))) paidAt.set(line.merchantId, line.payoutPostingId);
      if (last === null || later(b, last)) last = b;
    }
    const merchants = b.merchants.filter(stays);
    const same = paymentIds.length === b.paymentIds.length && merchants.length === b.merchants.length && merchants.every((l, i) => l === b.merchants[i]);
    if (merchants.length > 0 || paymentIds.length > 0) kept.set(b, same ? b : { ...b, paymentIds, merchants });
  }
  if (last === null && [...kept].every(([b, k]) => b === k)) return batches;
  const carried: SettlementBatch | null =
    last === null
      ? null
      : {
          id: CARRIED_BATCH_ID,
          day: last.day,
          minute: last.minute,
          // Batches run by different people fold together; the record of who ran each goes with them.
          by: 'player',
          paymentIds: [],
          merchants: [...lines.keys()].sort().map((id) => ({ ...(lines.get(id) as SettledMerchant), payoutPostingId: paidAt.get(id) ?? null })),
          payoutDay: last.payoutDay,
          paidDay: last.paidDay,
        };
  const out: SettlementBatch[] = [];
  for (const b of batches) {
    // The carried batch goes before what is kept of the batch it takes the place of.
    if (b === last && carried !== null) out.push(carried);
    if (!paidBefore(b)) out.push(b);
    else {
      const k = kept.get(b);
      if (k !== undefined) out.push(k);
    }
  }
  return out;
}

const carriedLine = (line: SettledMerchant): SettledMerchant => ({ ...line, postingId: null, holdId: null, payoutPostingId: null });

// Whether batch `a` was paid after batch `b`, or on the same day and run after it.
const later = (a: SettlementBatch, b: SettlementBatch) => ((a.paidDay ?? 0) - (b.paidDay ?? 0) || a.day - b.day || a.minute - b.minute) > 0;

function addLines(a: SettledMerchant, b: SettledMerchant): SettledMerchant {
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
    payoutPostingId: null,
  };
}

// A field that names a posting, by the state's own naming: `postingId`, `debitPostingId`, `postingIds`.
const NAMES_POSTING = /postingIds?$/i;

// `value` with every posting it names that folded away renamed to the posting it folded into. What
// names nothing folded is kept as the same object.
function renamePostings(value: unknown, into: ReadonlyMap<string, string>, key: string): unknown {
  if (typeof value === 'string') return NAMES_POSTING.test(key) ? (into.get(value) ?? value) : value;
  if (Array.isArray(value)) {
    const out = value.map((v) => renamePostings(v, into, key));
    return out.every((v, i) => v === value[i]) ? value : out;
  }
  if (typeof value === 'object' && value !== null) {
    let changed = false;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = renamePostings(v, into, k);
      if (out[k] !== v) changed = true;
    }
    return changed ? out : value;
  }
  return value;
}

/**
 * How the postings of folded days group: by day and by the merchants they touch. Every chargeback
 * posting in a group is named by chargebacks of one reason, so the losses of each reason stay on
 * record: where a merchant's day has chargebacks of more than one reason, each reason's postings
 * fold apart from the rest. A posting already folded stays as it is, so compacting a save that was
 * compacted before gives what compacting the whole game gives.
 */
function dailyGroups(state: GameState, old: (day: number) => boolean): (posting: Posting) => FoldGroup | null {
  const reasons = new Map<string, ChargebackReason>();
  for (const c of state.disputes.items) {
    for (const id of [c.debitPostingId, c.recovery?.postingId, c.outcome?.returnPostingId]) if (id != null) reasons.set(id, c.reason);
  }
  const merchantsOf = (posting: Posting) => [...new Set(posting.lines.flatMap((l) => (l.account.startsWith('merchant:') ? [l.account.split(':')[1]] : [])))].sort().join(',');
  // The chargeback reasons on each day and set of merchants.
  const mixed = new Map<string, Set<ChargebackReason>>();
  for (const posting of state.ledger.postings) {
    const reason = reasons.get(posting.id);
    if (reason === undefined || !old(posting.day)) continue;
    const key = `${posting.day}|${merchantsOf(posting)}`;
    mixed.set(key, (mixed.get(key) ?? new Set()).add(reason));
  }
  const names = new Map(state.merchants.map((m) => [m.id, m.name]));
  return (posting) => {
    if (!old(posting.day)) return null;
    if (posting.memo.endsWith(FOLDED)) return { key: `=${posting.id}`, memo: posting.memo };
    const merchants = merchantsOf(posting);
    const who = merchants === '' ? '' : ` for ${merchants.split(',').map((id) => names.get(id) ?? id).join(', ')}`;
    const key = `${posting.day}|${merchants}`;
    const reason = reasons.get(posting.id);
    if (reason === undefined || (mixed.get(key)?.size ?? 0) < 2) return { key, memo: `Day ${posting.day} totals${who}${FOLDED}` };
    const label = reason === 'fraud' ? 'fraud' : REASON_LABELS[reason].toLowerCase();
    return { key: `${key}|${reason}`, memo: `Day ${posting.day} chargeback totals (${label})${who}${FOLDED}` };
  };
}

const FOLDED = ', folded';
