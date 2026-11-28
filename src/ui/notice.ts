// The one-time time-compression notice (R15). The first time play shows a cutoff, window or
// deadline, the game says once, in a non-modal note, how game time maps to real time and that
// windows, deadlines, holds and the monitoring period are compressed by one factor. The model notes
// page states the same wording, from the same parameters. Shown as text only; it never stops play.

import type { Params } from '../params/params.ts';
import { formatClockTime } from './format.ts';
import { notesLink } from './title.ts';

const plural = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;

/** 120000 → "2 real minutes"; 90000 → "90 real seconds"; 1500 → "1,500 real milliseconds". */
export function formatRealDuration(ms: number): string {
  if (ms % 60_000 === 0) return plural(ms / 60_000, 'real minute');
  if (ms % 1_000 === 0) return plural(ms / 1_000, 'real second');
  return plural(ms, 'real millisecond');
}

/** "1 game day = 10 real days", from the one compression factor. */
export function formatCompression(realDaysPerGameDay: number): string {
  return `1 game day = ${plural(realDaysPerGameDay, 'real day')}`;
}

/** The statement of the time model, shared word for word by the notice and the notes page. */
export function timeCompressionText(params: Params): string {
  const c = params.clock;
  return (
    `Game time is compressed. A business day runs from ${formatClockTime(c.openMinute)} to the ` +
    `${formatClockTime(c.cutoffMinute)} settlement cutoff in ${formatRealDuration(c.realMsPerBusinessDay)}. ` +
    'Chargeback windows, evidence deadlines, reserve hold periods and the monitoring period are all compressed ' +
    `by one factor: one game day stands for ${plural(c.compressionDaysPerGameDay, 'real day')}.`
  );
}

export const NOTICE_HEADING = 'About time in this game';

export interface TimeNoticeOptions {
  /** Where the model notes page is, relative to the game page. */
  readonly notesHref: string;
}

export interface TimeNotice {
  readonly element: HTMLElement;
  /** Whether the notice has been shown (it stays shown until dismissed). */
  readonly shown: boolean;
  /**
   * Call whenever the UI shows a cutoff, window or deadline. Only the first call shows the notice;
   * once dismissed it never comes back. Returns whether this call showed it.
   */
  deadlineShown(): boolean;
}

export function createTimeNotice(doc: Document, params: Params, options: TimeNoticeOptions): TimeNotice {
  const element = doc.createElement('aside');
  element.className = 'notice';
  element.hidden = true;
  // A polite status: announced when it appears, and it never takes focus from play.
  element.setAttribute('role', 'status');
  element.setAttribute('aria-labelledby', 'time-notice-heading');
  const heading = doc.createElement('h2');
  heading.id = 'time-notice-heading';
  heading.textContent = NOTICE_HEADING;
  const body = doc.createElement('p');
  body.textContent = timeCompressionText(params);
  const notes = notesLink(doc, options.notesHref, 'Model notes');
  const dismiss = doc.createElement('button');
  dismiss.type = 'button';
  dismiss.textContent = 'Got it';
  dismiss.addEventListener('click', () => {
    element.hidden = true;
  });
  const actions = doc.createElement('div');
  actions.className = 'actions';
  actions.append(dismiss, notes);
  element.append(heading, body, actions);

  let shown = false;
  return {
    element,
    get shown() {
      return shown;
    },
    deadlineShown() {
      if (shown) return false;
      shown = true;
      element.hidden = false;
      return true;
    },
  };
}

export const SWITCH_HEADING = 'Playing at the 2D desk';

export interface SwitchNotice {
  readonly element: HTMLElement;
  /**
   * The reason the game is on the 2D desk without the player choosing it, or null. A new reason
   * shows the notice, even after an earlier one was dismissed; null hides it (R9).
   */
  update(reason: string | null): void;
}

export function createSwitchNotice(doc: Document): SwitchNotice {
  const element = doc.createElement('aside');
  // Styled as the time notice, under a class of its own.
  element.className = 'switch-notice';
  element.hidden = true;
  // A polite status, as the time notice: announced when it appears, never taking focus from play.
  element.setAttribute('role', 'status');
  element.setAttribute('aria-labelledby', 'switch-notice-heading');
  const heading = doc.createElement('h2');
  heading.id = 'switch-notice-heading';
  heading.textContent = SWITCH_HEADING;
  const body = doc.createElement('p');
  const dismiss = doc.createElement('button');
  dismiss.type = 'button';
  dismiss.textContent = 'Got it';
  dismiss.addEventListener('click', () => {
    element.hidden = true;
  });
  const actions = doc.createElement('div');
  actions.className = 'actions';
  actions.append(dismiss);
  element.append(heading, body, actions);
  let shown: string | null = null;
  return {
    element,
    update(reason) {
      if (reason === shown) return;
      shown = reason;
      body.textContent = reason ?? '';
      element.hidden = reason === null;
    },
  };
}
