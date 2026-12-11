// What every work panel has (R8, R60, R86): the button in the station list that opens and closes
// it, its own one-tap Close for when it is a sheet, and the glossary, which marks the payments
// terms in whatever the panel draws and shows a term's one-line definition on tap or hover without
// leaving the panel. One glossary serves the whole page, so one tip shows at a time.

import { createGlossary, type Glossary } from './glossary.ts';

const glossaries = new WeakMap<Document, Glossary>();

/**
 * The bottom of the slim bar while the compact layout fixes it over the top of the page (R84), so a
 * definition never covers the time, cash and cutoff; 0 in the full layout, where nothing is fixed.
 */
export function slimBarBottom(doc: Document): number {
  if (doc.documentElement.dataset.layout !== 'compact') return 0;
  return doc.querySelector('.slim-bar')?.getBoundingClientRect().bottom ?? 0;
}

/** The page's glossary, made the first time a panel asks for it. */
export function glossaryFor(doc: Document): Glossary {
  let glossary = glossaries.get(doc);
  if (glossary === undefined) {
    glossary = createGlossary(doc, undefined, { topCover: () => slimBarBottom(doc) });
    glossaries.set(doc, glossary);
  }
  return glossary;
}

export interface Togglable {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
}

export interface Toggle {
  readonly button: HTMLButtonElement;
  /** The Close at the top of the panel, drawn when the panel is a sheet (R86). */
  readonly sheetClose: HTMLButtonElement;
  readonly name: string;
  readonly panel: Togglable;
  /** Opens or closes the panel and says so on the button. */
  set(open: boolean): void;
}

export interface ToggleHooks {
  /** The player opened the panel from its button. */
  readonly onOpen?: () => void;
  /** The panel opened or closed, by any route. */
  readonly onSet?: (open: boolean) => void;
  /** The player closed the panel with the Close at its top. */
  readonly onSheetClose?: () => void;
}

/** A sheet's own one-tap Close, named for what it closes (R86). */
export function sheetCloseButton(doc: Document, name: string): HTMLButtonElement {
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'sheet-close';
  button.textContent = 'Close';
  button.setAttribute('aria-label', `Close ${name}`);
  return button;
}

/** The button that opens and closes a panel; the panel gets its sheet Close and the glossary. */
export function toggleButton(doc: Document, name: string, panel: Togglable, hooks: ToggleHooks = {}): Toggle {
  const button = doc.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-controls', panel.element.id);
  const set = (open: boolean) => {
    panel.setOpen(open);
    button.textContent = open ? 'Close' : 'Open';
    button.setAttribute('aria-label', `${open ? 'Close' : 'Open'} ${name}`);
    button.setAttribute('aria-expanded', String(open));
    hooks.onSet?.(open);
  };
  set(false);
  button.addEventListener('click', () => {
    set(!panel.open);
    if (panel.open) hooks.onOpen?.();
  });
  const sheetClose = sheetCloseButton(doc, name);
  sheetClose.addEventListener('click', () => {
    set(false);
    hooks.onSheetClose?.();
  });
  panel.element.prepend(sheetClose);
  glossaryFor(doc).attach(panel.element);
  return { button, sheetClose, name, panel, set };
}
