// The reader's next step (R63), on the first-review report and the pause menu: links to the model
// notes, the build record and the maker's LinkedIn profile, each opening beside the game so the run
// is kept, and "Share my result", which opens the device's share sheet or copies a short text result
// with the game's link. The text holds nothing personal beyond the company name the player typed
// (R75), and nothing is sent anywhere unless the player shares it. Everything is set as text only.

import type { ReviewOutcome } from '../sim/bank.ts';
import { balance } from '../sim/ledger.ts';
import type { GameState } from '../sim/state.ts';
import { formatMoney, formatPercent } from './format.ts';
import { TITLE, notesLink } from './title.ts';

/** The site root, where the launched game is served (R79); the share text links it. */
export const GAME_URL = 'https://anoopvijayan-dev.github.io/float/';

/**
 * The maker's LinkedIn profile. OWNER TO SET before launch: the repository holds no profile URL, and
 * a guessed one could be someone else's, so until then the link opens LinkedIn's home page.
 */
export const MAKER_LINKEDIN_URL = 'https://www.linkedin.com/';

export const RECORD_LINK_TEXT = 'Build record: every decision and test behind the game';
export const LINKEDIN_LINK_TEXT = 'The maker on LinkedIn';
export const SHARE_BUTTON_TEXT = 'Share my result';

/** The build record (/record/) relative to the game page, beside the notes (R64, R80). */
export function recordHref(launched: boolean): string {
  return launched ? 'record/' : '../record/';
}

const OUTCOME_WORDS: Readonly<Record<ReviewOutcome, string>> = Object.freeze({
  pass: 'passed',
  warning: 'a warning',
  fine: 'a fine',
  termination: 'terminated',
  terminationDeferred: 'termination deferred',
});

/** The short text result to share: the day, cash and staff, the first review once raised, and the game's link. */
export function shareText(state: GameState): string {
  const who = state.companyName === '' ? 'My payments company' : state.companyName;
  const parts = [
    `${who} reached day ${state.clock.day} in ${TITLE} with ${formatMoney(balance(state.ledger, 'cash'))} in cash and ${state.staff.members.length} staff.`,
  ];
  const review = state.story.firstReview?.review;
  if (review !== undefined) {
    const ratio = review.ratioBps === null ? 'no payments settled' : `chargeback ratio ${formatPercent(review.ratioBps)}`;
    parts.push(`First sponsor bank review: ${OUTCOME_WORDS[review.outcome]}, ${ratio}.`);
  }
  parts.push(`Run your own: ${GAME_URL}`);
  return parts.join(' ');
}

/** What a device offers for sharing: the Web Share API's share sheet and the clipboard, either may be missing. */
export interface ShareDevice {
  readonly share?: (data: { text: string }) => Promise<void>;
  readonly clipboard?: { readonly writeText: (text: string) => Promise<void> };
}

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'unavailable';

export const SHARE_MESSAGES: Readonly<Record<ShareOutcome, string>> = Object.freeze({
  shared: 'Shared.',
  copied: 'Copied your result. Paste it anywhere.',
  cancelled: '',
  unavailable: 'Copy your result from the box below.',
});

const isAbort = (error: unknown) => typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'AbortError';

/** Opens the share sheet where there is one, copies the text otherwise; a closed share sheet copies nothing. */
export async function shareResult(device: ShareDevice, text: string): Promise<ShareOutcome> {
  if (typeof device.share === 'function') {
    try {
      await device.share({ text });
      return 'shared';
    } catch (error) {
      if (isAbort(error)) return 'cancelled';
    }
  }
  if (typeof device.clipboard?.writeText === 'function') {
    try {
      await device.clipboard.writeText(text);
      return 'copied';
    } catch {
      // Refused, as in some in-app browsers: the box below is left.
    }
  }
  return 'unavailable';
}

/** The browser's share sheet and clipboard, bound so they are called as methods. */
export function browserDevice(nav: Navigator | undefined): ShareDevice {
  if (nav === undefined) return {};
  const share = typeof nav.share === 'function' ? (data: { text: string }) => nav.share(data) : undefined;
  const clipboard = nav.clipboard !== undefined && typeof nav.clipboard.writeText === 'function' ? { writeText: (t: string) => nav.clipboard.writeText(t) } : undefined;
  return { ...(share === undefined ? {} : { share }), ...(clipboard === undefined ? {} : { clipboard }) };
}

function link(doc: Document, href: string, label: string, rel: string): HTMLAnchorElement {
  const a = doc.createElement('a');
  a.href = href;
  a.target = '_blank';
  a.rel = rel;
  a.textContent = label;
  return a;
}

export interface LinksOptions {
  /** Where the model notes page is, relative to the game page (see notesHref). */
  readonly notesHref: string;
  /** Where the build record is, relative to the game page (see recordHref). */
  readonly recordHref: string;
}

/** The notes, the record and the maker's LinkedIn profile, each opening beside the game. */
export function createLinks(doc: Document, options: LinksOptions): HTMLUListElement {
  const list = doc.createElement('ul');
  list.className = 'links';
  for (const a of [
    notesLink(doc, options.notesHref),
    link(doc, options.recordHref, RECORD_LINK_TEXT, 'noopener'),
    // Another site: it is told nothing about where the player came from.
    link(doc, MAKER_LINKEDIN_URL, LINKEDIN_LINK_TEXT, 'noopener noreferrer'),
  ]) {
    const item = doc.createElement('li');
    item.append(a);
    list.append(item);
  }
  return list;
}

export interface ShareControlOptions {
  /** The text to share, read when the player presses the button. */
  readonly text: () => string;
  readonly device: ShareDevice;
}

export interface ShareControl {
  readonly element: HTMLElement;
  /** What pressing the button does; resolves once the outcome is shown. */
  share(): Promise<void>;
}

let boxes = 0;

/** The Share my result button, a polite status saying what happened, and a box to copy from by hand. */
export function createShareControl(doc: Document, options: ShareControlOptions): ShareControl {
  const element = doc.createElement('div');
  element.className = 'share';
  const button = doc.createElement('button');
  button.type = 'button';
  button.textContent = SHARE_BUTTON_TEXT;
  const status = doc.createElement('p');
  status.setAttribute('role', 'status');
  const label = doc.createElement('label');
  const box = doc.createElement('textarea');
  box.id = `share-text-${++boxes}`;
  box.readOnly = true;
  box.hidden = true;
  label.htmlFor = box.id;
  label.textContent = 'Your result';
  label.hidden = true;
  element.append(button, status, label, box);
  const share = async () => {
    const text = options.text();
    const outcome = await shareResult(options.device, text);
    status.textContent = SHARE_MESSAGES[outcome];
    const byHand = outcome === 'unavailable';
    box.value = byHand ? text : '';
    box.hidden = !byHand;
    label.hidden = !byHand;
    if (byHand) {
      box.focus();
      box.select();
    }
  };
  button.addEventListener('click', () => void share());
  return { element, share };
}
