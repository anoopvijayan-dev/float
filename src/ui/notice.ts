// The one-time time-compression notice (R15). The first time play shows a cutoff, window or
// deadline, the game says once, in a non-modal note, how game time maps to real time and that
// windows, deadlines, holds and the monitoring period are compressed by one factor. The model notes
// page states the same wording, from the same parameters. Shown as text only; it never stops play.

import type { Params } from '../params/params.ts';
import type { GameState } from '../sim/state.ts';
import type { MoneyCauseKind } from '../sim/explain.ts';
import { feedEntries, feedInputsChanged, type FeedEntry } from './feed.ts';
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

// The notice slot (R85, R86). Content the game raises itself (the tutorial and hiring prompts,
// incident notices, the sponsor bank's reviews and collateral top-ups, the time-compression notice
// and the backup-loaded notice) waits here. In the compact 3D layout the slot sits in the bottom
// strip, outside the clear area and off the stick, and shows one item at a time, by its heading,
// with a count of the others, as a live status region; a tap opens the item in full, as a sheet
// below the slim bar, where its own buttons act on it and Close folds it back into the slot. The
// order is kind first (prompts, incidents, the bank, everything else), newest first within a kind.
// When nothing waits, the slot shows the walking prompt instead. In the full layout and the 2D desk
// the items show in full where they always have, one under another, and the slot draws nothing.
// Each item keeps its own state: it waits while it is shown and leaves when it hides itself.

export type NoticeKind = 'prompt' | 'incident' | 'bank' | 'other';

/** The kinds in the order the slot offers them. */
export const NOTICE_KINDS: readonly NoticeKind[] = Object.freeze(['prompt', 'incident', 'bank', 'other']);

/** Kind first, in NOTICE_KINDS order, then the newest (highest `seq`) first; a new array. */
export function noticeOrder<T extends { readonly kind: NoticeKind; readonly seq: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => NOTICE_KINDS.indexOf(a.kind) - NOTICE_KINDS.indexOf(b.kind) || b.seq - a.seq);
}

/** "2 more waiting" behind the item shown; '' when it is the only one. */
export function moreText(others: number): string {
  return others < 1 ? '' : `${others.toLocaleString('en-GB')} more waiting`;
}

export const NOTICES_NAME = 'Notices';
export const OPEN_NOTICE_PREFIX = 'Open notice: ';
export const CLOSE_NOTICE_NAME = 'Close notice';

export interface NoticeSlot {
  readonly element: HTMLElement;
  /** Puts a game-raised item in the slot. It waits there whenever it is not hidden. */
  add(item: HTMLElement, kind: NoticeKind): void;
  /** The walking prompt, which the slot shows while nothing waits; null takes it away. */
  setIdle(prompt: HTMLElement | null): void;
}

interface Entry {
  readonly element: HTMLElement;
  readonly kind: NoticeKind;
  seq: number;
  shown: boolean;
}

const headingOf = (item: HTMLElement) => (item.querySelector('h2')?.textContent ?? '').trim();

export function createNoticeSlot(doc: Document): NoticeSlot {
  const element = doc.createElement('div');
  element.className = 'notice-slot';
  const summary = doc.createElement('div');
  summary.className = 'notice-summary';
  // A polite status: what waits is announced as it changes, and it never takes focus from play.
  summary.setAttribute('role', 'status');
  summary.setAttribute('aria-label', NOTICES_NAME);
  const open = doc.createElement('button');
  open.type = 'button';
  open.className = 'notice-open';
  const title = doc.createElement('span');
  title.className = 'notice-title';
  open.append(title);
  const more = doc.createElement('span');
  more.className = 'notice-more';
  summary.append(open, more);
  const items = doc.createElement('div');
  items.className = 'notice-items';
  const close = doc.createElement('button');
  close.type = 'button';
  close.className = 'notice-close';
  close.textContent = 'Close';
  close.setAttribute('aria-label', CLOSE_NOTICE_NAME);
  element.append(summary, items, close);

  const entries: Entry[] = [];
  let next = 1;
  let top: Entry | null = null;
  let opened: Entry | null = null;
  let idle: HTMLElement | null = null;

  const refresh = () => {
    for (const e of entries) {
      const shown = !e.element.hidden;
      // Each time an item shows again it is the newest of its kind.
      if (shown && !e.shown) e.seq = next++;
      e.shown = shown;
    }
    // An item opened in full that hides itself (its Got it, Skip or Later) leaves the player's focus
    // nowhere; it goes back to the slot, where what waits next is offered.
    let dropped: HTMLElement | null = null;
    if (opened !== null && !opened.shown) {
      dropped = opened.element;
      opened = null;
    }
    const waiting = noticeOrder(entries.filter((e) => e.shown));
    top = waiting[0] ?? null;
    element.dataset.waiting = String(waiting.length);
    element.classList.toggle('has-open', opened !== null);
    for (const e of entries) {
      if (e === opened) e.element.dataset.open = '';
      else delete e.element.dataset.open;
    }
    const heading = top === null ? '' : headingOf(top.element);
    if (title.textContent !== heading) title.textContent = heading;
    open.setAttribute('aria-label', `${OPEN_NOTICE_PREFIX}${heading}`);
    const others = moreText(waiting.length - 1);
    if (more.textContent !== others) more.textContent = others;
    summary.hidden = top === null;
    if (dropped !== null && top !== null) {
      const active = doc.activeElement;
      if (active === null || active === doc.body || dropped.contains(active)) open.focus({ preventScroll: true });
    }
  };
  // An item hides or shows itself; the slot follows.
  const watch = new MutationObserver(refresh);

  open.addEventListener('click', () => {
    if (top === null) return;
    opened = top;
    refresh();
    // Into the item, so a keyboard or screen reader is where the player looked.
    opened.element.tabIndex = -1;
    opened.element.focus({ preventScroll: true });
  });
  close.addEventListener('click', () => {
    opened = null;
    refresh();
    open.focus({ preventScroll: true });
  });

  refresh();
  return {
    element,
    add(item, kind) {
      entries.push({ element: item, kind, seq: 0, shown: false });
      items.append(item);
      // Its heading can change while it waits (newer word of the same kind): the slot follows that too.
      watch.observe(item, { attributes: true, attributeFilter: ['hidden'], subtree: true, childList: true, characterData: true });
      refresh();
    },
    setIdle(prompt) {
      if (idle !== null && idle !== prompt) idle.remove();
      idle = prompt;
      if (prompt !== null && prompt.parentElement !== element) element.append(prompt);
    },
  };
}

// The event feed's new entries as one item for the notice slot (R57, R86): money that moved without
// the player's say waits there, newest first, with how many more new entries the feed holds, and
// opens the feed on tap. The feed keeps every entry, so one item stands for them all and the slot
// never fills with them. Entries already there when the game is started or continued are not news.
// It waits in the compact 3D layout only; elsewhere the feed is a click away in the station list.

export const FEED_NOTICE_OPEN = 'Open event feed';

/** "2 more new entries are in the event feed."; '' for none. */
export function feedMoreText(others: number): string {
  if (others < 1) return '';
  return others === 1 ? '1 more new entry is in the event feed.' : `${others.toLocaleString('en-GB')} more new entries are in the event feed.`;
}

/**
 * Feed entries whose news the slot already holds as an item of its own: the sponsor bank's top-ups
 * and fines (its bank notices) and staff mistakes (the incident notice). The feed still lists them;
 * the feed's item does not raise them again, so the slot's count is of distinct news (R86).
 */
export const RAISED_ON_THEIR_OWN: ReadonlySet<string> = new Set<MoneyCauseKind>(['collateralToppedUp', 'fined', 'staffMistake']);

/**
 * Whether another notice raises this entry. The incident notice raises a staff mistake only with a
 * new incident, which is its first cost (key '<incident>:1', explain.ts); a further cost joined to
 * an incident already open raises nothing there, so the feed's item raises it (R86).
 */
function raisedOnItsOwn(entry: { readonly key: string; readonly kind?: string }): boolean {
  if (entry.kind === undefined || !RAISED_ON_THEIR_OWN.has(entry.kind)) return false;
  return entry.kind !== 'staffMistake' || entry.key.endsWith(':1');
}

/** The newest entry not yet seen, with how many other new ones there are; null when none is new. */
export function feedNoticeView(
  entries: readonly (Pick<FeedEntry, 'key' | 'title' | 'text'> & { readonly kind?: string })[],
  seen: ReadonlySet<string>,
): { heading: string; text: string } | null {
  const fresh = entries.filter((e) => !seen.has(e.key) && !raisedOnItsOwn(e));
  const newest = fresh[0];
  if (newest === undefined) return null;
  const more = feedMoreText(fresh.length - 1);
  return { heading: newest.title, text: more === '' ? newest.text : `${newest.text} ${more}` };
}

export interface FeedNotice {
  readonly element: HTMLElement;
  update(state: GameState): void;
  /** The game is starting or continuing: what the feed holds already is not raised. */
  reset(state: GameState): void;
}

export function createFeedNotice(doc: Document, params: Params, actions: { readonly openFeed: () => void }): FeedNotice {
  const element = doc.createElement('aside');
  element.className = 'feed-notice';
  element.hidden = true;
  element.setAttribute('aria-labelledby', 'feed-notice-heading');
  const live = doc.createElement('div');
  live.setAttribute('role', 'status');
  const heading = doc.createElement('h2');
  heading.id = 'feed-notice-heading';
  const body = doc.createElement('p');
  live.append(heading, body);
  const open = doc.createElement('button');
  open.type = 'button';
  open.textContent = FEED_NOTICE_OPEN;
  const dismiss = doc.createElement('button');
  dismiss.type = 'button';
  dismiss.textContent = 'Got it';
  const buttons = doc.createElement('div');
  buttons.className = 'actions';
  buttons.append(open, dismiss);
  element.append(live, buttons);
  // Keys of the entries seen; null until play starts, when nothing is raised.
  let seen: Set<string> | null = null;
  let entries: FeedEntry[] = [];
  let drawnFrom: GameState | null = null;
  const read = (state: GameState) => {
    if (!feedInputsChanged(drawnFrom, state)) return;
    drawnFrom = state;
    entries = feedEntries(state, params);
  };
  const hide = () => {
    seen = new Set(entries.map((e) => e.key));
    element.hidden = true;
  };
  open.addEventListener('click', () => {
    hide();
    actions.openFeed();
  });
  dismiss.addEventListener('click', hide);
  return {
    element,
    update(state) {
      if (seen === null) return;
      if (state.bank.runEnd !== null) {
        element.hidden = true;
        return;
      }
      read(state);
      const view = feedNoticeView(entries, seen);
      if (view === null) {
        element.hidden = true;
        return;
      }
      if (heading.textContent !== view.heading) heading.textContent = view.heading;
      if (body.textContent !== view.text) body.textContent = view.text;
      element.hidden = false;
    },
    reset(state) {
      read(state);
      hide();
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
