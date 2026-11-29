// The heads-up display shown during play (R13, R17): the day and time, the settlement cutoff and
// the next evidence deadline, cash, the total reserve held, collateral required against collateral
// held, and this monitoring period's chargeback ratio against the sponsor bank's thresholds. Every
// figure is worked out from the ledger and the game's records each time it is drawn (R19), never
// kept on the side. Below the list, the sponsor bank's latest word: a review or a collateral top-up,
// explained with its figures (R37, R39).

import type { Params, RatioBand } from '../params/params.ts';
import { collateralHeld, collateralRequirement, currentRatio, type BankReview, type CollateralAssessment, type CollateralReason, type PeriodRatio } from '../sim/bank.ts';
import { minuteOfDay } from '../sim/clock.ts';
import { disputesQueue } from '../sim/disputes.ts';
import { balance } from '../sim/ledger.ts';
import { reserveHeld } from '../sim/reserves.ts';
import type { GameState } from '../sim/state.ts';
import { formatClockTime, formatGameTime, formatMoney, formatPercent } from './format.ts';

export interface HudModel {
  readonly time: string;
  readonly cutoff: string;
  readonly deadline: string;
  readonly cash: string;
  readonly reserve: string;
  readonly collateral: string;
  readonly ratio: string;
  readonly thresholds: string;
}

export const BAND_LABELS: Readonly<Record<RatioBand, string>> = Object.freeze({ standard: 'below both thresholds', earlyWarning: 'early warning', excessive: 'excessive' });

/** A band as the rate collateral is sized at. */
const RATE_LABELS: Readonly<Record<RatioBand, string>> = Object.freeze({ standard: 'standard', earlyWarning: 'early-warning', excessive: 'excessive' });

const plural = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;

const days = (from: number, to: number) => (from === to ? `day ${from}` : `days ${from}–${to}`);

/** "1.25% · 3 chargebacks / 240 settled · period 2, days 4–6". */
export function ratioText(r: PeriodRatio): string {
  const shown = r.ratioBps === null ? 'No payments settled yet' : formatPercent(r.ratioBps);
  return `${shown} · ${plural(r.chargebacks, 'chargeback')} / ${r.settled.toLocaleString('en-GB')} settled · period ${r.period}, ${days(r.fromDay, r.toDay)}`;
}

/** The sponsor bank's thresholds and where this period's ratio stands against them. */
export function thresholdsText(r: PeriodRatio, params: Params): string {
  const bank = params.bank;
  const limits = `Early warning ${formatPercent(bank.earlyWarningBps)} · excessive ${formatPercent(bank.excessiveBps)} · from ${plural(bank.minChargebacks, 'chargeback')}`;
  const now = r.applies ? `now ${BAND_LABELS[r.band]}` : `not applied yet (${r.chargebacks} of ${bank.minChargebacks})`;
  return `${limits}: ${now}`;
}

export function hudModel(state: GameState, params: Params): HudModel {
  const minute = minuteOfDay(state.clock, params.clock);
  const left = params.clock.cutoffMinute - minute;
  const open = disputesQueue(state);
  let deadline = 'No evidence deadlines';
  if (open.length > 0) {
    const first = open.reduce((a, b) => (b.deadlineDay < a.deadlineDay ? b : a));
    deadline = `Evidence for ${first.id}: ${formatGameTime(first.deadlineDay, params.clock.cutoffMinute)}`;
  }
  const reserve = state.merchants.reduce((sum, m) => sum + reserveHeld(state.ledger, m.id), 0);
  const required = collateralRequirement(state, params).required;
  const held = collateralHeld(state);
  const short = required > held ? ` · ${formatMoney(required - held)} more taken from cash at the next settlement` : '';
  const ratio = currentRatio(state, params);
  return {
    time: formatGameTime(state.clock.day, minute),
    cutoff: `${formatClockTime(params.clock.cutoffMinute)} (in ${Math.floor(left / 60)}h ${String(left % 60).padStart(2, '0')}m)`,
    deadline,
    cash: formatMoney(balance(state.ledger, 'cash')),
    reserve: formatMoney(reserve),
    collateral: `${formatMoney(required)} required · ${formatMoney(held)} held${short}`,
    ratio: ratioText(ratio),
    thresholds: thresholdsText(ratio, params),
  };
}

function reasonText(reason: CollateralReason, a: CollateralAssessment): string {
  if (reason.kind === 'first') return 'the sponsor bank holds collateral from your first settlement';
  if (reason.kind === 'volume') return `payments settled over ${days(a.fromDay, a.toDay)} rose from ${formatMoney(reason.from)} to ${formatMoney(reason.to)}`;
  const why = reason.source === 'review' ? 'after the last sponsor bank review' : 'as this period’s chargeback ratio rose';
  return `the chargeback ratio band rose from ${BAND_LABELS[reason.from]} to ${BAND_LABELS[reason.to]} ${why}`;
}

/** Why the collateral requirement rose and what was taken from cash (R37). */
export function collateralText(a: CollateralAssessment): string {
  const sizing = `${formatPercent(a.bps)} of ${formatMoney(a.volume)} settled over ${days(a.fromDay, a.toDay)} at the ${RATE_LABELS[a.band]} rate, and at least ${formatMoney(a.minimum)}`;
  const why = a.reasons.length === 0 ? '' : ` Why: ${a.reasons.map((r) => reasonText(r, a)).join('; ')}.`;
  const taken = a.postingId === null ? `cash could not cover the ${formatMoney(a.topUp)} more it needs` : `${formatMoney(a.topUp)} was taken from cash`;
  return `Collateral required rose to ${formatMoney(a.required)} (${sizing}) against ${formatMoney(a.heldBefore)} held, so ${taken}.${why}`;
}

/** A review's outcome, explained with the figures that produced it (R39). */
export function reviewText(r: BankReview): string {
  const t = r.thresholds;
  const figures =
    r.ratioBps === null
      ? `${plural(r.chargebacks, 'chargeback')} and no payments settled`
      : `${plural(r.chargebacks, 'chargeback')} over ${plural(r.settled, 'payment')} settled is ${formatPercent(r.ratioBps)}`;
  let against: string;
  if (!r.applies) against = `Fewer than ${plural(t.minChargebacks, 'chargeback')} arrived, so the thresholds do not apply.`;
  else if (r.band === 'excessive') against = `That is at or above the excessive threshold of ${formatPercent(t.excessiveBps)}.`;
  else if (r.band === 'earlyWarning') against = `That is at or above the early-warning threshold of ${formatPercent(t.earlyWarningBps)}, below the excessive ${formatPercent(t.excessiveBps)}.`;
  else against = `That is below the early-warning threshold of ${formatPercent(t.earlyWarningBps)}.`;
  const row = `${plural(r.excessiveInARow, 'excessive period')} in a row`;
  const outcome = {
    pass: 'Outcome: pass.',
    warning: 'Outcome: warning. Collateral is sized at the early-warning rate until a period passes.',
    fine:
      r.finePostingId === null
        ? `Outcome: a fine of ${formatMoney(r.fine)}, which cash could not cover (${row}; termination at ${t.terminateAfterExcessive}).`
        : `Outcome: a fine of ${formatMoney(r.fine)}, taken from cash (${row}; termination at ${t.terminateAfterExcessive}). Collateral is sized at the excessive rate.`,
    termination:
      r.deferredFrom === null
        ? `Outcome: termination, after ${row}.`
        : `Outcome: termination. The termination after period ${r.deferredFrom} was deferred until after your first hire, and this period did not pass.`,
    terminationDeferred: `Outcome: termination, after ${row}, deferred until after your first hire. If the first review after it does not pass, the bank terminates; a pass clears it.`,
  }[r.outcome];
  return `Sponsor bank review of period ${r.period} (${days(r.fromDay, r.toDay)}): ${figures}. ${against} ${outcome}`;
}

/** The sponsor bank's latest word: the later of the last review and the last collateral top-up, or ''. */
export function bankNote(state: GameState): string {
  const review = state.bank.reviews[state.bank.reviews.length - 1];
  let topUp: CollateralAssessment | undefined;
  for (const a of state.bank.assessments) if (a.topUp > 0) topUp = a;
  if (review === undefined && topUp === undefined) return '';
  if (topUp === undefined) return reviewText(review as BankReview);
  if (review === undefined) return collateralText(topUp);
  // A review is at a cutoff, after any settlement that day.
  return review.day >= topUp.day ? reviewText(review) : collateralText(topUp);
}

const ROWS: readonly { key: keyof HudModel; label: string }[] = [
  { key: 'time', label: 'Time' },
  { key: 'cutoff', label: 'Settlement cutoff' },
  { key: 'deadline', label: 'Next deadline' },
  { key: 'cash', label: 'Cash' },
  { key: 'reserve', label: 'Reserves held' },
  { key: 'collateral', label: 'Collateral' },
  { key: 'ratio', label: 'Chargeback ratio' },
  { key: 'thresholds', label: 'Sponsor bank thresholds' },
];

export interface Hud {
  readonly element: HTMLElement;
  update(state: GameState): void;
}

export function createHud(doc: Document, params: Params): Hud {
  const element = doc.createElement('section');
  element.className = 'hud';
  element.setAttribute('aria-label', 'Status');
  const list = doc.createElement('dl');
  const values = new Map<keyof HudModel, HTMLElement>();
  for (const row of ROWS) {
    // Each value follows its term; that pairing is also how the tests find it.
    const dt = doc.createElement('dt');
    dt.textContent = row.label;
    const dd = doc.createElement('dd');
    values.set(row.key, dd);
    list.append(dt, dd);
  }
  const note = doc.createElement('p');
  note.className = 'bank-note';
  note.setAttribute('aria-label', 'Sponsor bank');
  note.hidden = true;
  element.append(list, note);
  return {
    element,
    update(state) {
      const model = hudModel(state, params);
      for (const [key, dd] of values) if (dd.textContent !== model[key]) dd.textContent = model[key];
      const text = bankNote(state);
      if (note.textContent !== text) note.textContent = text;
      note.hidden = text === '';
    },
  };
}
