// The pause menu: a modal dialog with Resume and Settings. Game time stops while it is open (R16):
// the shell holds the 'menu' pause reason from `onOpen` until `onClose`. Esc closes it, as the
// browser does for any modal dialog, and the page behind it cannot be used while it is open.

import { createSettingsPanel, type SettingsPanelOptions } from './settings.ts';

export interface PauseMenuOptions {
  readonly onOpen: () => void;
  readonly onClose: () => void;
  /** Called each time the settings view opens, so it shows the current record. */
  readonly settings: () => SettingsPanelOptions;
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
    const resume = button(doc, 'Resume', () => element.close(), 'primary');
    actions.append(resume, button(doc, 'Settings', showSettings));
    body.replaceChildren(actions);
    resume.focus();
  };
  const showSettings = () => {
    heading.textContent = 'Settings';
    const back = button(doc, 'Back', showMenu);
    body.replaceChildren(createSettingsPanel(doc, options.settings()).element, back);
    heading.tabIndex = -1;
    heading.focus();
  };

  element.addEventListener('close', () => options.onClose());

  return {
    element,
    get open() {
      return element.open;
    },
    show() {
      if (element.open) return;
      options.onOpen();
      element.showModal();
      showMenu();
    },
    close() {
      if (element.open) element.close();
    },
  };
}
