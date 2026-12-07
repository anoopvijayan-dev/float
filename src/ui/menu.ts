// The pause menu: a modal dialog under the company name the player typed (moved here from play, so
// the slim status bar keeps its room, R84), with Resume, Settings, links to the model notes, the build record
// and the maker's LinkedIn profile (R59, R63), which open beside the game so the run is kept,
// Share my result (R63) and the save code, to copy the game or load another (R66). Game time stops while it is open (R16):
// the shell holds the 'menu' pause reason from `onOpen` until `onClose`. Esc closes it, as the
// browser does for any modal dialog, and the page behind it cannot be used while it is open.
// WebKit before 15.4 has no showModal: there the menu is shown by its open attribute and the shell
// closes it on Esc. Either way the pause is held only once the menu is on screen, so a menu that
// fails to open can never leave game time stopped.

import { SAVE_CODE_BUTTON } from './save-code.ts';
import { createSettingsPanel, type SettingsPanelOptions } from './settings.ts';
import { createLinks, createShareControl, type ShareDevice } from './share.ts';

export interface PauseMenuOptions {
  readonly onOpen: () => void;
  readonly onClose: () => void;
  /** Called each time the settings view opens, so it shows the current record. */
  readonly settings: () => SettingsPanelOptions;
  /** Where the model notes page is, relative to the game page (see notesHref). */
  readonly notesHref: string;
  /** Where the build record is, relative to the game page (see recordHref). */
  readonly recordHref: string;
  /** The text Share my result shares: the run as it stands (see shareText). */
  readonly shareText: () => string;
  /** The share sheet and clipboard it uses (see browserDevice). */
  readonly device: ShareDevice;
  /** Called each time the save code view opens (R66): copy this game's code, or load one. */
  readonly saveCode?: () => HTMLElement;
  /** The company name the player typed, or ''; the menu shows it under its heading, as text only. */
  readonly companyName?: () => string;
}

export interface PauseMenu {
  readonly element: HTMLDialogElement;
  readonly open: boolean;
  show(): void;
  /** Opens the menu straight at the save code view (the save warning's offer, R71, R72). */
  showSaveCode(): void;
  close(): void;
}

function button(doc: Document, label: string, onClick: () => void, className?: string): HTMLButtonElement {
  const el = doc.createElement('button');
  el.type = 'button';
  el.textContent = label;
  if (className !== undefined) el.className = className;
  el.addEventListener('click', onClick);
  return el;
}

export function createPauseMenu(doc: Document, options: PauseMenuOptions): PauseMenu {
  const element = doc.createElement('dialog');
  element.className = 'menu';
  element.setAttribute('aria-labelledby', 'menu-heading');
  const heading = doc.createElement('h2');
  heading.id = 'menu-heading';
  const body = doc.createElement('div');
  element.append(heading, body);

  const showMenu = () => {
    heading.textContent = 'Paused';
    const actions = doc.createElement('div');
    actions.className = 'actions';
    const resume = button(doc, 'Resume', close, 'primary');
    actions.append(resume, button(doc, 'Settings', showSettings));
    if (options.saveCode !== undefined) actions.append(button(doc, SAVE_CODE_BUTTON, showSaveCode));
    const share = createShareControl(doc, { text: options.shareText, device: options.device });
    const name = options.companyName?.() ?? '';
    const company = doc.createElement('p');
    company.className = 'company';
    // Shown as text only, never as markup (R67).
    company.textContent = name;
    company.hidden = name === '';
    body.replaceChildren(company, actions, createLinks(doc, options), share.element);
    resume.focus();
  };
  const showSettings = () => {
    heading.textContent = 'Settings';
    const back = button(doc, 'Back', showMenu);
    body.replaceChildren(createSettingsPanel(doc, options.settings()).element, back);
    heading.tabIndex = -1;
    heading.focus();
  };

  const showSaveCode = () => {
    if (options.saveCode === undefined) return;
    heading.textContent = SAVE_CODE_BUTTON;
    const back = button(doc, 'Back', showMenu);
    body.replaceChildren(options.saveCode(), back);
    heading.tabIndex = -1;
    heading.focus();
  };

  const native = typeof element.showModal === 'function' && typeof element.close === 'function';
  if (!native) {
    // Where <dialog> is not a real dialog, say what it is.
    element.setAttribute('role', 'dialog');
    element.setAttribute('aria-modal', 'true');
  }
  const isOpen = () => element.hasAttribute('open');
  let holding = false;
  const closed = () => {
    if (!holding) return;
    holding = false;
    options.onClose();
  };
  // A close event can arrive after the menu was opened again; it only counts while it is shut.
  element.addEventListener('close', () => {
    if (!isOpen()) closed();
  });

  function close(): void {
    if (!isOpen()) return;
    if (native) element.close();
    else {
      element.removeAttribute('open');
      closed();
    }
  }

  return {
    element,
    get open() {
      return isOpen();
    },
    show() {
      if (isOpen()) return;
      if (native) element.showModal();
      else element.setAttribute('open', '');
      holding = true;
      options.onOpen();
      showMenu();
    },
    showSaveCode() {
      this.show();
      showSaveCode();
    },
    close,
  };
}
