// The warning in play when the game is not being saved (R71, R72). When browser storage is missing or
// full, it says the game goes on but progress will not survive closing the page, and offers the save
// code. When another tab has taken the save over, it says this tab has stopped saving, offers the
// save code, and lets the player make this tab the one that saves instead. A polite, non-modal note,
// as the backup notice: it never stops the game. Shown as text only.

import type { SaveStatus } from '../save/tabs.ts';

export const UNAVAILABLE_HEADING = 'Your progress is not being saved';
export const UNAVAILABLE_TEXT =
  'This browser is not letting the game save: its storage is turned off or full. You can keep playing, but progress will not survive closing this page. Copy a save code to keep it.';
export const OTHER_TAB_HEADING = 'This game is saving in another tab';
export const OTHER_TAB_TEXT =
  'The same saved game is open in another tab, which was used more recently, so only that tab saves. This tab has stopped saving: progress here will not survive closing this page unless you copy a save code or save this tab instead.';
export const SAVE_CODE_ACTION = 'Get a save code';
export const SAVE_HERE_ACTION = 'Save this tab instead';
export const DISMISS_ACTION = 'Got it';

export interface SaveWarningOptions {
  /** Opens the save code view (the pause menu's). */
  readonly openSaveCode: () => void;
  /** Makes this tab the one that saves again (R72). */
  readonly saveHere: () => void;
}

export interface SaveWarning {
  readonly element: HTMLElement;
  /** Follows the saving status: shown for `unavailable` and `other-tab`, hidden otherwise. */
  update(status: SaveStatus): void;
}

function button(doc: Document, label: string, onClick: () => void): HTMLButtonElement {
  const b = doc.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

export function createSaveWarning(doc: Document, options: SaveWarningOptions): SaveWarning {
  const element = doc.createElement('aside');
  element.className = 'save-warning';
  element.hidden = true;
  element.setAttribute('role', 'status');
  element.setAttribute('aria-labelledby', 'save-warning-heading');
  const heading = doc.createElement('h2');
  heading.id = 'save-warning-heading';
  const body = doc.createElement('p');
  const saveHere = button(doc, SAVE_HERE_ACTION, () => options.saveHere());
  const actions = doc.createElement('div');
  actions.className = 'actions';
  actions.append(
    button(doc, SAVE_CODE_ACTION, () => options.openSaveCode()),
    saveHere,
    button(doc, DISMISS_ACTION, () => {
      element.hidden = true;
    }),
  );
  element.append(heading, body, actions);
  // The status last shown: a dismissed warning comes back only when the reason changes, not at every
  // failed save.
  let shown: SaveStatus = 'idle';
  return {
    element,
    update(status) {
      if (status !== 'unavailable' && status !== 'other-tab') {
        element.hidden = true;
        shown = status;
        return;
      }
      if (status === shown) return;
      shown = status;
      const otherTab = status === 'other-tab';
      heading.textContent = otherTab ? OTHER_TAB_HEADING : UNAVAILABLE_HEADING;
      body.textContent = otherTab ? OTHER_TAB_TEXT : UNAVAILABLE_TEXT;
      saveHere.hidden = !otherTab;
      element.hidden = false;
    },
  };
}
