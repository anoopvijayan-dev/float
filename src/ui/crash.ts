// The crash recovery screen (R83), shown in place of play once an unhandled error has stopped the
// game (app/errors.ts). It reloads from the last save, or starts again when this browser holds no
// save, and it always offers the title screen too, so a save that stops the game again as it loads
// is never a trap: from the title screen the player starts a new game or loads a save code (F3). It
// offers the error report to copy. The report is shown as it will be copied, so the
// player can see it holds only the error, the build id, the browser and the seed. It is copied to
// the clipboard or selected in its box to copy by hand, never shared or sent. Everything is set as
// text, never as markup.

import type { ShareDevice } from './share.ts';

export const CRASH_HEADING = 'Something went wrong';
export const CRASH_TEXT = 'An error stopped the game. Nothing has been sent anywhere: the error report below stays on this device unless you copy it.';
export const RELOAD_TEXT = 'Reload from last save';
export const START_AGAIN_TEXT = 'Start again';
export const TITLE_TEXT = 'Back to the title screen';
export const AGAIN_TEXT = 'The game stopped again after reloading this save. You can go back to the title screen to start a new game or load a save code.';
export const NO_SAVE_TEXT = 'There is no save in this browser, so the game starts again from the title screen.';
export const COPY_REPORT_TEXT = 'Copy error report';
export const REPORT_LABEL = 'Error report';
export const REPORT_COPIED_TEXT = 'Copied the error report.';
export const REPORT_BY_HAND_TEXT = 'Select the report in the box and copy it.';

export interface CrashOptions {
  /** The error report's text (app/errors.ts reportText). */
  readonly report: string;
  /** What the reload picks up, as the title screen's Continue says it; null when there is no save. */
  readonly lastSave: string | null;
  /** This page was loaded by the screen's reload into the save, and stopped again. */
  readonly again: boolean;
  readonly onReload: () => void;
  /** Reloads to the title screen, leaving the save as it is. */
  readonly onTitle: () => void;
  readonly device: ShareDevice;
}

export interface CrashScreen {
  readonly element: HTMLElement;
  /** What pressing Copy error report does; resolves once the outcome is shown. */
  copy(): Promise<void>;
}

export function createCrashScreen(doc: Document, options: CrashOptions): CrashScreen {
  const element = doc.createElement('section');
  element.className = 'crash';
  element.setAttribute('role', 'alertdialog');
  element.setAttribute('aria-labelledby', 'crash-heading');
  const heading = doc.createElement('h2');
  heading.id = 'crash-heading';
  heading.tabIndex = -1;
  heading.textContent = CRASH_HEADING;
  const text = doc.createElement('p');
  text.textContent = CRASH_TEXT;
  const save = doc.createElement('p');
  save.textContent = options.lastSave ?? NO_SAVE_TEXT;
  const reload = doc.createElement('button');
  reload.type = 'button';
  reload.textContent = options.lastSave === null ? START_AGAIN_TEXT : RELOAD_TEXT;
  reload.addEventListener('click', () => options.onReload());
  const title = doc.createElement('button');
  title.type = 'button';
  title.textContent = TITLE_TEXT;
  title.addEventListener('click', () => options.onTitle());
  const again = doc.createElement('p');
  again.textContent = AGAIN_TEXT;
  const label = doc.createElement('label');
  label.htmlFor = 'crash-report';
  label.textContent = REPORT_LABEL;
  const box = doc.createElement('textarea');
  box.id = 'crash-report';
  box.readOnly = true;
  box.spellcheck = false;
  box.value = options.report;
  const copyButton = doc.createElement('button');
  copyButton.type = 'button';
  copyButton.textContent = COPY_REPORT_TEXT;
  const status = doc.createElement('p');
  status.setAttribute('role', 'status');
  const copy = async () => {
    const writeText = options.device.clipboard?.writeText;
    if (typeof writeText === 'function') {
      try {
        await writeText(options.report);
        status.textContent = REPORT_COPIED_TEXT;
        return;
      } catch {
        // Refused, as in some in-app browsers: the box is left.
      }
    }
    box.focus();
    box.select();
    status.textContent = REPORT_BY_HAND_TEXT;
  };
  copyButton.addEventListener('click', () => void copy());
  const actions = doc.createElement('div');
  actions.className = 'actions';
  if (options.lastSave === null) actions.append(reload, copyButton);
  else if (options.again) actions.append(title, reload, copyButton);
  else actions.append(reload, title, copyButton);
  element.append(heading, text, ...(options.again && options.lastSave !== null ? [again] : []), save, actions, status, label, box);
  return { element, copy };
}
