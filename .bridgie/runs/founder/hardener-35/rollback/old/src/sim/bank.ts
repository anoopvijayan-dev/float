// The fictional sponsor bank (R37–R40, P11). It holds your collateral, watches your chargeback
// ratio, reviews each monitoring period, and can end the run.
//
// Collateral is your money, held by the sponsor bank. At every settlement it sizes what it needs:
// a share of the payments settled over the last few business days, set by the chargeback ratio
// band, and never less than its minimum. The band is the higher of this period's band so far and
// the band of the last review, so a warning keeps collateral higher until a period passes. When the
// requirement is more than the collateral held, the difference leaves cash in the same settlement,
// and the record says why the requirement rose. Collateral is never handed back while trading.
//
// The chargeback ratio of a monitoring period is the chargebacks that arrived in it over the
// payments settled in it, both counted from the game's records. Refunds are neither, so they never
// change it. The thresholds apply only once enough chargebacks have arrived in the period.
//
// At the cutoff of a period's last business day the bank reviews it: a pass, a warning (with
// higher collateral), a fine, or termination after enough excessive periods in a row.
//
// The run ends (R40) when cash cannot cover a required debit, or the bank terminates. A debit the
// game makes from its own choice of timing (a collateral top-up, a fine) is checked before it is
// posted and not posted when cash is short; a debit that has to happen (a chargeback, a payout, a
// reserve release) is posted, and the run ends as cash goes below zero. A settlement batch counts as one
// debit or credit, its net, as the network settles it in one go. Once the run has ended, time
// stops and commands are refused; the record keeps the chain of events that led there.
//
// Until the player makes their first hire the run cannot end (R41, P14). Any shortfall in cash, a
// refused debit or a posted one, is covered by a founder loan: the founder lends the company the
// difference, posted from the founder loan account to cash and kept on the books. A review that
// would terminate is deferred: the termination is kept pending and takes effect at the first review
// after the hire that is not a pass; a review that passes clears it.

import { RATIO_BANDS, type BankParams, type Params, type RatioBand } from '../params/params.ts';
import { balance, post, type Posting } from './ledger.ts';
import { applyBps, BPS_PER_WHOLE, mulDivHalfUp, type Pence } from './money.ts';
import { firstHireMade } from './staff/hiring.ts';
import type { GameState } from './state.ts';

export interface MonitoringPeriod {
  /** From 1; period 1 starts on day 1. */
  readonly period: number;
  readonly fromDay: number;
  readonly toDay: number;
}

export interface PeriodRatio extends MonitoringPeriod {
  /** Chargebacks that arrived in the period. */
  readonly chargebacks: number;
  /** Payments settled in the period's settlement batches. */
  readonly settled: number;
  /** `chargebacks` ÷ `settled` in basis points, rounded half-up, or null while nothing has settled. */
  readonly ratioBps: number | null;
  /** Whether enough chargebacks have arrived for the thresholds to apply. */
  readonly applies: boolean;
  readonly band: RatioBand;
}

/** `terminationDeferred`: the bank would terminate, but the first hire has not been made yet (R41). */
export type ReviewOutcome = 'pass' | 'warning' | 'fine' | 'termination' | 'terminationDeferred';

/** The figures a review used, so its explanation never depends on the parameters of a later build. */
export interface ReviewThresholds {
  readonly earlyWarningBps: number;
  readonly excessiveBps: number;
  readonly minChargebacks: number;
  readonly terminateAfterExcessive: number;
}

export interface BankReview extends PeriodRatio {
  readonly day: number;
  readonly minute: number;
  readonly outcome: ReviewOutcome;
  /** Excessive periods in a row, this one included; 0 when this one is not excessive. */
  readonly excessiveInARow: number;
  readonly thresholds: ReviewThresholds;
  /** The fine charged, or 0. */
  readonly fine: Pence;
  /** The posting that took the fine from cash, or null (no fine, or cash could not cover it). */
  readonly finePostingId: string | null;
  /** On a termination, the earlier period whose deferred termination it carries out; otherwise null. */
  readonly deferredFrom: number | null;
}

export interface CollateralRequirement {
  /** The business days whose settled payments size it. */
  readonly fromDay: number;
  readonly toDay: number;
  /** Settled volume over those days: the captures' total. */
  readonly volume: Pence;
  /** This period's band so far. */
  readonly ratioBand: RatioBand;
  /** The last review's band, or standard before the first review. */
  readonly reviewBand: RatioBand;
  /** The higher of the two: the band the requirement is sized by. */
  readonly band: RatioBand;
  readonly bps: number;
  /** `bps` of `volume`. */
  readonly byVolume: Pence;
  readonly minimum: Pence;
  /** The greater of `byVolume` and `minimum`. */
  readonly required: Pence;
}

/** Why the requirement rose since the last settlement (R37). */
export type CollateralReason =
  | { readonly kind: 'first' }
  | { readonly kind: 'volume'; readonly from: Pence; readonly to: Pence }
  | { readonly kind: 'band'; readonly from: RatioBand; readonly to: RatioBand; readonly source: 'ratio' | 'review' };

export interface CollateralAssessment extends CollateralRequirement {
  readonly day: number;
  readonly minute: number;
  readonly batchId: string;
  /** Collateral held before any top-up. */
  readonly heldBefore: Pence;
  /** The difference taken from cash, or 0. */
  readonly topUp: Pence;
  /** The top-up's posting, or null (no top-up, or cash could not cover it). */
  readonly postingId: string | null;
  /** Why the requirement rose; empty when it is not above the collateral held. */
  readonly reasons: readonly CollateralReason[];
}

export type RunEndCause = 'cashShortfall' | 'terminated';

/** The debit cash could not cover. */
export interface UncoveredDebit {
  readonly what: 'collateral' | 'fine' | 'payroll' | 'posting';
  readonly memo: string;
  readonly amount: Pence;
  readonly cashBefore: Pence;
  /** The posting, when the debit was posted (one that had to happen); null when it was refused. */
  readonly postingId: string | null;
}

/** One step in the chain of events that ended the run, oldest first. */
export type ChainLink =
  | {
      readonly kind: 'posting';
      readonly postingId: string;
      readonly day: number;
      readonly minute: number;
      readonly memo: string;
      /** What the posting did to cash: below 0 for a debit. */
      readonly cashChange: Pence;
      readonly cashAfter: Pence;
    }
  | { readonly kind: 'review'; readonly period: number; readonly day: number; readonly minute: number }
  | { readonly kind: 'uncovered'; readonly day: number; readonly minute: number; readonly debit: UncoveredDebit };

export interface RunEnd {
  readonly day: number;
  readonly minute: number;
  readonly cause: RunEndCause;
  readonly debit: UncoveredDebit | null;
  /** The review that terminated, or null. */
  readonly period: number | null;
  readonly chain: readonly ChainLink[];
}

/** Money the founder lent the company to cover a shortfall before the first hire (R41). */
export interface FounderLoan {
  readonly day: number;
  readonly minute: number;
  readonly amount: Pence;
  readonly postingId: string;
  /** What the shortfall was for: the debit's memo. */
  readonly covers: string;
}

export interface BankState {
  /** One per settlement, oldest first. */
  readonly assessments: readonly CollateralAssessment[];
  /** One per monitoring period that has ended, oldest first. */
  readonly reviews: readonly BankReview[];
  /** Every founder loan, oldest first. */
  readonly founderLoans: readonly FounderLoan[];
  /** The period whose termination was deferred and is still pending, or null. */
  readonly deferredTermination: number | null;
  readonly runEnd: RunEnd | null;
}

export const EMPTY_BANK: BankState = Object.freeze({
  assessments: Object.freeze([]),
  reviews: Object.freeze([]),
  founderLoans: Object.freeze([]),
  deferredTermination: null,
  runEnd: null,
});

export type BankEvent =
  | {
      readonly type: 'collateralToppedUp';
      readonly batchId: string;
      readonly required: Pence;
      readonly heldBefore: Pence;
      readonly amount: Pence;
      readonly postingId: string;
      readonly reasons: readonly CollateralReason[];
    }
  | {
      readonly type: 'bankReviewed';
      readonly period: number;
      readonly outcome: ReviewOutcome;
      readonly chargebacks: number;
      readonly settled: number;
      readonly ratioBps: number | null;
      readonly band: RatioBand;
      readonly fine: Pence;
      readonly postingId: string | null;
    }
  | { readonly type: 'founderLoanDrawn'; readonly amount: Pence; readonly postingId: string }
  | { readonly type: 'runEnded'; readonly cause: RunEndCause; readonly day: number; readonly minute: number };

/** The most links a run end keeps: the latest ones. */
export const MAX_CHAIN_LINKS = 20;

const bandRank = (band: RatioBand) => RATIO_BANDS.indexOf(band);

const higherBand = (a: RatioBand, b: RatioBand): RatioBand => (bandRank(a) >= bandRank(b) ? a : b);

/** The monitoring period business day `day` falls in. */
export function periodOfDay(day: number, bank: BankParams): MonitoringPeriod {
  if (!Number.isSafeInteger(day) || day < 1) throw new RangeError(`day must be a whole number from 1 (got ${day})`);
  return periodNumbered(Math.floor((day - 1) / bank.monitoringPeriodDays) + 1, bank);
}

export function periodNumbered(period: number, bank: BankParams): MonitoringPeriod {
  const days = bank.monitoringPeriodDays;
  return { period, fromDay: (period - 1) * days + 1, toDay: period * days };
}

/**
 * The band `chargebacks` over `settled` falls in: standard until enough chargebacks have arrived,
 * then early warning or excessive at or above each threshold. Compared exactly, not on the rounded
 * ratio. With nothing settled, enough chargebacks are excessive.
 */
export function ratioBand(chargebacks: number, settled: number, bank: BankParams): RatioBand {
  if (chargebacks < bank.minChargebacks) return 'standard';
  const atLeast = (bps: number) => chargebacks * BPS_PER_WHOLE >= bps * settled;
  if (atLeast(bank.excessiveBps)) return 'excessive';
  if (atLeast(bank.earlyWarningBps)) return 'earlyWarning';
  return 'standard';
}

/** Chargebacks received in the period over payments settled in it, counted from the records (R38, P11). */
export function periodRatio(state: GameState, period: MonitoringPeriod, params: Params): PeriodRatio {
  const inPeriod = (day: number) => day >= period.fromDay && day <= period.toDay;
  let chargebacks = 0;
  for (const c of state.disputes.items) if (inPeriod(c.arrivedDay)) chargebacks += 1;
  let settled = 0;
  for (const batch of state.settlement.batches) if (inPeriod(batch.day)) settled += batch.paymentIds.length;
  return {
    ...period,
    chargebacks,
    settled,
    ratioBps: settled === 0 ? null : mulDivHalfUp(chargebacks, BPS_PER_WHOLE, settled),
    applies: chargebacks >= params.bank.minChargebacks,
    band: ratioBand(chargebacks, settled, params.bank),
  };
}

/** This monitoring period's ratio so far. */
export function currentRatio(state: GameState, params: Params): PeriodRatio {
  return periodRatio(state, periodOfDay(state.clock.day, params.bank), params);
}

export function collateralHeld(state: GameState): Pence {
  return balance(state.ledger, 'collateral');
}

/** What the sponsor bank requires now, from the volume settled up to now and the ratio band (R37). */
export function collateralRequirement(state: GameState, params: Params): CollateralRequirement {
  const bank = params.bank;
  const toDay = state.clock.day;
  const fromDay = Math.max(1, toDay - bank.collateralVolumeDays + 1);
  let volume = 0;
  for (const batch of state.settlement.batches) {
    if (batch.day < fromDay || batch.day > toDay) continue;
    for (const line of batch.merchants) volume += line.gross;
  }
  const ratio = currentRatio(state, params).band;
  const last = state.bank.reviews[state.bank.reviews.length - 1];
  const reviewBand: RatioBand = last === undefined ? 'standard' : last.band;
  const band = higherBand(ratio, reviewBand);
  const bps = bank.collateralBps[band];
  const byVolume = applyBps(volume, bps);
  return { fromDay, toDay, volume, ratioBand: ratio, reviewBand, band, bps, byVolume, minimum: bank.collateralMinPence, required: Math.max(byVolume, bank.collateralMinPence) };
}

/** Why `now` is higher than the requirement at the last settlement. */
export function collateralReasons(previous: CollateralRequirement | undefined, now: CollateralRequirement): CollateralReason[] {
  if (previous === undefined) return [{ kind: 'first' }];
  const reasons: CollateralReason[] = [];
  if (bandRank(now.band) > bandRank(previous.band)) {
    reasons.push({ kind: 'band', from: previous.band, to: now.band, source: now.reviewBand === now.band && bandRank(now.reviewBand) > bandRank(now.ratioBand) ? 'review' : 'ratio' });
  }
  if (now.volume > previous.volume) reasons.push({ kind: 'volume', from: previous.volume, to: now.volume });
  return reasons;
}

/**
 * Sizes collateral at the settlement batch `batchId` just run, and takes any shortfall from cash
 * (R37). When cash cannot cover it, nothing is taken and the run ends.
 */
export function settleCollateral(state: GameState, batchId: string, at: { readonly day: number; readonly minute: number }, params: Params): { state: GameState; events: BankEvent[] } {
  const requirement = collateralRequirement(state, params);
  const heldBefore = collateralHeld(state);
  const topUp = Math.max(0, requirement.required - heldBefore);
  const previous = state.bank.assessments[state.bank.assessments.length - 1];
  const reasons = topUp > 0 ? collateralReasons(previous, requirement) : [];
  const memo = `Collateral top-up to the sponsor bank at ${batchId}`;
  const record = (postingId: string | null): CollateralAssessment => ({ ...requirement, ...at, batchId, heldBefore, topUp, postingId, reasons });
  if (topUp === 0) return { state: withBank(state, { assessments: [...state.bank.assessments, record(null)] }), events: [] };
  const covered = coverDebit(state, topUp, at, memo);
  state = covered.state;
  const cash = balance(state.ledger, 'cash');
  if (cash < topUp) {
    const recorded = withBank(state, { assessments: [...state.bank.assessments, record(null)] });
    return endRun(recorded, 'cashShortfall', at, { what: 'collateral', memo, amount: topUp, cashBefore: cash, postingId: null }, null);
  }
  const made = post(state.ledger, {
    ...at,
    memo,
    lines: [
      { account: 'collateral', amount: topUp },
      { account: 'cash', amount: -topUp },
    ],
  });
  const next = withBank({ ...state, ledger: made.ledger }, { assessments: [...state.bank.assessments, record(made.posting.id)] });
  return { state: next, events: [...covered.events, { type: 'collateralToppedUp', batchId, required: requirement.required, heldBefore, amount: topUp, postingId: made.posting.id, reasons }] };
}

/** The outcome of a period in `band` after `excessiveInARow` excessive periods, this one included. */
export function reviewOutcome(band: RatioBand, excessiveInARow: number, bank: BankParams): ReviewOutcome {
  if (band === 'standard') return 'pass';
  if (band === 'earlyWarning') return 'warning';
  return excessiveInARow >= bank.terminateAfterExcessive ? 'termination' : 'fine';
}

/**
 * At the cutoff of business day `day`: when it is the last day of a monitoring period, the sponsor
 * bank reviews the period (R39). A fine cash cannot cover, and termination, end the run.
 */
export function reviewPeriod(state: GameState, day: number, params: Params): { state: GameState; events: BankEvent[] } {
  const bank = params.bank;
  const period = periodOfDay(day, bank);
  if (period.toDay !== day) return { state, events: [] };
  const ratio = periodRatio(state, period, params);
  const last = state.bank.reviews[state.bank.reviews.length - 1];
  const excessiveInARow = ratio.band !== 'excessive' ? 0 : (last?.excessiveInARow ?? 0) + 1;
  const judged = reviewOutcome(ratio.band, excessiveInARow, bank);
  // Before the first hire a termination waits; after it, one still pending is carried out by the first review that is not a pass (R41).
  const hired = firstHireMade(state);
  const pending = state.bank.deferredTermination;
  const carriesOut = hired && pending !== null && judged !== 'pass' && judged !== 'termination';
  const outcome: ReviewOutcome = judged === 'termination' && !hired ? 'terminationDeferred' : carriesOut ? 'termination' : judged;
  const deferredFrom = carriesOut ? pending : null;
  const deferredTermination = outcome === 'pass' ? null : outcome === 'terminationDeferred' ? (pending ?? period.period) : pending;
  const minute = params.clock.cutoffMinute;
  const thresholds: ReviewThresholds = {
    earlyWarningBps: bank.earlyWarningBps,
    excessiveBps: bank.excessiveBps,
    minChargebacks: bank.minChargebacks,
    terminateAfterExcessive: bank.terminateAfterExcessive,
  };
  const fine = outcome === 'fine' ? bank.finePence : 0;
  const review = (finePostingId: string | null): BankReview => ({ ...ratio, day, minute, outcome, excessiveInARow, thresholds, fine, finePostingId, deferredFrom });
  state = withBank(state, { deferredTermination });
  const event = (r: BankReview): BankEvent => ({
    type: 'bankReviewed',
    period: r.period,
    outcome,
    chargebacks: r.chargebacks,
    settled: r.settled,
    ratioBps: r.ratioBps,
    band: r.band,
    fine,
    postingId: r.finePostingId,
  });
  const at = { day, minute };
  if (outcome === 'termination') {
    const r = review(null);
    const ended = endRun(withBank(state, { reviews: [...state.bank.reviews, r] }), 'terminated', at, null, r.period);
    return { state: ended.state, events: [event(r), ...ended.events] };
  }
  if (fine === 0) {
    const r = review(null);
    return { state: withBank(state, { reviews: [...state.bank.reviews, r] }), events: [event(r)] };
  }
  const memo = `Sponsor bank fine for monitoring period ${period.period}: chargeback ratio excessive`;
  const covered = coverDebit(state, fine, at, memo);
  state = covered.state;
  const cash = balance(state.ledger, 'cash');
  if (cash < fine) {
    const r = review(null);
    const ended = endRun(withBank(state, { reviews: [...state.bank.reviews, r] }), 'cashShortfall', at, { what: 'fine', memo, amount: fine, cashBefore: cash, postingId: null }, null);
    return { state: ended.state, events: [event(r), ...ended.events] };
  }
  const made = post(state.ledger, {
    ...at,
    memo,
    lines: [
      { account: 'fines', amount: fine },
      { account: 'cash', amount: -fine },
    ],
  });
  const r = review(made.posting.id);
  return { state: withBank({ ...state, ledger: made.ledger }, { reviews: [...state.bank.reviews, r] }), events: [...covered.events, event(r)] };
}

/**
 * One movement of cash: a posting, or a whole settlement batch. A batch nets every merchant's line
 * into one movement, as the network settles it in one go, so a merchant whose refunds exceed its
 * captures never counts as a debit cash cannot cover while the batch as a whole can be covered.
 */
interface CashMove {
  /** The posting's id; for a batch, its last line's. */
  readonly postingId: string;
  /** The posting's sequence number; for a batch, its last line's. */
  readonly seq: number;
  readonly day: number;
  readonly minute: number;
  readonly memo: string;
  /** What it did to cash: below 0 for a debit. */
  readonly change: Pence;
}

const cashChange = (posting: Posting): Pence => {
  let change = 0;
  for (const line of posting.lines) if (line.account === 'cash') change += line.amount;
  return change;
};

/** Every movement of cash in the ledger, oldest first, with each settlement batch as one. */
function cashMoves(state: GameState): CashMove[] {
  const batchOf = new Map<string, string>();
  for (const batch of state.settlement.batches) for (const line of batch.merchants) if (line.postingId !== null) batchOf.set(line.postingId, batch.id);
  const moves: CashMove[] = [];
  // The batch the last movement belongs to, and how many of its lines it nets.
  let open: string | undefined;
  let lines = 0;
  for (const posting of state.ledger.postings) {
    const change = cashChange(posting);
    const batchId = batchOf.get(posting.id);
    // A posting that does not touch cash (a reserve hold inside a batch) neither moves nor splits it.
    if (batchId === undefined && change === 0) continue;
    const move: CashMove = { postingId: posting.id, seq: posting.seq, day: posting.day, minute: posting.minute, memo: posting.memo, change };
    if (batchId !== undefined && batchId === open) {
      lines += 1;
      const last = moves[moves.length - 1];
      moves[moves.length - 1] = { ...move, memo: `Settlement ${batchId}: ${lines} merchant lines netted`, change: last.change + change };
      continue;
    }
    open = batchId;
    lines = 1;
    moves.push(move);
  }
  return moves;
}

/**
 * Ends the run when a debit posted since `before` took cash below zero: cash could not cover it.
 * Cash is checked after every movement, not only at the end of the step, so a debit that cash
 * cannot cover still ends the run when a later posting in the same step (a chargeback won at the
 * same open, say) brings cash back above zero. A settlement batch is one movement, its net. The
 * debit named is the first movement since `before` that took cash from zero or more to below zero.
 */
export function checkCash(before: GameState, after: GameState): { state: GameState; events: BankEvent[] } {
  if (after.bank.runEnd !== null || after === before) return { state: after, events: [] };
  if (!firstHireMade(after)) return coverShortfall(before, after);
  const firstNew = before.ledger.nextSeq;
  let cash = 0;
  // The last movement before `before` to cross below zero, should cash already have been below it.
  let earlier: { debit: UncoveredDebit; at: { day: number; minute: number } } | null = null;
  for (const move of cashMoves(after)) {
    if (cash >= 0 && cash + move.change < 0) {
      const debit: UncoveredDebit = { what: 'posting', memo: move.memo, amount: -move.change, cashBefore: cash, postingId: move.postingId };
      const at = { day: move.day, minute: move.minute };
      if (move.seq >= firstNew) return endRun(after, 'cashShortfall', at, debit, null);
      earlier = { debit, at };
    }
    cash += move.change;
  }
  if (cash < 0 && earlier !== null) return endRun(after, 'cashShortfall', earlier.at, earlier.debit, null);
  return { state: after, events: [] };
}

/**
 * Before the first hire: lends the company `amount` from the founder, at `at`, to cover `covers`
 * (R41). The loan is a posting from the founder loan account to cash, so it is on the books.
 */
export function drawFounderLoan(state: GameState, amount: Pence, at: { readonly day: number; readonly minute: number }, covers: string): { state: GameState; events: BankEvent[] } {
  if (firstHireMade(state)) throw new RangeError('the founder lends only before the first hire');
  const made = post(state.ledger, {
    ...at,
    memo: `Founder loan to cover ${covers}`,
    lines: [
      { account: 'cash', amount },
      { account: 'founderLoan', amount: -amount },
    ],
  });
  const loan: FounderLoan = { ...at, amount, postingId: made.posting.id, covers };
  return {
    state: withBank({ ...state, ledger: made.ledger }, { founderLoans: [...state.bank.founderLoans, loan] }),
    events: [{ type: 'founderLoanDrawn', amount, postingId: made.posting.id }],
  };
}

/** Before the first hire, lends what cash lacks to cover a debit of `amount`; otherwise changes nothing. */
function coverDebit(state: GameState, amount: Pence, at: { readonly day: number; readonly minute: number }, memo: string): { state: GameState; events: BankEvent[] } {
  const short = amount - balance(state.ledger, 'cash');
  if (short <= 0 || firstHireMade(state)) return { state, events: [] };
  return drawFounderLoan(state, short, at, `“${memo}”`);
}

/**
 * Before the first hire: when the postings since `before` left cash below zero, the founder lends the
 * difference, at the time of the first of them that took cash below zero, for that debit.
 */
function coverShortfall(before: GameState, after: GameState): { state: GameState; events: BankEvent[] } {
  const cash = balance(after.ledger, 'cash');
  if (cash >= 0) return { state: after, events: [] };
  let running = 0;
  let crossing: CashMove | undefined;
  for (const move of cashMoves(after)) {
    if (crossing === undefined && move.seq >= before.ledger.nextSeq && running >= 0 && running + move.change < 0) crossing = move;
    running += move.change;
  }
  // Cash below zero must have been taken there by a posting since `before`, as cash is never left below zero before the hire.
  const debit = crossing ?? cashMoves(after)[cashMoves(after).length - 1];
  return drawFounderLoan(after, -cash, { day: debit.day, minute: debit.minute }, `“${debit.memo}”`);
}

/** The run's end with the chain of events that led there. */
export function endRun(
  state: GameState,
  cause: RunEndCause,
  at: { readonly day: number; readonly minute: number },
  debit: UncoveredDebit | null,
  period: number | null,
): { state: GameState; events: BankEvent[] } {
  if (state.bank.runEnd !== null) throw new RangeError('the run has already ended');
  if (!firstHireMade(state)) throw new RangeError('the run cannot end before the first hire');
  const runEnd: RunEnd = { ...at, cause, debit, period, chain: runEndChain(state, cause, at, debit) };
  return { state: withBank(state, { runEnd }), events: [{ type: 'runEnded', cause, ...at }] };
}

/**
 * The chain of events that led to the end, oldest first, at most MAX_CHAIN_LINKS of the latest.
 * A cash shortfall: every debit from cash (a settlement batch by its net) and every review that was not a pass, from the start of
 * the previous business day, then the debit cash could not cover. Termination: the reviews of the
 * run of periods that were not a pass, ending with the one that terminated.
 */
export function runEndChain(state: GameState, cause: RunEndCause, at: { readonly day: number; readonly minute: number }, debit: UncoveredDebit | null): ChainLink[] {
  const reviewLink = (r: BankReview): ChainLink => ({ kind: 'review', period: r.period, day: r.day, minute: r.minute });
  if (cause === 'terminated') {
    const reviews = state.bank.reviews;
    let first = reviews.length;
    while (first > 0 && reviews[first - 1].outcome !== 'pass') first -= 1;
    return reviews.slice(first).map(reviewLink).slice(-MAX_CHAIN_LINKS);
  }
  const fromDay = Math.max(1, at.day - 1);
  const links: ChainLink[] = [];
  let cash = 0;
  for (const move of cashMoves(state)) {
    cash += move.change;
    if (move.day < fromDay || move.change >= 0) continue;
    links.push({ kind: 'posting', postingId: move.postingId, day: move.day, minute: move.minute, memo: move.memo, cashChange: move.change, cashAfter: cash });
  }
  // A review comes after the day's postings up to its cutoff; the fine it posts is its own link.
  for (const r of state.bank.reviews) {
    if (r.day < fromDay || r.outcome === 'pass') continue;
    const index = links.findIndex((l) => l.day > r.day || (l.day === r.day && l.minute > r.minute) || (l.kind === 'posting' && l.postingId === r.finePostingId));
    links.splice(index === -1 ? links.length : index, 0, reviewLink(r));
  }
  // A posted debit is already the last posting link; a refused one is added after.
  if (debit !== null && debit.postingId === null) links.push({ kind: 'uncovered', ...at, debit });
  return links.slice(-MAX_CHAIN_LINKS);
}

function withBank(state: GameState, change: Partial<BankState>): GameState {
  return { ...state, bank: { ...state.bank, ...change } };
}
