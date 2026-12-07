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
//   merchant's totals, so the run's settled payments and volume stay on record. A batch holding a
//   payment that is kept stays, so the payment is never settled twice, but its postings fold;
// - a reserve hold released folds away, with the record of any use made of it before its release;
// - a payday folds away;
// - a collateral assessment folds away unless it is the latest or it took a top-up;
// - every posting that nothing kept names folds into one posting per merchant per day (and one for
//   the day's postings that touch no merchant): the day's debit and credit totals on each account.
//
// Compaction is pure, deterministic and idempotent, and compacting a game saved several times gives
// what compacting it once gives. The game in memory keeps its detail; only the save is compacted, and
// the core never reads what folds away, so a game continued from a compacted save plays on the same.

import type { Params } from '../params/params.ts';
import { foldPostings, type FoldGroup, type Posting } from '../sim/ledger.ts';
import type { Payment } from '../sim/payments.ts';
import type { Refund } from '../sim/refunds.ts';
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
  const batches = foldBatches(state.settlement.batches, old, keptPayments);
  const keptBatchHolds = new Set(batches.flatMap((b) => b.merchants.flatMap((l) => (l.holdId === null ? [] : [l.holdId]))));
  const holds = state.reserves.holds.filter((h) => h.releasedDay === null || !old(h.releasedDay) || keptBatchHolds.has(h.id));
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
  };
  const ledger = foldPostings(state.ledger, dailyGroups(next, old), MAX_AMOUNT_PENCE);
  return ledger === state.ledger ? next : { ...next, ledger };
}

// The payments that stay: every one not decided on a folded day, and every one still needed.
function foldPayments(state: GameState, refunds: readonly Refund[], old: (day: number) => boolean): readonly Payment[] {
  const named = new Set<string>();
  for (const c of state.disputes.scheduled) named.add(c.paymentId);
  for (const c of state.disputes.items) named.add(c.paymentId);
  for (const r of state.refunds.scheduled) named.add(r.paymentId);
  for (const r of refunds) named.add(r.paymentId);
  for (const e of state.work.escalations) named.add(e.itemId);
  const settled = new Set(state.settlement.batches.flatMap((b) => b.paymentIds));
  const folds = (p: Payment) =>
    p.decision !== null && old(p.decision.day) && !named.has(p.id) && (p.status === 'declined' || (p.status === 'captured' && settled.has(p.id)));
  const kept = state.payments.items.filter((p) => !folds(p));
  return kept.length === state.payments.items.length ? state.payments.items : kept;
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

// The batches that stay, with every paid batch of a folded day carried forward into one, in the place
// of the last of them. Its lines are each merchant's totals; it names no payment, posting or hold. A
// paid batch of a folded day that holds a kept payment stays, naming no posting.
function foldBatches(batches: readonly SettlementBatch[], old: (day: number) => boolean, keptPayments: ReadonlySet<string>): readonly SettlementBatch[] {
  const paidBefore = (b: SettlementBatch) => old(b.day) && b.paidDay !== null;
  const folds = (b: SettlementBatch) => paidBefore(b) && !b.paymentIds.some((id) => keptPayments.has(id));
  const folding = batches.filter(folds);
  const slim = (b: SettlementBatch): SettlementBatch =>
    paidBefore(b) && b.merchants.some((l) => l.postingId !== null || l.payoutPostingId !== null)
      ? { ...b, merchants: b.merchants.map((l) => ({ ...l, postingId: null, payoutPostingId: null })) }
      : b;
  if (folding.length === 0) {
    const slimmed = batches.map(slim);
    return slimmed.every((b, i) => b === batches[i]) ? batches : slimmed;
  }
  const last = folding[folding.length - 1];
  const lines = new Map<string, SettledMerchant>();
  for (const batch of folding) {
    for (const line of batch.merchants) {
      const sum = lines.get(line.merchantId);
      lines.set(line.merchantId, sum === undefined ? carriedLine(line) : addLines(sum, line));
    }
  }
  const carried: SettlementBatch = {
    id: last.id,
    day: last.day,
    minute: last.minute,
    // Batches run by different people fold together; the record of who ran each goes with them.
    by: 'player',
    paymentIds: [],
    merchants: [...lines.keys()].sort().map((id) => lines.get(id) as SettledMerchant),
    payoutDay: last.payoutDay,
    paidDay: last.paidDay,
  };
  const out: SettlementBatch[] = [];
  for (const batch of batches) {
    if (batch === last) out.push(carried);
    else if (!folds(batch)) out.push(slim(batch));
  }
  return out;
}

const carriedLine = (line: SettledMerchant): SettledMerchant => ({ ...line, postingId: null, holdId: null, payoutPostingId: null });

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
 */
function dailyGroups(state: GameState, old: (day: number) => boolean): (posting: Posting) => FoldGroup | null {
  const named = new Set<string>();
  collectText({ ...state, ledger: null }, named);
  const names = new Map(state.merchants.map((m) => [m.id, m.name]));
  return (posting) => {
    if (!old(posting.day) || named.has(posting.id)) return null;
    const merchants = [...new Set(posting.lines.flatMap((l) => (l.account.startsWith('merchant:') ? [l.account.split(':')[1]] : [])))].sort();
    const who = merchants.length === 0 ? '' : ` for ${merchants.map((id) => names.get(id) ?? id).join(', ')}`;
    return { key: `${posting.day}|${merchants.join(',')}`, memo: `Day ${posting.day} totals${who}, folded` };
  };
}
