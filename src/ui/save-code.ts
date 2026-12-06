// Save codes on screen (R66, R67). In the pause menu the player can copy the game as a save code and
// load one; on the title screen they can load one, to carry on in this browser a game started in
// another (for example LinkedIn's in-app browser, then a desktop). A code that fails any check is
// refused with a plain message and the game in play is left as it is. Everything here, the code and
// the messages alike, is set as text or as a form value, never as markup; nothing from a code is
// run (R67, R77).

import { IMPORT_MESSAGES, type ImportResult } from '../save/code.ts';
import type { GameState } from '../sim/state.ts';
import type { ShareDevice } from './share.ts';

export const SAVE_CODE_BUTTON = 'Save code';
export const EXPORT_HEADING = 'Copy your save code';
export const EXPORT_TEXT = 'Paste this code into the game in another browser or on another device to carry on this game there. It holds the game only: nothing about you beyond the company name you typed.';
export const EXPORT_LABEL = 'Your save code';
export const MAKING_TEXT = 'Making your save code…';
export const MAKE_FAILED_TEXT = 'The save code could not be made in this browser.';
export const COPY_CODE_TEXT = 'Copy save code';
export const COPIED_CODE_TEXT = 'Copied.';
export const COPY_CODE_BY_HAND_TEXT = 'Select the code in the box and copy it.';
export const IMPORT_HEADING = 'Load a save code';
export const IMPORT_TEXT_IN_PLAY = 'Paste a save code from this game to carry on that game here. It replaces the game you are playing.';
export const IMPORT_TEXT_TITLE = 'Paste a save code from this game to carry on that game here.';
export const IMPORT_LABEL = 'Paste a save code';
export const LOAD_TEXT = 'Load save code';
export const CHECKING_TEXT = 'Checking the save code…';
export const UNTOUCHED_TEXT = 'Your current game has not been changed.';
export const TITLE_SUMMARY = 'Have a save code? Load it';

export interface SaveCodeOptions {
  /** Makes the current game's code; absent on the title screen, where there is no game to copy yet. */
  readonly exportCode?: () => Promise<string>;
  /** Reads a pasted code (see importCode in save/code.ts). */
  readonly importCode: (text: string) => Promise<ImportResult>;
  /** Puts a loaded game in play. Called only for a code that passed every check. */
  readonly onLoad: (state: GameState) => void;
  readonly device: ShareDevice;
  /** A game is being played, so a refused code also says that game is untouched. */
  readonly inPlay: boolean;
  /** Prefix for element ids, so two panels can never share one. */
  readonly idPrefix: string;
}

/** What the player reads when a code is refused. */
export function refusedText(result: Extract<ImportResult, { ok: false }>, inPlay: boolean): string {
  const message = IMPORT_MESSAGES[result.reason];
  return inPlay ? `${message} ${UNTOUCHED_TEXT}` : message;
}

function el<K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, content?: string): HTMLElementTagNameMap[K] {
  const element = doc.createElement(tag);
  if (content !== undefined) element.textContent = content;
  return element;
}

function codeBox(doc: Document, id: string, label: string): { label: HTMLLabelElement; box: HTMLTextAreaElement } {
  const l = el(doc, 'label', label);
  l.htmlFor = id;
  const box = el(doc, 'textarea');
  box.id = id;
  box.spellcheck = false;
  box.autocomplete = 'off';
  box.setAttribute('autocapitalize', 'off');
  box.setAttribute('autocorrect', 'off');
  box.rows = 3;
  return { label: l, box };
}

function button(doc: Document, label: string): HTMLButtonElement {
  const b = el(doc, 'button', label);
  b.type = 'button';
  return b;
}

function exportPart(doc: Document, options: SaveCodeOptions, make: () => Promise<string>): HTMLElement {
  const part = el(doc, 'section');
  part.className = 'save-code-export';
  const headingId = `${options.idPrefix}-export-heading`;
  part.setAttribute('aria-labelledby', headingId);
  const heading = el(doc, 'h3', EXPORT_HEADING);
  heading.id = headingId;
  const { label, box } = codeBox(doc, `${options.idPrefix}-export-code`, EXPORT_LABEL);
  box.readOnly = true;
  const status = el(doc, 'p', MAKING_TEXT);
  status.setAttribute('role', 'status');
  const copy = button(doc, COPY_CODE_TEXT);
  copy.disabled = true;
  let code: string | null = null;
  make().then(
    (made) => {
      code = made;
      box.value = made;
      copy.disabled = false;
      status.textContent = '';
    },
    () => {
      status.textContent = MAKE_FAILED_TEXT;
    },
  );
  copy.addEventListener('click', () => {
    if (code === null) return;
    const byHand = () => {
      box.focus();
      box.select();
      status.textContent = COPY_CODE_BY_HAND_TEXT;
    };
    if (typeof options.device.clipboard?.writeText !== 'function') return byHand();
    options.device.clipboard.writeText(code).then(() => {
      status.textContent = COPIED_CODE_TEXT;
    }, byHand);
  });
  const actions = el(doc, 'div');
  actions.className = 'actions';
  actions.append(copy);
  part.append(heading, el(doc, 'p', EXPORT_TEXT), label, box, actions, status);
  return part;
}

function importPart(doc: Document, options: SaveCodeOptions): HTMLElement {
  const part = el(doc, 'section');
  part.className = 'save-code-import';
  const headingId = `${options.idPrefix}-import-heading`;
  part.setAttribute('aria-labelledby', headingId);
  const heading = el(doc, 'h3', IMPORT_HEADING);
  heading.id = headingId;
  const { label, box } = codeBox(doc, `${options.idPrefix}-import-code`, IMPORT_LABEL);
  const problem = el(doc, 'p');
  problem.id = `${options.idPrefix}-import-problem`;
  problem.className = 'problem';
  problem.setAttribute('role', 'alert');
  const load = button(doc, LOAD_TEXT);
  // One check at a time, and none after a game has loaded: Load stays disabled until a code is
  // refused, so a double tap loads once.
  const refuse = (text: string) => {
    load.disabled = false;
    problem.textContent = text;
    box.setAttribute('aria-invalid', 'true');
    box.setAttribute('aria-describedby', problem.id);
  };
  load.addEventListener('click', () => {
    load.disabled = true;
    problem.textContent = CHECKING_TEXT;
    box.removeAttribute('aria-invalid');
    options.importCode(box.value).then(
      (result) => {
        if (!result.ok) return refuse(refusedText(result, options.inPlay));
        problem.textContent = '';
        options.onLoad(result.state);
      },
      () => refuse(refusedText({ ok: false, reason: 'damaged' }, options.inPlay)),
    );
  });
  const actions = el(doc, 'div');
  actions.className = 'actions';
  actions.append(load);
  part.append(heading, el(doc, 'p', options.inPlay ? IMPORT_TEXT_IN_PLAY : IMPORT_TEXT_TITLE), label, box, actions, problem);
  return part;
}

/** The pause menu's save code view: copy this game's code, and load one. */
export function createSaveCodePanel(doc: Document, options: SaveCodeOptions): HTMLElement {
  const panel = el(doc, 'div');
  panel.className = 'save-code';
  if (options.exportCode !== undefined) panel.append(exportPart(doc, options, options.exportCode));
  panel.append(importPart(doc, options));
  return panel;
}

/** The title screen's way to load a code, folded away so the title still starts play in one tap (R2). */
export function createTitleSaveCode(doc: Document, options: Omit<SaveCodeOptions, 'exportCode' | 'inPlay'>): HTMLDetailsElement {
  const details = el(doc, 'details');
  details.className = 'save-code-title';
  details.append(el(doc, 'summary', TITLE_SUMMARY), createSaveCodePanel(doc, { ...options, inPlay: false }));
  return details;
}
