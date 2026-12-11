// Cause records (R57, R58). Every posting the game makes is already named by the record that made
// it: a payment's capture, a settlement batch's merchant line, a reserve hold and its release, a
// payout, a refund, a chargeback with its recovery or its win, a collateral top-up, a fine, a founder
// loan, a payroll, a reconciliation break paid over (R34), and a pre-arbitration case lost (R29). This
// module reads those records, never a second store, so what it says always agrees with the ledger.
//
// It answers three questions for the ledger view and the event feed:
// - what happened to one payment, step by step, from authorisation through settlement and payout to
//   any refund, chargeback and recovery, with the posting each step made (`paymentTrails`);
// - which payments a posting belongs to (`postingPayments`), and every posting on one account with
//   its running balance (`accountEntries`, `ledgerAccounts`);
// - which money moved for a reason the player did not just choose, and why (`moneyCauses`).
//
// It returns records, not sentences: the UI words them (src/ui/feed.ts, src/ui/panels/ledger.ts).

import type { BankReview, CollateralAssessment, FounderLoan } from './bank.ts';
import type { Chargeback, ChargebackOutcome, ChargebackRecovery, ChargebackResponse } from './disputes.ts';
import { FIXED_ACCOUNTS, MERCHANT_ACCOUNT_KINDS, balances, merchantAccount, type AccountId, type LedgerState, type MerchantAccountKind, type Posting } from './ledger.ts';
import type { Pence } from './money.ts';
import type { Payment, PaymentDecision } from './payments.ts';
import type { PrearbCase, PrearbOutcome } from './prearb.ts';
import { reconOf, type ReconBreak } from './recon.ts';
import type { Refund } from './refunds.ts';
import type { ReserveHold } from './reserves.ts';
import { isHeld, type MissedCutoff, type SettledMerchant, type SettlementBatch } from './settlement.ts';
import type { StaffHolder } from './disputes.ts';
import type { Incident, IncidentCost } from './staff/incidents.ts';
import type { Payday } from './staff/payroll.ts';
import type { GameState } from './state.ts';
import type { ClockParams } from '../params/params.ts';

interface At {
  readonly day: number;
  readonly minute: number;
}

/** One step in a payment's life. `postingId` is the posting the step made, or null when it moved no money. */
export type TrailStep = At &
  (
    | { readonly stage: 'arrived'; readonly postingId: null }
    | { readonly stage: 'waiting'; readonly status: 'pending' | 'held'; readonly postingId: null }
    | { readonly stage: 'decided'; readonly decision: PaymentDecision; readonly postingId: null }
    | { readonly stage: 'captured'; readonly postingId: string }
    | { readonly stage: 'settled'; readonly batch: SettlementBatch; readonly line: SettledMerchant; readonly postingId: string | null }
    | { readonly stage: 'reserveHeld'; readonly batch: SettlementBatch; readonly hold: ReserveHold; readonly postingId: string }
    | { readonly stage: 'reserveReleased'; readonly hold: ReserveHold; readonly postingId: string }
    | { readonly stage: 'payoutPaid'; readonly batch: SettlementBatch; readonly line: SettledMerchant; readonly postingId: string }
    | { readonly stage: 'payoutDue'; readonly batch: SettlementBatch; readonly line: SettledMerchant; readonly postingId: null }
    | { readonly stage: 'payoutWithheld'; readonly batch: SettlementBatch; readonly line: SettledMerchant; readonly postingId: null }
    /** An open reconciliation break held the payout at its payout day (R34). */
    | { readonly stage: 'payoutHeld'; readonly batch: SettlementBatch; readonly line: SettledMerchant; readonly postingId: null }
    /** The network's report disagreed with the ledger on this capture (R34). */
    | { readonly stage: 'breakFound'; readonly reconBreak: ReconBreak; readonly postingId: null }
    /** The break was resolved (no posting), or paid over and its amount written off (its posting). */
    | { readonly stage: 'breakClosed'; readonly reconBreak: ReconBreak; readonly postingId: string | null }
    | { readonly stage: 'refunded'; readonly refund: Refund; readonly postingId: string }
    | { readonly stage: 'refundSettled'; readonly refund: Refund; readonly batch: SettlementBatch; readonly line: SettledMerchant; readonly postingId: string | null }
    | { readonly stage: 'chargeback'; readonly chargeback: Chargeback; readonly postingId: string }
    | { readonly stage: 'fought'; readonly chargeback: Chargeback; readonly response: ChargebackResponse; readonly postingId: null }
    | { readonly stage: 'chargebackResolved'; readonly chargeback: Chargeback; readonly outcome: ChargebackOutcome; readonly postingId: string | null }
    | { readonly stage: 'recovered'; readonly chargeback: Chargeback; readonly recovery: ChargebackRecovery; readonly postingId: string | null }
    /** The issuer contested the won fight: a pre-arbitration case opened (R29). */
    | { readonly stage: 'prearbOpened'; readonly chargeback: Chargeback; readonly prearb: PrearbCase; readonly postingId: null }
    | { readonly stage: 'prearbFought'; readonly chargeback: Chargeback; readonly response: ChargebackResponse; readonly postingId: null }
    /** The case's final outcome, and the posting that charged a loss. */
    | { readonly stage: 'prearbResolved'; readonly chargeback: Chargeback; readonly outcome: PrearbOutcome; readonly postingId: string | null }
  );

export type TrailStage = TrailStep['stage'];

export function minuteOfArrival(payment: Payment, clock: ClockParams): number {
  const span = clock.cutoffMinute - clock.openMinute;
  return clock.openMinute + Math.floor((payment.arrivalMs * span) / clock.realMsPerBusinessDay);
}

// Steps sort by game time, then by the order their postings were made. A step that made no posting
// sorts by the posting it belongs beside: a decision just before its capture, a lost chargeback just
// before its recovery; one with nothing beside it goes first (an arrival) or last (anything else).
const FIRST = -1;
const LAST = Number.MAX_SAFE_INTEGER;

interface Keyed {
  readonly step: TrailStep;
  readonly key: number;
  readonly n: number;
}

/**
 * Every payment's steps, oldest first, keyed by payment id: one pass over the payments, batches,
 * reserve holds, refunds and chargebacks. Payments still scheduled (not yet arrived) are not listed.
 */
export function paymentTrails(state: GameState, clock: ClockParams): Map<string, TrailStep[]> {
  const byId = new Map(state.ledger.postings.map((p) => [p.id, p]));
  const find = (id: string) => byId.get(id) as Posting;
  const seq = (id: string | null) => (id === null ? undefined : byId.get(id)?.seq);
  const keyed = new Map<string, Keyed[]>();
  let n = 0;
  const add = (paymentId: string, step: TrailStep, key: number = seq(step.postingId) ?? LAST) => {
    const steps = keyed.get(paymentId);
    if (steps === undefined) return;
    steps.push({ step, key, n: n++ });
  };

  for (const payment of state.payments.items) {
    keyed.set(payment.id, []);
    add(payment.id, { stage: 'arrived', day: payment.day, minute: minuteOfArrival(payment, clock), postingId: null }, FIRST);
    if (payment.decision === null) {
      const status = payment.status === 'held' ? 'held' : 'pending';
      add(payment.id, { stage: 'waiting', status, day: state.clock.day, minute: LAST, postingId: null });
      continue;
    }
    const d = payment.decision;
    const capture = seq(payment.capturePostingId);
    add(payment.id, { stage: 'decided', decision: d, day: d.day, minute: d.minute, postingId: null }, capture === undefined ? LAST : capture - 0.5);
    if (payment.capturePostingId !== null) add(payment.id, { stage: 'captured', day: d.day, minute: d.minute, postingId: payment.capturePostingId });
  }

  const holds = new Map(state.reserves.holds.map((h) => [h.id, h]));
  const lineOf = (batch: SettlementBatch, merchantId: string) => batch.merchants.find((l) => l.merchantId === merchantId);
  const batches = new Map(state.settlement.batches.map((b) => [b.id, b]));
  const merchantOf = new Map(state.payments.items.map((p) => [p.id, p.merchantId]));
  for (const batch of state.settlement.batches) {
    for (const paymentId of batch.paymentIds) {
      const merchantId = merchantOf.get(paymentId);
      const line = merchantId === undefined ? undefined : lineOf(batch, merchantId);
      if (line === undefined) continue;
      add(paymentId, { stage: 'settled', batch, line, day: batch.day, minute: batch.minute, postingId: line.postingId }, seq(line.postingId) ?? LAST);
      const hold = line.holdId === null ? undefined : holds.get(line.holdId);
      if (hold !== undefined) {
        add(paymentId, { stage: 'reserveHeld', batch, hold, day: batch.day, minute: batch.minute, postingId: hold.postingId });
        if (hold.releasePostingId !== null && hold.releasedDay !== null) {
          const release = find(hold.releasePostingId);
          add(paymentId, { stage: 'reserveReleased', hold, day: release.day, minute: release.minute, postingId: hold.releasePostingId });
        }
      }
      paidStep(batch, line, find, (step) => add(paymentId, step));
    }
  }

  for (const refund of state.refunds.items) {
    add(refund.paymentId, { stage: 'refunded', refund, day: refund.day, minute: refund.minute, postingId: refund.postingId });
    const batch = refund.batchId === null ? undefined : batches.get(refund.batchId);
    const line = batch === undefined ? undefined : lineOf(batch, refund.merchantId);
    if (batch !== undefined && line !== undefined) add(refund.paymentId, { stage: 'refundSettled', refund, batch, line, day: batch.day, minute: batch.minute, postingId: line.postingId });
  }

  for (const chargeback of state.disputes.items) {
    const p = chargeback.paymentId;
    const debit = find(chargeback.debitPostingId);
    add(p, { stage: 'chargeback', chargeback, day: debit.day, minute: debit.minute, postingId: chargeback.debitPostingId });
    if (chargeback.response?.action === 'fight') add(p, { stage: 'fought', chargeback, response: chargeback.response, day: chargeback.response.day, minute: chargeback.response.minute, postingId: null });
    const { outcome, recovery } = chargeback;
    const recoverySeq = seq(recovery?.postingId ?? null);
    if (outcome !== null) {
      const key = outcome.returnPostingId !== null ? seq(outcome.returnPostingId) : recoverySeq === undefined ? LAST : recoverySeq - 0.5;
      add(p, { stage: 'chargebackResolved', chargeback, outcome, day: outcome.day, minute: outcome.minute, postingId: outcome.returnPostingId }, key ?? LAST);
    }
    if (recovery !== null) add(p, { stage: 'recovered', chargeback, recovery, day: recovery.day, minute: recovery.minute, postingId: recovery.postingId });
    const pa = chargeback.prearb;
    if (pa === undefined) continue;
    // A case opens at the open of the day the fight was won, just after the win.
    const wonSeq = seq(outcome?.returnPostingId ?? null);
    add(p, { stage: 'prearbOpened', chargeback, prearb: pa, day: pa.openedDay, minute: clock.openMinute, postingId: null }, wonSeq === undefined ? LAST : wonSeq + 0.5);
    if (pa.response?.action === 'fight') add(p, { stage: 'prearbFought', chargeback, response: pa.response, day: pa.response.day, minute: pa.response.minute, postingId: null });
    if (pa.outcome !== null) add(p, { stage: 'prearbResolved', chargeback, outcome: pa.outcome, day: pa.outcome.day, minute: pa.outcome.minute, postingId: pa.outcome.postingId });
  }

  for (const reconBreak of reconOf(state).breaks) {
    add(reconBreak.paymentId, { stage: 'breakFound', reconBreak, day: reconBreak.day, minute: reconBreak.minute, postingId: null });
    const closed = reconBreak.closed;
    if (closed !== null) add(reconBreak.paymentId, { stage: 'breakClosed', reconBreak, day: closed.day, minute: closed.minute, postingId: closed.postingId });
  }

  const trails = new Map<string, TrailStep[]>();
  for (const [paymentId, steps] of keyed) {
    steps.sort((a, b) => a.step.day - b.step.day || a.step.minute - b.step.minute || a.key - b.key || a.n - b.n);
    trails.set(
      paymentId,
      steps.map((s) => s.step),
    );
  }
  return trails;
}

function paidStep(batch: SettlementBatch, line: SettledMerchant, find: (id: string) => Posting, add: (step: TrailStep) => void): void {
  if (line.held !== undefined) add({ stage: 'payoutHeld', batch, line, day: line.held.day, minute: FIRST, postingId: null });
  if (line.payoutPostingId !== null) {
    const paid = find(line.payoutPostingId);
    add({ stage: 'payoutPaid', batch, line, day: paid.day, minute: paid.minute, postingId: line.payoutPostingId });
  } else if (batch.paidDay === null || isHeld(line)) {
    if (line.payout - line.recovered > 0) add({ stage: 'payoutDue', batch, line, day: batch.payoutDay, minute: LAST, postingId: null });
  } else if (line.payout - line.recovered > 0) {
    add({ stage: 'payoutWithheld', batch, line, day: batch.paidDay, minute: LAST, postingId: null });
  }
}

/** For each posting that belongs to a payment's trail, the payments it belongs to, in trail order. */
export function postingPayments(trails: ReadonlyMap<string, readonly TrailStep[]>): Map<string, string[]> {
  const index = new Map<string, string[]>();
  for (const [paymentId, steps] of trails) {
    for (const step of steps) {
      if (step.postingId === null) continue;
      const list = index.get(step.postingId);
      if (list === undefined) index.set(step.postingId, [paymentId]);
      else if (list[list.length - 1] !== paymentId) list.push(paymentId);
    }
  }
  return index;
}

export interface AccountEntry {
  readonly posting: Posting;
  /** This posting's line on the account: positive a debit, negative a credit. */
  readonly amount: Pence;
  /** The account's balance once this posting is made. */
  readonly balanceAfter: Pence;
}

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);

/** Every posting with a line on `account`, oldest first, with the running balance after each. */
export function accountEntries(ledger: LedgerState, account: AccountId): AccountEntry[] {
  const entries: AccountEntry[] = [];
  // A running sum in BigInt, as the ledger's own balances are (see ledger.ts).
  let running = 0n;
  for (const posting of ledger.postings) {
    let amount = 0n;
    let has = false;
    for (const line of posting.lines) {
      if (line.account !== account) continue;
      amount += BigInt(line.amount);
      has = true;
    }
    if (!has) continue;
    running += amount;
    if (running > MAX_SAFE || running < -MAX_SAFE || amount > MAX_SAFE || amount < -MAX_SAFE) throw new RangeError(`balance of ${account} is beyond the safe range`);
    entries.push({ posting, amount: Number(amount), balanceAfter: Number(running) });
  }
  return entries;
}

export interface LedgerAccount {
  readonly account: AccountId;
  /** The merchant the account belongs to, or null for an account that exists once per game. */
  readonly merchantId: string | null;
  readonly kind: MerchantAccountKind | null;
  readonly balance: Pence;
  /** How many postings have a line on it. */
  readonly postings: number;
}

/** Every account: the fixed ones in their order, then each merchant's unsettled funds and reserve. */
export function ledgerAccounts(state: GameState): LedgerAccount[] {
  const totals = balances(state.ledger);
  const counts = new Map<AccountId, number>();
  for (const posting of state.ledger.postings) {
    const seen = new Set<AccountId>();
    for (const line of posting.lines) seen.add(line.account);
    for (const account of seen) counts.set(account, (counts.get(account) ?? 0) + 1);
  }
  const row = (account: AccountId, merchantId: string | null, kind: MerchantAccountKind | null): LedgerAccount => ({
    account,
    merchantId,
    kind,
    balance: totals.get(account) ?? 0,
    postings: counts.get(account) ?? 0,
  });
  return [
    ...FIXED_ACCOUNTS.map((a) => row(a, null, null)),
    ...state.merchants.flatMap((m) => MERCHANT_ACCOUNT_KINDS.map((k) => row(merchantAccount(m.id, k), m.id, k))),
  ];
}

/** Money that moved for a reason the player did not just choose (R57), with the record behind it. */
export type MoneyCause = At & {
  /** Stable across states: the record's id and what happened to it. */
  readonly key: string;
  /** The posting that moved the money, or null when nothing was posted (a payout delay) or several were. */
  readonly posting: Posting | null;
  /** Every posting that moved it, oldest first: `posting` alone, or several for a group (a day's staff approvals). */
  readonly postings: readonly Posting[];
  /** The payment it traces back to, when there is one. */
  readonly paymentId: string | null;
} & (
    | { readonly kind: 'chargebackArrived'; readonly chargeback: Chargeback }
    | { readonly kind: 'chargebackWon'; readonly chargeback: Chargeback }
    | { readonly kind: 'chargebackRecovered'; readonly chargeback: Chargeback; readonly recovery: ChargebackRecovery }
    /** The issuer contested a won fight: nothing moved yet, but the amount and a larger fee are at stake (R29). */
    | { readonly kind: 'prearbOpened'; readonly chargeback: Chargeback; readonly prearb: PrearbCase }
    /** A pre-arbitration case lost: the amount, and the fee unless accepted, left your cash. */
    | { readonly kind: 'prearbCharged'; readonly chargeback: Chargeback; readonly prearb: PrearbCase; readonly outcome: PrearbOutcome }
    | { readonly kind: 'reserveHeld'; readonly hold: ReserveHold }
    | { readonly kind: 'reserveReleased'; readonly hold: ReserveHold }
    | { readonly kind: 'refundMade'; readonly refund: Refund }
    | { readonly kind: 'collateralToppedUp'; readonly assessment: CollateralAssessment }
    | { readonly kind: 'fined'; readonly review: BankReview }
    | { readonly kind: 'payoutsDelayed'; readonly missed: MissedCutoff }
    /** A merchant's payout an open reconciliation break held at its payout day (R34). */
    | { readonly kind: 'payoutHeld'; readonly batch: SettlementBatch; readonly line: SettledMerchant }
    /** A reconciliation break run over unresolved, its amount written off from cash (R34). */
    | { readonly kind: 'breakWrittenOff'; readonly reconBreak: ReconBreak }
    | { readonly kind: 'founderLoan'; readonly loan: FounderLoan }
    | { readonly kind: 'payroll'; readonly payday: Payday }
    /** A staff decision that cost money, as its incident traces it (R53). */
    | { readonly kind: 'staffMistake'; readonly incident: Incident; readonly cost: IncidentCost }
    /** The payments a staff member approved on one business day, captured in their name. */
    | { readonly kind: 'staffApproved'; readonly staffId: StaffHolder; readonly paymentIds: readonly string[]; readonly total: Pence }
    /** A settlement batch a settlement analyst ran. */
    | { readonly kind: 'staffSettlement'; readonly batch: SettlementBatch }
  );

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

export type MoneyCauseKind = MoneyCause['kind'];

/** Every money cause so far, newest first. */
export function moneyCauses(state: GameState, clock: ClockParams): MoneyCause[] {
  const byId = new Map(state.ledger.postings.map((p) => [p.id, p]));
  const posting = (id: string | null) => (id === null ? null : (byId.get(id) ?? null));
  const causes: { cause: MoneyCause; seq: number }[] = [];
  const add = (input: DistributiveOmit<MoneyCause, 'postings'>, many?: readonly Posting[]) => {
    const postings = many ?? (input.posting === null ? [] : [input.posting]);
    const cause = { ...input, postings } as MoneyCause;
    causes.push({ cause, seq: postings.length === 0 ? LAST : Math.max(...postings.map((p) => p.seq)) });
  };
  const at = (p: Posting) => ({ day: p.day, minute: p.minute });
  const found = (ids: readonly (string | null)[]) => ids.map(posting).filter((p): p is Posting => p !== null);

  for (const c of state.disputes.items) {
    const debit = posting(c.debitPostingId) as Posting;
    add({ kind: 'chargebackArrived', key: `${c.id}:arrived`, ...at(debit), posting: debit, paymentId: c.paymentId, chargeback: c });
    const returned = posting(c.outcome?.returnPostingId ?? null);
    if (returned !== null) add({ kind: 'chargebackWon', key: `${c.id}:won`, ...at(returned), posting: returned, paymentId: c.paymentId, chargeback: c });
    if (c.recovery !== null) {
      const recovery = c.recovery;
      add({ kind: 'chargebackRecovered', key: `${c.id}:recovered`, day: recovery.day, minute: recovery.minute, posting: posting(recovery.postingId), paymentId: c.paymentId, chargeback: c, recovery });
    }
    const pa = c.prearb;
    if (pa !== undefined) {
      add({ kind: 'prearbOpened', key: `${pa.id}:opened`, day: pa.openedDay, minute: clock.openMinute, posting: null, paymentId: c.paymentId, chargeback: c, prearb: pa });
      const charged = posting(pa.outcome?.postingId ?? null);
      if (charged !== null && pa.outcome !== null) add({ kind: 'prearbCharged', key: `${pa.id}:charged`, ...at(charged), posting: charged, paymentId: c.paymentId, chargeback: c, prearb: pa, outcome: pa.outcome });
    }
  }
  for (const hold of state.reserves.holds) {
    const held = posting(hold.postingId) as Posting;
    add({ kind: 'reserveHeld', key: `${hold.id}:held`, ...at(held), posting: held, paymentId: null, hold });
    const released = posting(hold.releasePostingId);
    if (released !== null) add({ kind: 'reserveReleased', key: `${hold.id}:released`, ...at(released), posting: released, paymentId: null, hold });
  }
  for (const refund of state.refunds.items) {
    const made = posting(refund.postingId) as Posting;
    add({ kind: 'refundMade', key: `${refund.id}:made`, ...at(made), posting: made, paymentId: refund.paymentId, refund });
  }
  for (const a of state.bank.assessments) {
    const topUp = posting(a.postingId);
    if (topUp !== null) add({ kind: 'collateralToppedUp', key: `${a.batchId}:collateral`, ...at(topUp), posting: topUp, paymentId: null, assessment: a });
  }
  for (const review of state.bank.reviews) {
    const fine = posting(review.finePostingId);
    if (fine !== null) add({ kind: 'fined', key: `period-${review.period}:fine`, ...at(fine), posting: fine, paymentId: null, review });
  }
  for (const loan of state.bank.founderLoans) {
    const lent = posting(loan.postingId) as Posting;
    add({ kind: 'founderLoan', key: `${loan.postingId}:loan`, ...at(lent), posting: lent, paymentId: null, loan });
  }
  for (const payday of state.payroll.paydays) {
    const paid = posting(payday.postingId);
    if (paid !== null) add({ kind: 'payroll', key: `day-${payday.day}:payroll`, ...at(paid), posting: paid, paymentId: null, payday });
  }
  for (const missed of state.settlement.missed) {
    add({ kind: 'payoutsDelayed', key: `day-${missed.day}:delayed`, day: missed.day, minute: clock.cutoffMinute, posting: null, paymentId: null, missed });
  }
  for (const batch of state.settlement.batches) {
    for (const line of batch.merchants) {
      if (line.held === undefined) continue;
      add({ kind: 'payoutHeld', key: `${batch.id}:${line.merchantId}:held`, day: line.held.day, minute: clock.openMinute, posting: null, paymentId: null, batch, line });
    }
  }
  for (const reconBreak of reconOf(state).breaks) {
    const written = posting(reconBreak.closed?.postingId ?? null);
    if (written !== null) add({ kind: 'breakWrittenOff', key: `${reconBreak.id}:writtenOff`, ...at(written), posting: written, paymentId: reconBreak.paymentId, reconBreak });
  }
  for (const incident of state.incidents.items) {
    for (const [n, cost] of incident.costs.entries()) {
      const moved = found(cost.postingIds);
      add({ kind: 'staffMistake', key: `${incident.id}:${n + 1}`, day: cost.day, minute: cost.minute, posting: moved[0] ?? null, paymentId: cost.paymentId, incident, cost }, moved);
    }
  }
  // A staff member's approvals, one entry a business day: each captured in their name, not yours.
  const approvals = new Map<string, { staffId: StaffHolder; day: number; payments: Payment[] }>();
  for (const p of state.payments.items) {
    const d = p.decision;
    if (d === null || d.action !== 'approve' || d.by === 'player' || p.capturePostingId === null) continue;
    const key = `${d.by}:day-${d.day}`;
    const group = approvals.get(key) ?? { staffId: d.by, day: d.day, payments: [] };
    group.payments.push(p);
    approvals.set(key, group);
  }
  for (const [key, g] of approvals) {
    const moved = found(g.payments.map((p) => p.capturePostingId));
    const last = moved[moved.length - 1];
    const total = g.payments.reduce((sum, p) => sum + p.signals.amount, 0);
    add({ kind: 'staffApproved', key: `${key}:approved`, day: g.day, minute: last.minute, posting: null, paymentId: null, staffId: g.staffId, paymentIds: g.payments.map((p) => p.id), total }, moved);
  }
  // A batch a settlement analyst ran; one the player ran is their own choice. Payouts follow from the run.
  // A batch that names no payment and made no settlement posting settled nothing: a run with nothing to
  // settle, or what a compacted save keeps of older batches (save/compact.ts), which says who ran them
  // but not what they settled (R73). The feed tells of neither as a run.
  for (const batch of state.settlement.batches) {
    if (batch.by === 'player') continue;
    if (batch.paymentIds.length === 0 && batch.merchants.every((l) => l.postingId === null)) continue;
    add({ kind: 'staffSettlement', key: `${batch.id}:run`, day: batch.day, minute: batch.minute, posting: null, paymentId: null, batch }, found(batch.merchants.map((l) => l.postingId)));
  }
  causes.sort((a, b) => b.cause.day - a.cause.day || b.cause.minute - a.cause.minute || b.seq - a.seq);
  return causes.map((c) => c.cause);
}
