// Pre-arbitration (R29; a non-core system, R81). When a fight is won, the issuer contests it again
// at the parameter rate: a pre-arbitration case opens on the chargeback at that open, with its own
// response deadline and a larger fee at stake. No money moves when it opens; the amount the win
// returned stays in your cash until the case is decided.
//
// Before its deadline's cutoff the player or a disputes analyst accepts it or fights it once more,
// with evidence from what the merchant can supply, and that outcome is final:
// - accepted: the disputed amount leaves your cash again, with no fee;
// - fought: the result comes some business days later. The issuer has already answered this
//   evidence once, so the same evidence wins only a share of what it won the first fight with. A win
//   ends it with nothing more to pay; a loss takes the amount and the larger pre-arbitration fee;
// - unanswered at its deadline's cutoff: lost by default, recorded against who held it (R30), and
//   charged as a lost fight is, the amount and the fee.
// What a lost case costs is recovered by the waterfall (R31), as a lost chargeback's is: the
// merchant's unsettled funds first, then its reserve, and only the rest from your cash. A won
// chargeback has no recovery of its own, so the case's recovery is the chargeback's.
//
// Cases draw from their own seeded stream, so they never change any other draw (R20). With the
// system switched off by build flag no case opens, and any still open or being fought are withdrawn:
// the first win stands and nothing more is paid.

import { BPS_PER_WHOLE, type Pence } from './money.ts';
import type { DisputeParams, EvidenceKind, Params, PrearbParams } from '../params/params.ts';
import { minuteOfDay } from './clock.ts';
import { LOST_BY_DEFAULT_TEXT, parseEvidence, recoverLoss, REASON_LABELS, replaceChargeback, winChanceBps, type Chargeback, type ChargebackResponse, type Holder } from './disputes.ts';
import { post, type PostingLine } from './ledger.ts';
import { chanceBps, createRng, nextIntBetween, type RngState } from './rng.ts';
import type { GameState } from './state.ts';

export type PrearbStatus = 'open' | 'fighting' | 'accepted' | 'won' | 'lost' | 'lostByDefault' | 'withdrawn';

export interface PrearbOutcome {
  readonly result: 'accepted' | 'won' | 'lost' | 'lostByDefault' | 'withdrawn';
  readonly day: number;
  readonly minute: number;
  readonly text: string;
  /** Who held the case when it was decided. */
  readonly heldBy: Holder;
  /** What left your cash when it was lost: the amount, and the fee unless it was accepted; 0 otherwise. */
  readonly charged: Pence;
  /** The posting that took `charged` from cash, or null when nothing was charged. */
  readonly postingId: string | null;
}

export interface PrearbCase {
  readonly id: string;
  /** It opens at the open of the day the fight was won. */
  readonly openedDay: number;
  /** Responses are taken until this business day's cutoff (R29, R30). */
  readonly deadlineDay: number;
  /** The disputed amount, the same as the chargeback's. */
  readonly amount: Pence;
  /** The larger fee at stake: charged with the amount when the case is fought and lost, or lost by default. */
  readonly fee: Pence;
  readonly heldBy: Holder;
  readonly status: PrearbStatus;
  readonly response: ChargebackResponse | null;
  readonly outcome: PrearbOutcome | null;
}

export interface PrearbState {
  readonly rng: RngState;
  /** False when the build switched pre-arbitration off: no issuer contests a won fight. */
  readonly enabled: boolean;
  readonly nextSeq: number;
}

export type PrearbEvent =
  | { readonly type: 'prearbOpened'; readonly caseId: string; readonly chargebackId: string; readonly merchantId: string; readonly amount: Pence; readonly fee: Pence; readonly deadlineDay: number }
  | { readonly type: 'prearbAccepted'; readonly caseId: string; readonly chargebackId: string; readonly by: Holder }
  | { readonly type: 'prearbFought'; readonly caseId: string; readonly chargebackId: string; readonly by: Holder; readonly evidence: readonly EvidenceKind[]; readonly winBps: number; readonly resolveDay: number }
  | { readonly type: 'prearbWon'; readonly caseId: string; readonly chargebackId: string }
  | { readonly type: 'prearbLost'; readonly caseId: string; readonly chargebackId: string }
  | { readonly type: 'prearbLostByDefault'; readonly caseId: string; readonly chargebackId: string; readonly heldBy: Holder; readonly deadlineDay: number }
  | { readonly type: 'prearbWithdrawn'; readonly caseId: string; readonly chargebackId: string }
  | {
      readonly type: 'prearbRecovered';
      readonly caseId: string;
      readonly chargebackId: string;
      readonly merchantId: string;
      /** What the loss took from cash first: the amount, and the fee unless accepted. */
      readonly total: Pence;
      readonly fromUnsettled: Pence;
      readonly fromReserve: Pence;
      readonly fromCash: Pence;
      /** The posting that took `total` from cash, and the one that took the merchant's part back (null when it gave nothing). */
      readonly debitPostingId: string;
      readonly postingId: string | null;
    };

const prearbRng = (seed: number) => createRng((seed ^ 0x9b05688c) >>> 0);

export function createPrearb(seed: number, enabled: boolean): PrearbState {
  return { rng: prearbRng(seed), enabled, nextSeq: 1 };
}

/**
 * The game's pre-arbitration. A game saved before pre-arbitration existed has none: it is off until
 * the build's flag switches it on (`setPrearbEnabled`). Always the same for the same game, so a game
 * saved and continued plays as one never saved (P7).
 */
export function prearbOf(state: GameState): PrearbState {
  return state.prearb ?? { rng: prearbRng(state.seed), enabled: false, nextSeq: 1 };
}

/** A pre-arbitration fight's win chance: the share `winShareBps` of what the same evidence wins a first fight, rounded down. */
export function prearbWinBps(reason: Chargeback['reason'], evidence: readonly EvidenceKind[], params: { readonly disputes: DisputeParams; readonly prearb: PrearbParams }): number {
  return Math.floor((winChanceBps(reason, evidence, params.disputes) * params.prearb.winShareBps) / BPS_PER_WHOLE);
}

/**
 * Whether fighting a case with a win chance of `winBps` costs less on average than accepting it:
 * a loss costs the amount and the fee, an acceptance the amount alone.
 */
export function prearbWorthFighting(c: Pick<PrearbCase, 'amount' | 'fee'>, winBps: number): boolean {
  return (BPS_PER_WHOLE - winBps) * (c.amount + c.fee) < BPS_PER_WHOLE * c.amount;
}

/** Every chargeback with a pre-arbitration case, oldest first. */
export function prearbChargebacks(state: GameState): Chargeback[] {
  return state.disputes.items.filter((c) => c.prearb !== undefined);
}

/** The chargebacks whose pre-arbitration case waits for a response, oldest first. */
export function prearbQueue(state: GameState): Chargeback[] {
  return state.disputes.items.filter((c) => c.prearb?.status === 'open');
}

/** The chargeback whose pre-arbitration case is `caseId`, if there is one. */
export function findPrearb(state: GameState, caseId: string): Chargeback | undefined {
  return state.disputes.items.find((c) => c.prearb?.id === caseId);
}

function caseOf(state: GameState, caseId: string): { chargeback: Chargeback; prearb: PrearbCase } {
  const chargeback = findPrearb(state, caseId);
  if (chargeback === undefined) throw new RangeError(`no pre-arbitration case ${caseId}`);
  return { chargeback, prearb: chargeback.prearb as PrearbCase };
}

/** Case ids are `pa-` and a sequence number; a longer id is refused before it is echoed back. */
export const MAX_CASE_ID_LENGTH = 32;

/** Why this pre-arbitration case cannot be responded to now, or null when it can. */
export function prearbError(state: GameState, caseId: unknown): string | null {
  if (typeof caseId !== 'string') return 'case id must be text';
  if (caseId.length === 0 || caseId.length > MAX_CASE_ID_LENGTH) return `case id must be 1 to ${MAX_CASE_ID_LENGTH} characters`;
  const chargeback = findPrearb(state, caseId);
  if (chargeback === undefined) return `no pre-arbitration case ${caseId}`;
  const c = chargeback.prearb as PrearbCase;
  if (c.status !== 'open') return `pre-arbitration case ${caseId} has already been responded to`;
  if (state.clock.day > c.deadlineDay) return `pre-arbitration case ${caseId}'s deadline has passed`;
  return null;
}

const withCase = (state: GameState, chargeback: Chargeback, prearb: PrearbCase): GameState => replaceChargeback(state, { ...chargeback, prearb });

/**
 * At the open of business day `day`, the issuer may contest each fight just won (`wonIds`, in the
 * order they were won), at the parameter rate: each contested one opens a case with its own deadline
 * and the larger fee at stake. Nothing is drawn while pre-arbitration is off.
 */
export function contestWins(state: GameState, wonIds: readonly string[], day: number, params: Params): { state: GameState; events: PrearbEvent[] } {
  const pre = prearbOf(state);
  if (!pre.enabled || wonIds.length === 0) return { state, events: [] };
  const events: PrearbEvent[] = [];
  let { rng, nextSeq } = pre;
  let next = state;
  for (const id of wonIds) {
    const chargeback = next.disputes.items.find((c) => c.id === id);
    if (chargeback === undefined || chargeback.status !== 'won' || chargeback.prearb !== undefined) throw new RangeError(`chargeback ${id} is not a fight just won`);
    const draw = chanceBps(rng, params.prearb.contestBps);
    rng = draw.rng;
    if (!draw.value) continue;
    const prearb: PrearbCase = {
      id: `pa-${nextSeq}`,
      openedDay: day,
      deadlineDay: day + params.prearb.responseDays,
      amount: chargeback.amount,
      fee: params.prearb.feePence,
      heldBy: 'player',
      status: 'open',
      response: null,
      outcome: null,
    };
    nextSeq += 1;
    next = withCase(next, chargeback, prearb);
    events.push({ type: 'prearbOpened', caseId: prearb.id, chargebackId: id, merchantId: chargeback.merchantId, amount: prearb.amount, fee: prearb.fee, deadlineDay: prearb.deadlineDay });
  }
  return { state: { ...next, prearb: { ...pre, rng, nextSeq } }, events };
}

/**
 * Charges a lost case: the amount, and the fee unless it was accepted, leave cash, then the
 * waterfall recovers what it can from the merchant (R31).
 */
function chargeLoss(state: GameState, chargebackId: string, at: { readonly day: number; readonly minute: number }, params: Params, events: PrearbEvent[]): GameState {
  const chargeback = state.disputes.items.find((c) => c.id === chargebackId) as Chargeback;
  const c = chargeback.prearb as PrearbCase;
  const outcome = c.outcome as PrearbOutcome;
  const fee = outcome.result === 'accepted' ? 0 : c.fee;
  const merchant = state.merchants.find((m) => m.id === chargeback.merchantId)?.name ?? chargeback.merchantId;
  const how = outcome.result === 'accepted' ? 'accepted: the amount, no fee' : `${outcome.result === 'lost' ? 'lost' : 'lost by default'}: the amount and the pre-arbitration fee`;
  const lines: PostingLine[] = [
    { account: 'chargebackLosses', amount: c.amount },
    { account: 'chargebackFees', amount: fee },
    { account: 'cash', amount: -(c.amount + fee) },
  ];
  const made = post(state.ledger, {
    ...at,
    memo: `Pre-arbitration ${c.id} on ${chargeback.id} for ${merchant} (${REASON_LABELS[chargeback.reason]}) ${how}`,
    lines: lines.filter((l) => l.amount !== 0),
  });
  const charged: PrearbCase = { ...c, outcome: { ...outcome, charged: c.amount + fee, postingId: made.posting.id } };
  const debited = withCase({ ...state, ledger: made.ledger }, chargeback, charged);
  const memo = `Recovery of pre-arbitration ${c.id} on ${chargeback.id} from ${merchant}: unsettled funds, then reserve`;
  const recovered = recoverLoss(debited, { ...chargeback, prearb: charged }, c.amount, fee, at, memo, params);
  const r = recovered.recovery;
  events.push({
    type: 'prearbRecovered',
    caseId: c.id,
    chargebackId: chargeback.id,
    merchantId: chargeback.merchantId,
    total: r.total,
    fromUnsettled: r.fromUnsettled,
    fromReserve: r.fromReserve,
    fromCash: r.fromCash,
    debitPostingId: made.posting.id,
    postingId: r.postingId,
  });
  return recovered.state;
}

/** Accepts a case for `by`, who holds it from then on: the amount leaves cash again, with no fee, and is recovered (R31). Check `prearbError` first. */
export function acceptPrearb(state: GameState, caseId: string, params: Params, by: Holder = 'player'): { state: GameState; events: PrearbEvent[] } {
  const error = prearbError(state, caseId);
  if (error !== null) throw new RangeError(error);
  const { chargeback, prearb } = caseOf(state, caseId);
  const at = { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) };
  const accepted: PrearbCase = {
    ...prearb,
    heldBy: by,
    status: 'accepted',
    response: { action: 'accept', by, ...at, evidence: [], winBps: 0, resolveDay: null },
    outcome: { result: 'accepted', ...at, text: 'accepted', heldBy: by, charged: 0, postingId: null },
  };
  const events: PrearbEvent[] = [{ type: 'prearbAccepted', caseId, chargebackId: chargeback.id, by }];
  return { state: chargeLoss(withCase(state, chargeback, accepted), chargeback.id, at, params, events), events };
}

/**
 * Fights a case for `by`, who holds it from then on, with evidence from what the merchant can supply.
 * Check `prearbError` and `parseEvidence` first. A staff member fights with whatever the merchant
 * has, which can be nothing.
 */
export function fightPrearb(state: GameState, caseId: string, evidence: readonly EvidenceKind[], params: Params, by: Holder = 'player'): { state: GameState; events: PrearbEvent[] } {
  const error = prearbError(state, caseId);
  if (error !== null) throw new RangeError(error);
  const { chargeback, prearb } = caseOf(state, caseId);
  const chosen = by !== 'player' && evidence.length === 0 ? [] : parseEvidence(evidence, chargeback);
  if (typeof chosen === 'string') throw new RangeError(chosen);
  const pre = prearbOf(state);
  const delay = nextIntBetween(pre.rng, params.prearb.resolveDays.min, params.prearb.resolveDays.max);
  const day = state.clock.day;
  const winBps = prearbWinBps(chargeback.reason, chosen, params);
  const resolveDay = day + delay.value;
  const fought: PrearbCase = { ...prearb, heldBy: by, status: 'fighting', response: { action: 'fight', by, day, minute: minuteOfDay(state.clock, params.clock), evidence: chosen, winBps, resolveDay } };
  const next = withCase({ ...state, prearb: { ...pre, rng: delay.rng } }, chargeback, fought);
  return { state: next, events: [{ type: 'prearbFought', caseId, chargebackId: chargeback.id, by, evidence: chosen, winBps, resolveDay }] };
}

/** At the open of business day `day`, every case fight due resolves, for good: a win ends it, a loss charges the amount and the fee. */
export function resolvePrearbFights(state: GameState, day: number, params: Params): { state: GameState; events: PrearbEvent[] } {
  const due = state.disputes.items.filter((c) => c.prearb?.status === 'fighting' && (c.prearb.response?.resolveDay ?? Infinity) <= day);
  if (due.length === 0) return { state, events: [] };
  const events: PrearbEvent[] = [];
  const minute = params.clock.openMinute;
  const pre = prearbOf(state);
  let rng = pre.rng;
  let next: GameState = state;
  const lost: string[] = [];
  for (const chargeback of due) {
    const c = chargeback.prearb as PrearbCase;
    const draw = chanceBps(rng, (c.response as ChargebackResponse).winBps);
    rng = draw.rng;
    const won = draw.value;
    const decided: PrearbCase = { ...c, status: won ? 'won' : 'lost', outcome: { result: won ? 'won' : 'lost', day, minute, text: won ? 'won' : 'lost', heldBy: c.heldBy, charged: 0, postingId: null } };
    next = withCase(next, chargeback, decided);
    events.push({ type: won ? 'prearbWon' : 'prearbLost', caseId: c.id, chargebackId: chargeback.id });
    if (!won) lost.push(chargeback.id);
  }
  next = { ...next, prearb: { ...prearbOf(next), rng } };
  for (const id of lost) next = chargeLoss(next, id, { day, minute }, params, events);
  return { state: next, events };
}

/** At the cutoff of business day `day`, every case still open at its deadline is lost by default (R30), and charged as a lost fight is. */
export function endPrearbDay(state: GameState, day: number, params: Params): { state: GameState; events: PrearbEvent[] } {
  const due = state.disputes.items.filter((c) => c.prearb?.status === 'open' && c.prearb.deadlineDay <= day);
  if (due.length === 0) return { state, events: [] };
  const events: PrearbEvent[] = [];
  const minute = params.clock.cutoffMinute;
  let next = state;
  for (const chargeback of due) {
    const c = chargeback.prearb as PrearbCase;
    const lost: PrearbCase = { ...c, status: 'lostByDefault', outcome: { result: 'lostByDefault', day, minute, text: LOST_BY_DEFAULT_TEXT, heldBy: c.heldBy, charged: 0, postingId: null } };
    next = withCase(next, chargeback, lost);
    events.push({ type: 'prearbLostByDefault', caseId: c.id, chargebackId: chargeback.id, heldBy: c.heldBy, deadlineDay: c.deadlineDay });
  }
  for (const chargeback of due) next = chargeLoss(next, chargeback.id, { day, minute }, params, events);
  return { state: next, events };
}

/**
 * Switches pre-arbitration on or off, as the build's flag says (R81). Switched off, every case still
 * open or being fought is withdrawn: the first win stands and nothing more is paid.
 */
export function setPrearbEnabled(state: GameState, enabled: boolean, params: Params): { state: GameState; events: PrearbEvent[] } {
  const pre = prearbOf(state);
  if (pre.enabled === enabled) return { state, events: [] };
  let next: GameState = { ...state, prearb: { ...pre, enabled } };
  if (enabled) return { state: next, events: [] };
  const events: PrearbEvent[] = [];
  const at = { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) };
  for (const chargeback of state.disputes.items) {
    const c = chargeback.prearb;
    if (c === undefined || (c.status !== 'open' && c.status !== 'fighting')) continue;
    next = withCase(next, chargeback, { ...c, status: 'withdrawn', outcome: { result: 'withdrawn', ...at, text: 'withdrawn: pre-arbitration is switched off', heldBy: c.heldBy, charged: 0, postingId: null } });
    events.push({ type: 'prearbWithdrawn', caseId: c.id, chargebackId: chargeback.id });
  }
  return { state: next, events };
}

/** Every way the pre-arbitration parameters break pre-arbitration; empty when they are sound. */
export function prearbParamsErrors(params: Pick<Params, 'prearb' | 'payments'>): string[] {
  const p = params.prearb;
  const errors: string[] = [];
  const whole = (n: number, from: number) => Number.isSafeInteger(n) && n >= from;
  const bps = (n: number) => whole(n, 0) && n <= BPS_PER_WHOLE;
  if (!bps(p.contestBps)) errors.push('contestBps must be from 0 to 10000 basis points');
  if (!bps(p.winShareBps)) errors.push('winShareBps must be from 0 to 10000 basis points');
  if (!whole(p.responseDays, 0)) errors.push('responseDays must be a whole number, 0 or more');
  if (!whole(p.feePence, 0) || p.feePence <= params.payments.chargebackFeePence) errors.push('feePence must be whole pence, larger than the chargeback fee');
  if (!whole(p.resolveDays.min, 1) || !whole(p.resolveDays.max, p.resolveDays.min)) errors.push('resolveDays must be whole days from 1, with min <= max');
  return errors;
}
