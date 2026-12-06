// Continuing a saved game (R65, R68). The title screen says which saved game Continue picks up; a
// game loaded from the backup says so once play starts; and when no save can be read, the title
// screen offers a new game and the unreadable data as a save code to copy. Everything from a save
// (the company name, the code) is set as text, never as markup (R67).

import type { Params } from '../params/params.ts';
import { minuteOfDay } from '../sim/clock.ts';
import type { GameState } from '../sim/state.ts';
import { formatGameTime } from './format.ts';
import type { ShareDevice } from './share.ts';

/** "Day 6 · 16:52": when the saved game was saved, in game time. */
export function savedAt(state: GameState, params: Params): string {
  return formatGameTime(state.clock.day, minuteOfDay(state.clock, params.clock));
}

/** What Continue picks up: "Saved in this browser: Acme Pay, Day 6 · 16:52". */
export function continueText(state: GameState, params: Params): string {
  const name = state.companyName === '' ? '' : `${state.companyName}, `;
  return `Saved in this browser: ${name}${savedAt(state, params)}`;
}

export const BACKUP_HEADING = 'Loaded your backup save';

export function backupText(state: GameState, params: Params): string {
  return `Your latest save could not be read, so the game loaded the backup from ${savedAt(state, params)}. Play after that was not kept.`;
}

/** The line under the title screen's Continue. */
export function createContinueDetail(doc: Document, state: GameState, params: Params): HTMLParagraphElement {
  const p = doc.createElement('p');
  p.className = 'continue-detail';
  p.textContent = continueText(state, params);
  return p;
}

export interface SaveNotice {
  readonly element: HTMLElement;
  /** Shows that the backup was loaded, saved at `state`. */
  showBackup(state: GameState): void;
}

/** A polite, non-modal note in play, as the 2D desk switch notice: it never stops the game. */
export function createSaveNotice(doc: Document, params: Params): SaveNotice {
  const element = doc.createElement('aside');
  element.className = 'save-notice';
  element.hidden = true;
  element.setAttribute('role', 'status');
  element.setAttribute('aria-labelledby', 'save-notice-heading');
  const heading = doc.createElement('h2');
  heading.id = 'save-notice-heading';
  heading.textContent = BACKUP_HEADING;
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
  return {
    element,
    showBackup(state) {
      body.textContent = backupText(state, params);
      element.hidden = false;
    },
  };
}

export const NEWER_HEADING = 'Your saved game is from a newer version';
export const NEWER_TEXT =
  'It was saved by a newer version of the game than this one, which cannot open it. It is kept exactly as it is, for when the newer version is back. A new game here is saved separately and will not overwrite it.';

/** The title screen's note when the save in this browser comes from a newer version (R70): it is kept, and a new game goes elsewhere. */
export function createNewerSave(doc: Document): HTMLElement {
  const section = doc.createElement('section');
  section.className = 'newer-save';
  section.setAttribute('aria-labelledby', 'newer-save-heading');
  const heading = doc.createElement('h2');
  heading.id = 'newer-save-heading';
  heading.textContent = NEWER_HEADING;
  const text = doc.createElement('p');
  text.textContent = NEWER_TEXT;
  section.append(heading, text);
  return section;
}

export const UNREADABLE_HEADING = 'Your saved game could not be read';
export const UNREADABLE_TEXT =
  'Neither your latest save nor its backup could be read, so a new game starts. The data that could not be read is below as a save code: copy it if you want to keep it.';
export const UNREADABLE_LABEL = 'Unreadable save data';
export const COPY_TEXT = 'Copy save code';
export const COPIED_TEXT = 'Copied.';
export const COPY_BY_HAND_TEXT = 'Select the code in the box and copy it.';

/** The title screen's offer when no save can be read: a new game (the title's Start) and the data as a code. */
export function createUnreadableSave(doc: Document, code: string, device: ShareDevice): HTMLElement {
  const section = doc.createElement('section');
  section.className = 'unreadable-save';
  section.setAttribute('aria-labelledby', 'unreadable-save-heading');
  const heading = doc.createElement('h2');
  heading.id = 'unreadable-save-heading';
  heading.textContent = UNREADABLE_HEADING;
  const text = doc.createElement('p');
  text.textContent = UNREADABLE_TEXT;
  const label = doc.createElement('label');
  label.htmlFor = 'unreadable-save-code';
  label.textContent = UNREADABLE_LABEL;
  const box = doc.createElement('textarea');
  box.id = 'unreadable-save-code';
  box.readOnly = true;
  box.spellcheck = false;
  box.value = code;
  const status = doc.createElement('p');
  status.setAttribute('role', 'status');
  const copy = doc.createElement('button');
  copy.type = 'button';
  copy.textContent = COPY_TEXT;
  copy.addEventListener('click', () => {
    const byHand = () => {
      box.focus();
      box.select();
      status.textContent = COPY_BY_HAND_TEXT;
    };
    if (typeof device.clipboard?.writeText !== 'function') return byHand();
    device.clipboard.writeText(code).then(
      () => {
        status.textContent = COPIED_TEXT;
      },
      byHand,
    );
  });
  const actions = doc.createElement('div');
  actions.className = 'actions';
  actions.append(copy);
  section.append(heading, text, label, box, actions, status);
  return section;
}
