// The heads-up display shown during play (R13, R17): the day and time, the settlement cutoff and
// the next evidence deadline, cash, the total reserve held, collateral required against collateral
// held, and this monitoring period's chargeback ratio against the sponsor bank's thresholds. Every
// figure is worked out from the ledger and the game's records each time it is drawn (R19), never
// kept on the side. Below the list, the sponsor bank's latest word: a review or a collateral top-up,
// explained with its figures (R37, R39). In the compact layout (R84) the day and time, cash and the
// cutoff stay on a slim bar and the rest folds away until the player taps the bar; a labelled mark
// on the bar says when a folded figure needs attention (R87). The sound control, when the build has
// sound, heads the full status (R14). The full status's terms offer their definitions (R60).

import type { Params, RatioBand } from '../params/params.ts';
import { collateralHeld, collateralRequirement, currentRatio, type BankReview, type CollateralAssessment, type CollateralReason, type PeriodRatio } from '../sim/bank.ts';
import { minuteOfDay } from '../sim/clock.ts';
import { disputesQueue } from '../sim/disputes.ts';
import { balance } from '../sim/ledger.ts';
import { reserveHeld } from '../sim/reserves.ts';
import type { GameState } from '../sim/state.ts';
import { formatClockTime, formatGameTime, formatMoney, formatPercent } from './format.ts';
import { statusWarnings, warningLabel, type LayoutUnit } from './layout.ts';
import { glossaryFor } from './panel-base.ts';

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

export type BankWordKind = 'review' | 'topUp';

/** The sponsor bank's last word of one kind: its last review, or its last collateral top-up; or null. */
export function bankLatestOf(state: GameState, kind: BankWordKind): { readonly day: number; readonly text: string } | null {
  if (kind === 'review') {
    const review = state.bank.reviews[state.bank.reviews.length - 1];
    return review === undefined ? null : { day: review.day, text: reviewText(review) };
  }
  let topUp: CollateralAssessment | undefined;
  for (const a of state.bank.assessments) if (a.topUp > 0) topUp = a;
  return topUp === undefined ? null : { day: topUp.day, text: collateralText(topUp) };
}

/** The sponsor bank's latest word: the later of the last review and the last collateral top-up, or null. */
export function bankLatest(state: GameState): { readonly kind: BankWordKind; readonly text: string } | null {
  const review = bankLatestOf(state, 'review');
  const topUp = bankLatestOf(state, 'topUp');
  if (review === null && topUp === null) return null;
  if (topUp === null) return { kind: 'review', text: (review as { text: string }).text };
  if (review === null) return { kind: 'topUp', text: topUp.text };
  // A review is at a cutoff, after any settlement that day.
  return review.day >= topUp.day ? { kind: 'review', text: review.text } : { kind: 'topUp', text: topUp.text };
}

/** The sponsor bank's latest word, as text, or ''. */
export function bankNote(state: GameState): string {
  return bankLatest(state)?.text ?? '';
}

export const BANK_NOTICE_HEADINGS = Object.freeze({ review: 'Bank review', topUp: 'Collateral top-up' });

export interface BankNotice {
  readonly element: HTMLElement;
  update(state: GameState): void;
  /** Takes the bank's word in `state` as already known, as when a game is started or continued. */
  reset(state: GameState): void;
}

/**
 * The sponsor bank's word of one kind (its reviews, or its collateral top-ups) as a notice for the
 * notice slot (R86): raised when a new one arrives during play, until the player says Got it. Each
 * kind is its own notice, so a top-up taken at settlement and the review at that day's cutoff both
 * wait in the slot, with a count, rather than the review replacing the top-up. Word already there
 * when the game is started or continued is not raised again. The full status keeps the latest (R17).
 */
export function createBankNotice(doc: Document, kind: BankWordKind): BankNotice {
  const element = doc.createElement('aside');
  element.className = 'bank-notice';
  element.hidden = true;
  const headingId = `bank-notice-heading-${kind}`;
  element.setAttribute('aria-labelledby', headingId);
  const live = doc.createElement('div');
  live.setAttribute('role', 'status');
  const heading = doc.createElement('h2');
  heading.id = headingId;
  heading.textContent = BANK_NOTICE_HEADINGS[kind];
  const body = doc.createElement('p');
  live.append(heading, body);
  const dismiss = doc.createElement('button');
  dismiss.type = 'button';
  dismiss.textContent = 'Got it';
  const actions = doc.createElement('div');
  actions.className = 'actions';
  actions.append(dismiss);
  element.append(live, actions);
  // The text last raised or already there; a different one is new word from the bank.
  let seen: string | null = null;
  dismiss.addEventListener('click', () => {
    element.hidden = true;
  });
  return {
    element,
    update(state) {
      // Not in play yet, or the run has ended: nothing to raise.
      if (seen === null) return;
      if (state.bank.runEnd !== null) {
        element.hidden = true;
        return;
      }
      const latest = bankLatestOf(state, kind);
      if (latest === null || latest.text === seen) return;
      seen = latest.text;
      body.textContent = latest.text;
      element.hidden = false;
    },
    reset(state) {
      seen = bankLatestOf(state, kind)?.text ?? '';
      element.hidden = true;
    },
  };
}

/** The figures the slim bar always shows, in the compact layout as in the full (R84). */
const SLIM_ROWS: readonly { key: keyof HudModel; label: string }[] = [
  { key: 'time', label: 'Time' },
  { key: 'cash', label: 'Cash' },
  { key: 'cutoff', label: 'Settlement cutoff' },
];

/** The rest of the full status (R17), which the compact layout shows when the player expands it. */
const MORE_ROWS: readonly { key: keyof HudModel; label: string }[] = [
  { key: 'deadline', label: 'Next deadline' },
  { key: 'reserve', label: 'Reserves held' },
  { key: 'collateral', label: 'Collateral' },
  { key: 'ratio', label: 'Chargeback ratio' },
  { key: 'thresholds', label: 'Sponsor bank thresholds' },
];

export const STATUS_TOGGLE_NAME = 'Full status';

export interface HudOptions {
  /** The pause control on the slim bar opens the pause menu. */
  readonly onPause?: () => void;
  /** Which layout the viewport is in; the full layout when there is none. */
  readonly layout?: LayoutUnit;
  /**
   * The sound control (R14), at the head of the full status: always in view in the full layout, and
   * in the compact layout once the bar is tapped, since the slim bar has no room for a third 44 px
   * control beside its figures on a 360 px viewport (R84). Absent when the build has no sound (R81).
   */
  readonly soundControl?: HTMLElement;
}

export interface Hud {
  readonly element: HTMLElement;
  /** Whether the full status is expanded over the view, in the compact layout. */
  readonly expanded: boolean;
  update(state: GameState): void;
  /** Folds the full status away, as when a game is started or continued; never saved (R84). */
  collapse(): void;
}

/** A term and its value, wrapped so a flex row can lay the pairs out; the value follows its term. */
function pair(doc: Document, label: string, className: string): { group: HTMLDivElement; value: HTMLElement } {
  const group = doc.createElement('div');
  group.className = className;
  const dt = doc.createElement('dt');
  dt.textContent = label;
  const dd = doc.createElement('dd');
  group.append(dt, dd);
  return { group, value: dd };
}

/**
 * The status, one region named Status in both layouts (R17, R84). The slim bar holds the pause
 * control, Time, Cash and Settlement cutoff, and, while the compact layout has the rest folded
 * away, a labelled warning mark for hidden figures that need attention (R87). The full status holds
 * the other figures and the sponsor bank's latest word: always shown in the full layout, and in the
 * compact layout only once the player taps the bar. One model feeds both, so they cannot disagree.
 */
export function createHud(doc: Document, params: Params, options: HudOptions = {}): Hud {
  const element = doc.createElement('section');
  element.className = 'hud';
  element.setAttribute('aria-label', 'Status');
  const values = new Map<keyof HudModel, HTMLElement>();

  const bar = doc.createElement('div');
  bar.className = 'slim-bar';
  const pause = doc.createElement('button');
  pause.type = 'button';
  pause.className = 'pause';
  pause.textContent = 'Pause';
  pause.addEventListener('click', () => {
    setExpanded(false);
    options.onPause?.();
  });
  const slim = doc.createElement('dl');
  slim.className = 'slim';
  for (const row of SLIM_ROWS) {
    const { group, value } = pair(doc, row.label, `figure ${row.key}`);
    values.set(row.key, value);
    slim.append(group);
  }
  const warning = pair(doc, 'Warning', 'warning');
  warning.value.id = 'status-warning';
  warning.group.hidden = true;
  slim.append(warning.group);

  const full = doc.createElement('div');
  full.className = 'full-status';
  full.id = 'full-status';
  const more = doc.createElement('dl');
  more.className = 'more';
  for (const row of MORE_ROWS) {
    const { group, value } = pair(doc, row.label, `figure ${row.key}`);
    values.set(row.key, value);
    more.append(group);
  }
  const note = doc.createElement('p');
  note.className = 'bank-note';
  note.setAttribute('aria-label', 'Sponsor bank');
  note.hidden = true;
  if (options.soundControl !== undefined) {
    const sound = doc.createElement('div');
    sound.className = 'sound-row';
    sound.append(options.soundControl);
    full.append(sound);
  }
  full.append(more, note);

  // Covers the bar beside the pause control, so a tap anywhere on it expands or collapses.
  const toggle = doc.createElement('button');
  toggle.type = 'button';
  toggle.className = 'status-toggle';
  toggle.setAttribute('aria-controls', full.id);
  const toggleName = doc.createElement('span');
  toggleName.className = 'visually-hidden';
  toggleName.textContent = STATUS_TOGGLE_NAME;
  const chevron = doc.createElement('span');
  chevron.className = 'chevron';
  chevron.setAttribute('aria-hidden', 'true');
  toggle.append(toggleName, chevron);
  bar.append(pause, slim, toggle);
  element.append(bar, full);

  let expanded = false;
  let warned = '';
  const compact = () => options.layout?.current === 'compact';
  const show = () => {
    const folded = compact() && !expanded;
    full.hidden = folded;
    toggle.hidden = !compact();
    toggle.setAttribute('aria-expanded', String(!folded));
    element.classList.toggle('expanded', compact() && expanded);
    warning.group.hidden = !folded || warned === '';
    if (warning.value.textContent !== warned) warning.value.textContent = warned;
    if (warning.group.hidden) toggle.removeAttribute('aria-describedby');
    else toggle.setAttribute('aria-describedby', warning.value.id);
  };
  const setExpanded = (open: boolean) => {
    expanded = open;
    show();
  };
  toggle.addEventListener('click', () => setExpanded(!expanded));
  // A switch of layout keeps what the player opened (R88): back in the compact layout, the full
  // status is as they left it.
  options.layout?.onChange(() => show());

  // A tap or click outside the expanded status only folds it away: the press and the click it
  // makes are stopped before anything under them, the 3D view or a button, sees them (R84).
  let swallowing = false;
  let swallowTimer: ReturnType<typeof setTimeout> | undefined;
  const stop = (e: Event) => {
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
  };
  doc.addEventListener(
    'pointerdown',
    (e) => {
      // A new press means the folding one is over, however soon it comes (a double tap): what
      // follows belongs to the new press and must reach what is under it, or a finger lifted
      // unseen leaves the 3D view thinking it is still held (found by tests/ui/slim-bar-taps.e2e.ts).
      if (swallowing) {
        swallowing = false;
        clearTimeout(swallowTimer);
      }
      const target = e.target instanceof Element ? e.target : null;
      // Inside the status, or in a screen that replaces play (the pause menu), it is not outside.
      if (!expanded || !compact() || element.contains(target) || target?.closest('dialog[open]') != null) return;
      setExpanded(false);
      swallowing = true;
      clearTimeout(swallowTimer);
      stop(e);
    },
    { capture: true },
  );
  for (const type of ['pointerup', 'mousedown', 'mouseup', 'touchend'] as const) {
    doc.addEventListener(
      type,
      (e) => {
        if (!swallowing) return;
        stop(e);
        // A press that ends without a click (a drag, or a touch the browser cancelled) lets go soon after.
        if (type === 'pointerup') {
          clearTimeout(swallowTimer);
          swallowTimer = setTimeout(() => (swallowing = false), 500);
        }
      },
      { capture: true, passive: false },
    );
  }
  doc.addEventListener(
    'click',
    (e) => {
      if (!swallowing) return;
      swallowing = false;
      clearTimeout(swallowTimer);
      stop(e);
    },
    { capture: true },
  );

  show();
  // The figures' terms and the bank's word offer their definitions as a panel's do (R60). The slim
  // bar is left plain: a tap anywhere on it expands or folds the status (R84).
  glossaryFor(doc).attach(full);
  return {
    element,
    get expanded() {
      return compact() && expanded;
    },
    update(state) {
      const model = hudModel(state, params);
      for (const [key, dd] of values) if (dd.textContent !== model[key]) dd.textContent = model[key];
      const text = bankNote(state);
      if (note.textContent !== text) note.textContent = text;
      note.hidden = text === '';
      const label = warningLabel(statusWarnings(state, params));
      if (label !== warned) {
        warned = label;
        show();
      }
    },
    collapse() {
      setExpanded(false);
    },
  };
}
