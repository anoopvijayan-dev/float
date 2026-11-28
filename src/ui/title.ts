// The title screen (R2): what the game is in one line, the simplified label, the personal-project
// credit, a link to the model notes (R59), an optional company name (R75) and one tap to start or
// continue. Everything here is set as text, never as markup.

import { MAX_COMPANY_NAME_LENGTH } from '../sim/core.ts';

export const TITLE = 'Fintech founder';
export const PITCH = 'Start a payments company in a garage, then hire staff who run your rules.';
export const SIMPLIFIED_LABEL = "Simplified: not any real processor's, card network's or bank's rules";
export const CREDIT = 'A personal project by its maker. No employer or vendor is behind it.';
export const PREVIEW_NOTE = 'Preview build. Not launched yet.';
export const NOTES_LINK_TEXT = 'Model notes: what the game simplifies';

/**
 * The model notes page (/notes/) relative to the game page: the game is at /play/ before launch
 * and at the root after it (R80).
 */
export function notesHref(launched: boolean): string {
  return launched ? 'notes/' : '../notes/';
}

/**
 * A link to the notes page that opens beside the game, so following it never loses progress (R59).
 * Shared by the title screen, the pause menu and the time notice.
 */
export function notesLink(doc: Document, href: string, label = NOTES_LINK_TEXT): HTMLAnchorElement {
  const link = doc.createElement('a');
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = label;
  return link;
}

export interface TitleOptions {
  /** A saved game can be continued. */
  readonly canContinue: boolean;
  readonly preview: boolean;
  /** Where the model notes page is, relative to the game page (see notesHref). */
  readonly notesHref: string;
  /**
   * Starts a new game; the name is trimmed and may be empty. Returns why the name was refused, and
   * then the title screen stays, says why, and lets the player change it and start again.
   */
  readonly onStart: (companyName: string) => string | null;
  readonly onContinue: () => void;
}

export interface TitleScreen {
  readonly element: HTMLElement;
}

function text<K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, content: string, className?: string): HTMLElementTagNameMap[K] {
  const el = doc.createElement(tag);
  el.textContent = content;
  if (className !== undefined) el.className = className;
  return el;
}

function notesParagraph(doc: Document, href: string): HTMLParagraphElement {
  const p = doc.createElement('p');
  p.className = 'notes-link';
  p.append(notesLink(doc, href));
  return p;
}

export function createTitle(doc: Document, options: TitleOptions): TitleScreen {
  const element = doc.createElement('section');
  element.className = 'title';
  element.setAttribute('aria-labelledby', 'title-heading');
  const heading = text(doc, 'h1', TITLE);
  heading.id = 'title-heading';

  const form = doc.createElement('form');
  form.className = 'title-form';
  form.noValidate = true;
  const label = text(doc, 'label', 'Company name (optional)');
  label.htmlFor = 'company-name';
  const input = doc.createElement('input');
  input.id = 'company-name';
  input.type = 'text';
  input.name = 'company';
  input.maxLength = MAX_COMPANY_NAME_LENGTH;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.placeholder = 'Your company';
  const hint = text(doc, 'p', 'Kept only on this device.', 'hint');

  const actions = doc.createElement('div');
  actions.className = 'actions';
  let started = false;
  const once = (run: () => void) => () => {
    if (started) return;
    started = true;
    run();
  };
  const problem = text(doc, 'p', '', 'problem');
  problem.id = 'company-name-problem';
  problem.setAttribute('role', 'alert');
  const start = () => {
    if (started) return;
    started = true;
    const refused = options.onStart(input.value.trim());
    if (refused === null) return;
    started = false;
    problem.textContent = refused;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', problem.id);
    input.focus();
  };
  if (options.canContinue) {
    const resume = text(doc, 'button', 'Continue', 'primary');
    resume.type = 'button';
    resume.addEventListener('click', once(options.onContinue));
    const fresh = text(doc, 'button', 'New game');
    fresh.type = 'submit';
    actions.append(resume, fresh);
  } else {
    const begin = text(doc, 'button', 'Start', 'primary');
    begin.type = 'submit';
    actions.append(begin);
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    start();
  });
  form.append(label, input, hint, problem, actions);

  element.append(
    heading,
    text(doc, 'p', PITCH, 'pitch'),
    text(doc, 'p', SIMPLIFIED_LABEL, 'label'),
    text(doc, 'p', CREDIT, 'credit'),
    ...(options.preview ? [text(doc, 'p', PREVIEW_NOTE)] : []),
    notesParagraph(doc, options.notesHref),
    form,
  );
  return { element };
}
