// The pause menu: a modal dialog with Resume, Settings and a link to the model notes (R59), which
// opens beside the game so the run is kept. Game time stops while it is open (R16):
// the shell holds the 'menu' pause reason from `onOpen` until `onClose`. Esc closes it, as the
// browser does for any modal dialog, and the page behind it cannot be used while it is open.
// WebKit before 15.4 has no showModal: there the menu is shown by its open attribute and the shell
// closes it on Esc. Either way the pause is held only once the menu is on screen, so a menu that
// fails to open can never leave game time stopped.

import { createSettingsPanel, type SettingsPanelOptions } from './settings.ts';
import { notesLink } from './title.ts';

export interface PauseMenuOptions {
  readonly onOpen: () => void;
  readonly onClose: () => void;
  /** Called each time the settings view opens, so it shows the current record. */
  readonly settings: () => SettingsPanelOptions;
  /** Where the model notes page is, relative to the game page (see notesHref). */
  readonly notesHref: string;
}

export interface PauseMenu {
  readonly element: HTMLDialogElement;
  readonly open: boolean;
  show(): void;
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
    const notes = doc.createElement('p');
    notes.className = 'notes-link';
    notes.append(notesLink(doc, options.notesHref));
    body.replaceChildren(actions, notes);
    resume.focus();
  };
  const showSettings = () => {
    heading.textContent = 'Settings';
    const back = button(doc, 'Back', showMenu);
    body.replaceChildren(createSettingsPanel(doc, options.settings()).element, back);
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
    close,
  };
}
