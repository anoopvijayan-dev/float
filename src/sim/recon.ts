// Reconciliation breaks (R34; a non-core system, R81). When settlement runs, the card network's
// settlement report for the batch is compared with the ledger, capture by capture. Most agree. At
// the parameter rates a capture breaks in one of three ways:
// - duplicate capture: the report shows it twice;
// - missing capture: the report does not show it at all;
// - amount mismatch: the report shows it for less than the ledger does.
// The difference between the report and the ledger is the break's amount.
//
// While a break is open, the payout of the merchant whose capture it is, from that batch, is held:
// it is not paid at its payout day, and the merchant loses satisfaction at each open it stays held
// (R43). The money stays in the merchant's unsettled funds, where chargebacks can still be recovered
// from it (R31). Resolving the break (the player, or the settlement and reconciliation analyst when
// they run the day's batch) corrects it with the network at no cost, and the payout is paid at the
// next open.
//
// A settlement analyst who slips runs the day's batch over the breaks still open instead of
// resolving them (R50): the payouts are released on the ledger's figure, and the difference the
// network's report shows can no longer be put right, so each break's amount is written off from cash
// to reconciliation losses.
//
// Breaks draw from their own seeded stream, so they never change any other draw (R20). With the
// system switched off by build flag no break is drawn, and any still open are resolved so no payout
// stays held.

import type { Params } from '../params/params.ts';
import { minuteOfDay } from './clock.ts';
import type { Holder } from './disputes.ts';
import { post } from './ledger.ts';
import type { Merchant } from './merchants.ts';
import { applyBps, type Pence } from './money.ts';
import type { Payment } from './payments.ts';
import { createRng, nextBelow, nextIntBetween, type RngState } from './rng.ts';
import type { GameState } from './state.ts';

export const BREAK_KINDS = ['duplicate', 'missing', 'mismatch'] as const;

export type BreakKind = (typeof BREAK_KINDS)[number];

/** Who closed a break: the player, a staff member, or nobody because the build switched breaks off. */
export type BreakCloser = Holder | 'flagOff';

export interface BreakClosed {
  readonly day: number;
  readonly minute: number;
  readonly by: BreakCloser;
  /** The posting that wrote the amount off, for a break paid over; null for one resolved. */
  readonly postingId: string | null;
}

export interface ReconBreak {
  readonly id: string;
  readonly batchId: string;
  readonly merchantId: string;
  readonly paymentId: string;
  readonly kind: BreakKind;
  /** The capture as the ledger has it. */
  readonly ledgerAmount: Pence;
  /** What the network's report shows for it: twice the capture, nothing, or less than the capture. */
  readonly reportAmount: Pence;
  /** When the batch found it. */
  readonly day: number;
  readonly minute: number;
  readonly status: 'open' | 'resolved' | 'paidOver';
  readonly closed: BreakClosed | null;
}

export interface ReconState {
  readonly rng: RngState;
  /** False when the build switched reconciliation breaks off: no report disagrees with the ledger. */
  readonly enabled: boolean;
  /** Every break found, oldest first. */
  readonly breaks: readonly ReconBreak[];
  readonly nextId: number;
}

export type ReconEvent =
  | { readonly type: 'breakFound'; readonly breakId: string; readonly batchId: string; readonly merchantId: string; readonly paymentId: string; readonly kind: BreakKind; readonly amount: Pence }
  | { readonly type: 'breakResolved'; readonly breakId: string; readonly merchantId: string; readonly by: BreakCloser }
  | { readonly type: 'breakPaidOver'; readonly breakId: string; readonly merchantId: string; readonly paymentId: string; readonly by: Holder; readonly amount: Pence; readonly postingId: string };

const reconRng = (seed: number) => createRng((seed ^ 0x510e527f) >>> 0);

export function createRecon(seed: number, enabled: boolean): ReconState {
  return { rng: reconRng(seed), enabled, breaks: [], nextId: 1 };
}

/**
 * The game's reconciliation. A game saved before reconciliation breaks existed has none: it is off
 * until the build's flag switches it on (`setReconEnabled`), with no break found yet. Always the same
 * for the same game, so a game saved and continued plays as one never saved (P7).
 */
export function reconOf(state: GameState): ReconState {
  return state.recon ?? { rng: reconRng(state.seed), enabled: false, breaks: [], nextId: 1 };
}

/** The difference between the network's report and the ledger: what the break is about. */
export function breakAmount(b: Pick<ReconBreak, 'ledgerAmount' | 'reportAmount'>): Pence {
  return Math.abs(b.reportAmount - b.ledgerAmount);
}

/** Breaks still open, oldest first. */
export function openBreaks(state: GameState): ReconBreak[] {
  return reconOf(state).breaks.filter((b) => b.status === 'open');
}

/** Whether an open break holds merchant `merchantId`'s payout from batch `batchId`. */
export function payoutHeld(state: GameState, batchId: string, merchantId: string): boolean {
  return reconOf(state).breaks.some((b) => b.status === 'open' && b.batchId === batchId && b.merchantId === merchantId);
}

/** What the network's report shows for a capture of `amount` broken this way. */
function reportFor(kind: BreakKind, amount: Pence, short: Pence): Pence {
  switch (kind) {
    case 'duplicate':
      return amount * 2;
    case 'missing':
      return 0;
    case 'mismatch':
      return amount - short;
  }
}

/**
 * Compares the network's report for batch `batchId` with the ledger: each capture of a merchant
 * that has not failed may break, at the parameter rates. One draw a capture picks whether and how it
 * breaks; an amount mismatch draws how short the report is. Nothing is drawn while breaks are off.
 */
export function findBreaks(state: GameState, batchId: string, captures: readonly Payment[], params: Params): { state: GameState; events: ReconEvent[] } {
  const recon = reconOf(state);
  if (!recon.enabled || captures.length === 0) return { state, events: [] };
  const r = params.recon;
  const failed = new Set(state.merchants.filter((m: Merchant) => m.status === 'failed').map((m) => m.id));
  const at = { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) };
  const events: ReconEvent[] = [];
  const found: ReconBreak[] = [];
  let rng = recon.rng;
  let nextId = recon.nextId;
  for (const p of captures) {
    if (failed.has(p.merchantId)) continue;
    const draw = nextBelow(rng, 10_000);
    rng = draw.rng;
    const amount = p.signals.amount;
    let kind: BreakKind | null = null;
    if (draw.value < r.duplicateBps) kind = 'duplicate';
    else if (draw.value < r.duplicateBps + r.missingBps) kind = 'missing';
    else if (draw.value < r.duplicateBps + r.missingBps + r.mismatchBps) kind = 'mismatch';
    if (kind === null) continue;
    let short = 0;
    if (kind === 'mismatch') {
      const share = nextIntBetween(rng, r.mismatchShare.minBps, r.mismatchShare.maxBps);
      rng = share.rng;
      // Short by at least a penny, and never the whole capture: that would be a missing capture.
      short = Math.min(amount - 1, Math.max(1, applyBps(amount, share.value)));
      if (short < 1) continue;
    }
    const b: ReconBreak = {
      id: `break-${nextId}`,
      batchId,
      merchantId: p.merchantId,
      paymentId: p.id,
      kind,
      ledgerAmount: amount,
      reportAmount: reportFor(kind, amount, short),
      ...at,
      status: 'open',
      closed: null,
    };
    nextId += 1;
    found.push(b);
    events.push({ type: 'breakFound', breakId: b.id, batchId, merchantId: b.merchantId, paymentId: b.paymentId, kind, amount: breakAmount(b) });
  }
  return { state: { ...state, recon: { ...recon, rng, nextId, breaks: [...recon.breaks, ...found] } }, events };
}

/** Why the break cannot be resolved now, or null when it can. */
export function breakError(state: GameState, breakId: unknown): string | null {
  if (typeof breakId !== 'string') return 'break id must be text';
  const b = reconOf(state).breaks.find((x) => x.id === breakId);
  if (b === undefined) return `no break ${breakId.slice(0, 32)}`;
  if (b.status !== 'open') return `break ${b.id} is already ${b.status === 'resolved' ? 'resolved' : 'paid over'}`;
  return null;
}

function closeBreaks(state: GameState, ids: ReadonlySet<string>, status: 'resolved' | 'paidOver', closed: (b: ReconBreak) => BreakClosed): GameState {
  const recon = reconOf(state);
  return { ...state, recon: { ...recon, breaks: recon.breaks.map((b) => (ids.has(b.id) ? { ...b, status, closed: closed(b) } : b)) } };
}

/**
 * Resolves the open breaks `ids` (every open one when not given) in `by`'s name: corrected with the
 * network, at no cost. A payout they held is paid at the next open.
 */
export function resolveBreaks(state: GameState, by: BreakCloser, params: Params, ids?: readonly string[]): { state: GameState; events: ReconEvent[] } {
  const chosen = openBreaks(state).filter((b) => ids === undefined || ids.includes(b.id));
  if (chosen.length === 0) return { state, events: [] };
  const at = { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) };
  const next = closeBreaks(state, new Set(chosen.map((b) => b.id)), 'resolved', () => ({ ...at, by, postingId: null }));
  return { state: next, events: chosen.map((b) => ({ type: 'breakResolved', breakId: b.id, merchantId: b.merchantId, by })) };
}

/**
 * Pays over every open break in `by`'s name (a settlement analyst's slip, R50): each is closed
 * unresolved, its payout released, and its amount written off from cash to reconciliation losses.
 */
export function payOverBreaks(state: GameState, by: Holder, params: Params): { state: GameState; events: ReconEvent[] } {
  const open = openBreaks(state);
  if (open.length === 0) return { state, events: [] };
  const at = { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) };
  const events: ReconEvent[] = [];
  const postings = new Map<string, string>();
  let ledger = state.ledger;
  for (const b of open) {
    const amount = breakAmount(b);
    const merchant = state.merchants.find((m) => m.id === b.merchantId);
    const made = post(ledger, {
      ...at,
      memo: `Reconciliation ${b.id} paid over: ${BREAK_WORDS[b.kind]} on ${b.paymentId}${merchant === undefined ? '' : ` for ${merchant.name}`}, written off`,
      lines: [
        { account: 'reconciliationLosses', amount },
        { account: 'cash', amount: -amount },
      ],
    });
    ledger = made.ledger;
    postings.set(b.id, made.posting.id);
    events.push({ type: 'breakPaidOver', breakId: b.id, merchantId: b.merchantId, paymentId: b.paymentId, by, amount, postingId: made.posting.id });
  }
  const next = closeBreaks({ ...state, ledger }, new Set(postings.keys()), 'paidOver', (b) => ({ ...at, by, postingId: postings.get(b.id) ?? null }));
  return { state: next, events };
}

/** Each kind in words, lower case for the middle of a sentence. */
export const BREAK_WORDS: { readonly [K in BreakKind]: string } = Object.freeze({ duplicate: 'duplicate capture', missing: 'missing capture', mismatch: 'amount mismatch' });

/**
 * Switches reconciliation breaks on or off, as the build's flag says (R81). Switched off, every
 * open break is resolved at once, so no payout stays held for a panel the build does not show.
 */
export function setReconEnabled(state: GameState, enabled: boolean, params: Params): { state: GameState; events: ReconEvent[] } {
  const recon = reconOf(state);
  if (recon.enabled === enabled) return { state, events: [] };
  const switched: GameState = { ...state, recon: { ...recon, enabled } };
  return enabled ? { state: switched, events: [] } : resolveBreaks(switched, 'flagOff', params);
}

/** Every way the reconciliation parameters break reconciliation; empty when they are sound. */
export function reconParamsErrors(params: Pick<Params, 'recon'>): string[] {
  const r = params.recon;
  const errors: string[] = [];
  const whole = (n: number, from: number) => Number.isSafeInteger(n) && n >= from;
  const bps = (n: number) => whole(n, 0) && n <= 10_000;
  if (!bps(r.duplicateBps) || !bps(r.missingBps) || !bps(r.mismatchBps) || r.duplicateBps + r.missingBps + r.mismatchBps > 10_000) {
    errors.push('duplicateBps, missingBps and mismatchBps must each be from 0 to 10000 basis points, and together at most 10000');
  }
  const share = r.mismatchShare;
  if (!whole(share.minBps, 1) || !whole(share.maxBps, share.minBps) || share.maxBps >= 10_000) errors.push('mismatchShare must run from at least 1 to below 10000 basis points, min no more than max');
  if (!whole(r.heldPayoutPenalty, 0)) errors.push('heldPayoutPenalty must be a whole number, 0 or more');
  return errors;
}
