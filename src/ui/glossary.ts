// The glossary in the panels (R60). A payments term in a panel's text is marked, the first time it
// appears where the player can see it in that panel, with a dotted underline (when that mark is
// removed or hidden, the next place the term shows is marked instead); hovering over it with a mouse, tapping it or
// moving keyboard focus to it shows its one-line definition in a tip beside it, over the panel,
// without leaving the panel. The tip appears only for the term the player pointed at: nothing the
// game does shows it, and it never pauses the game, moves focus, takes a tap meant for a control
// (it lets every pointer through) or sends a command. Another tap, a tap anywhere else, moving
// away, Esc or the panel closing puts it away.
//
// Marking keeps the panel's text as it was: a term is wrapped where it stands, or, when it is the
// whole text of an element such as a field's label, that element is marked itself, so what the
// panel says and how its parts are found are unchanged. Controls (buttons, links, form fields and
// their labels) and headings are left alone, so a term is never a control inside a control. The
// panels keep drawing their own text; the glossary follows what they draw.

import { GLOSSARY, type GlossaryEntry } from '../params/glossary.ts';

export interface TermMatch {
  readonly start: number;
  readonly end: number;
  readonly id: string;
}

export interface Run {
  readonly text: string;
  /** The glossary entry this run marks; absent for plain text. */
  readonly id?: string;
}

/** Where the glossary leaves text alone: controls, their labels, headings and what is marked already. */
export const GLOSSARY_SKIP = 'button, a, input, select, textarea, label, option, summary, h1, h2, h3, h4, h5, h6, [contenteditable], .term, .sheet-close, [data-no-glossary]';

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const patterns = new WeakMap<readonly GlossaryEntry[], { re: RegExp | null; byForm: Map<string, string>; forms: readonly string[] }>();
const WORD = /[\p{L}\p{N}]/u;

function patternFor(entries: readonly GlossaryEntry[]) {
  let p = patterns.get(entries);
  if (p === undefined) {
    const byForm = new Map<string, string>();
    for (const e of entries) for (const f of e.forms) byForm.set(f.toLowerCase(), e.id);
    // The longest form first, so a match at a place is the longest term that starts there. No
    // lookbehind (Safari before iOS 16.4 cannot build one): findTerms checks the character before.
    const forms = [...byForm.keys()].sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
    const re = forms.length === 0 ? null : new RegExp(`(?:${forms.map(escape).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
    p = { re, byForm, forms };
    patterns.set(entries, p);
  }
  return p;
}

/** The whole character (a surrogate pair too) just before `at`, or a space at the start. */
function codePointBefore(text: string, at: number): string {
  if (at === 0) return ' ';
  const low = text.charCodeAt(at - 1);
  const high = at >= 2 ? text.charCodeAt(at - 2) : 0;
  const start = low >= 0xdc00 && low <= 0xdfff && high >= 0xd800 && high <= 0xdbff ? at - 2 : at - 1;
  return String.fromCodePoint(text.codePointAt(start) as number);
}

/** Every term in `text`, left to right, each the longest that starts at its place, none overlapping. */
export function findTerms(text: string, entries: readonly GlossaryEntry[] = GLOSSARY): TermMatch[] {
  const { re, byForm, forms } = patternFor(entries);
  if (re === null) return [];
  const out: TermMatch[] = [];
  re.lastIndex = 0;
  for (let m = re.exec(text); m !== null; m = re.exec(text)) {
    // Inside a word is not a term: try again from the next character.
    if (WORD.test(codePointBefore(text, m.index))) {
      re.lastIndex = m.index + 1;
      continue;
    }
    const id = byForm.get(m[0].toLowerCase());
    if (id !== undefined) {
      out.push({ start: m.index, end: m.index + m[0].length, id });
      continue;
    }
    // Unicode case folding let a lookalike through ("ſ" for "s", the Kelvin sign for "k"): that is
    // not the form. Take the longest form that is really there, or move on by one character.
    const at = m.index;
    const real = forms.find((f) => text.slice(at, at + f.length).toLowerCase() === f && !WORD.test(String.fromCodePoint(text.codePointAt(at + f.length) ?? 32)));
    if (real !== undefined) out.push({ start: at, end: at + real.length, id: byForm.get(real) as string });
    re.lastIndex = real !== undefined ? at + real.length : at + 1;
  }
  return out;
}

/**
 * `text` as runs of plain text and terms, marking the first place each term appears and none that
 * `marked` (the terms the panel has marked already) holds. The runs join back to `text`.
 */
export function glossaryRuns(text: string, marked: ReadonlySet<string>, entries: readonly GlossaryEntry[] = GLOSSARY): Run[] {
  const runs: Run[] = [];
  const taken = new Set(marked);
  let plain = '';
  let at = 0;
  for (const m of findTerms(text, entries)) {
    if (taken.has(m.id)) continue;
    taken.add(m.id);
    plain += text.slice(at, m.start);
    if (plain !== '') runs.push({ text: plain });
    plain = '';
    runs.push({ text: text.slice(m.start, m.end), id: m.id });
    at = m.end;
  }
  plain += text.slice(at);
  if (plain !== '') runs.push({ text: plain });
  return runs;
}

/** The term `text` is, whole (spaces aside), or null when it holds anything more or no term. */
export function wholeTerm(text: string, entries: readonly GlossaryEntry[] = GLOSSARY): string | null {
  const trimmed = text.trim();
  const found = findTerms(trimmed, entries);
  return found.length === 1 && found[0].start === 0 && found[0].end === trimmed.length ? found[0].id : null;
}

export function entryFor(id: string, entries: readonly GlossaryEntry[] = GLOSSARY): GlossaryEntry | undefined {
  return entries.find((e) => e.id === id);
}

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** Gap between the term and its tip, and the least space kept between the tip and the viewport's edge, in CSS px. */
export const TIP_GAP = 6;
export const TIP_MARGIN = 8;

/**
 * Where the tip goes for a term at `anchor`: below it at its left edge, or above it when it does not
 * fit below, kept a margin inside the viewport; with room on neither side, below and held inside.
 * `cover` is the bottom edge of what is fixed over the top of the page (the slim bar in the compact
 * layout, which stays in view while a panel is open, R84): the tip is kept a margin below it, never
 * over it, even when that leaves too little room for the whole tip.
 */
export function tipPlacement(anchor: Box, tip: { width: number; height: number }, viewport: { width: number; height: number }, cover = 0): { left: number; top: number; side: 'below' | 'above' } {
  const left = Math.max(TIP_MARGIN, Math.min(anchor.left, viewport.width - tip.width - TIP_MARGIN));
  const highest = Math.max(0, cover) + TIP_MARGIN;
  const below = anchor.bottom + TIP_GAP;
  if (below + tip.height <= viewport.height - TIP_MARGIN && below >= highest) return { left, top: below, side: 'below' };
  const above = anchor.top - TIP_GAP - tip.height;
  if (above >= highest) return { left, top: above, side: 'above' };
  return { left, top: Math.max(highest, Math.min(below, viewport.height - TIP_MARGIN - tip.height)), side: 'below' };
}

export interface Glossary {
  /** The tip, which the glossary puts in the page itself. */
  readonly tip: HTMLElement;
  /** Marks the terms in `panel`'s text and follows what it draws from now on. */
  attach(panel: HTMLElement): void;
  /** The id of the term whose definition shows now, or null. */
  readonly showing: string | null;
  hide(): void;
}

type Mode = 'hover' | 'focus' | 'pinned';

export const TIP_ID = 'glossary-tip';

export interface GlossaryOptions {
  /** The bottom edge of what is fixed over the top of the page (the slim bar), in CSS px; 0 for none. */
  topCover?(): number;
}

export function createGlossary(doc: Document, entries: readonly GlossaryEntry[] = GLOSSARY, options: GlossaryOptions = {}): Glossary {
  const win = doc.defaultView as Window;
  const tip = doc.createElement('div');
  tip.className = 'glossary-tip';
  tip.id = TIP_ID;
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  const tipTerm = doc.createElement('strong');
  const tipText = doc.createElement('span');
  tip.append(tipTerm, doc.createTextNode(': '), tipText);
  let anchor: HTMLElement | null = null;
  let mode: Mode | null = null;

  const place = () => {
    if (anchor === null) return;
    const box = anchor.getBoundingClientRect();
    if (!anchor.isConnected || (box.width === 0 && box.height === 0)) return hide();
    // Measured from the left edge, so its width is its own and not what room is left where it was.
    tip.style.left = '0px';
    tip.style.top = '0px';
    const size = tip.getBoundingClientRect();
    const at = tipPlacement(box, size, { width: doc.documentElement.clientWidth || win.innerWidth, height: win.innerHeight }, options.topCover?.() ?? 0);
    tip.style.left = `${Math.round(at.left)}px`;
    tip.style.top = `${Math.round(at.top)}px`;
    tip.dataset.side = at.side;
  };
  const show = (term: HTMLElement, how: Mode) => {
    const entry = entryFor(term.dataset.term ?? '', entries);
    if (entry === undefined) return;
    if (anchor !== null && anchor !== term) anchor.removeAttribute('aria-describedby');
    anchor = term;
    mode = how;
    if (tipTerm.textContent !== entry.term) tipTerm.textContent = entry.term;
    if (tipText.textContent !== entry.definition) tipText.textContent = entry.definition;
    term.setAttribute('aria-describedby', TIP_ID);
    if (!tip.isConnected) doc.body.append(tip);
    tip.hidden = false;
    place();
  };
  function hide() {
    anchor?.removeAttribute('aria-describedby');
    anchor = null;
    mode = null;
    tip.hidden = true;
  }

  const termOf = (target: EventTarget | null, panel: HTMLElement): HTMLElement | null => {
    if (!(target instanceof Element)) return null;
    const term = target.closest<HTMLElement>('.term[data-term]');
    return term !== null && panel.contains(term) ? term : null;
  };

  // Put away by a press anywhere but the term, by Esc (which then does nothing else, so it does
  // not also pause), and kept beside its term as the page scrolls or the viewport changes.
  doc.addEventListener(
    'pointerdown',
    (event) => {
      if (anchor !== null && !(event.target instanceof Node && anchor.contains(event.target))) hide();
    },
    true,
  );
  doc.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || anchor === null || event.defaultPrevented) return;
      event.preventDefault();
      hide();
    },
    true,
  );
  doc.addEventListener('scroll', place, { capture: true, passive: true });
  win.addEventListener('resize', place);

  // Hidden by the panel: a hidden element between `el` and the panel (what is outside the panel is
  // not the panel's to hide, so a desk hidden in the 3D view does not stop its panels being marked).
  const hiddenWithin = (el: Element | null, panel: HTMLElement) => {
    for (let e = el; e !== null && e !== panel; e = e.parentElement) if (e instanceof HTMLElement && e.hidden) return true;
    return false;
  };
  const visibleMarks = (panel: HTMLElement) => [...panel.querySelectorAll<HTMLElement>('.term[data-term]')].filter((el) => !hiddenWithin(el, panel));
  // A term is marked once where the player can see it. Text the panel hides is left for when it shows.
  const mark = (root: Node, panel: HTMLElement) => {
    const marked = new Set<string>();
    for (const el of visibleMarks(panel)) marked.add(el.dataset.term as string);
    const texts: Text[] = [];
    const walker = doc.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
    if (root.nodeType === 3) texts.push(root as Text);
    for (let n = walker.nextNode(); n !== null; n = walker.nextNode()) texts.push(n as Text);
    for (const text of texts) {
      const parent = text.parentElement;
      if (parent === null || !panel.contains(parent) || parent.closest(GLOSSARY_SKIP) !== null || hiddenWithin(parent, panel)) continue;
      if (text.data.trim() === '') continue;
      const runs = glossaryRuns(text.data, marked, entries);
      const terms = runs.filter((r) => r.id !== undefined);
      if (terms.length === 0) continue;
      // The whole text of an element (a field's label): mark the element itself.
      if (parent !== panel && parent.childNodes.length === 1 && wholeTerm(text.data, entries) === terms[0].id) {
        decorate(parent, terms[0].id as string, true);
        marked.add(terms[0].id as string);
        continue;
      }
      const fragment = doc.createDocumentFragment();
      for (const run of runs) {
        if (run.id === undefined) {
          fragment.append(doc.createTextNode(run.text));
          continue;
        }
        const span = doc.createElement('span');
        span.textContent = run.text;
        decorate(span, run.id, false);
        fragment.append(span);
        marked.add(run.id);
      }
      text.replaceWith(fragment);
    }
  };
  const decorate = (el: HTMLElement, id: string, whole: boolean) => {
    const entry = entryFor(id, entries) as GlossaryEntry;
    el.classList.add('term');
    if (whole) el.classList.add('term-whole');
    el.dataset.term = id;
    el.tabIndex = 0;
    el.setAttribute('aria-description', entry.definition);
  };
  // An element marked whole whose text changed is no longer that term.
  const unmark = (el: HTMLElement) => {
    if (anchor === el) hide();
    el.classList.remove('term', 'term-whole');
    delete el.dataset.term;
    el.removeAttribute('tabindex');
    el.removeAttribute('aria-description');
  };

  // When hidden parts show again a term can be marked twice where the player sees it: keep the first.
  const dedupe = (panel: HTMLElement) => {
    const seen = new Set<string>();
    for (const el of visibleMarks(panel)) {
      const id = el.dataset.term as string;
      if (!seen.has(id)) {
        seen.add(id);
        continue;
      }
      if (el.classList.contains('term-whole')) unmark(el);
      else {
        if (anchor === el) hide();
        el.replaceWith(doc.createTextNode(el.textContent ?? ''));
      }
    }
  };
  const holdsMark = (n: Node) => n instanceof Element && (n.matches('.term') || n.querySelector('.term') !== null);

  return {
    tip,
    get showing() {
      return anchor === null ? null : (anchor.dataset.term ?? null);
    },
    hide,
    attach(panel) {
      const drawn = () => !panel.hidden;
      const observer = new MutationObserver((records) => {
        if (!drawn()) {
          if (anchor !== null && panel.contains(anchor)) hide();
          observer.takeRecords();
          return;
        }
        const roots = new Set<Node>();
        // A mark went, was hidden or shown again, or stopped being its term: the term may still show
        // elsewhere in the panel, so the whole panel is marked again.
        let whole = false;
        for (const r of records) {
          if (r.type === 'attributes') {
            whole = true;
            continue;
          }
          const target = r.target instanceof Element ? r.target : r.target.parentElement;
          if (target instanceof HTMLElement && target.classList.contains('term-whole') && wholeTerm(target.textContent ?? '', entries) !== target.dataset.term) {
            unmark(target);
            whole = true;
          }
          if (r.type === 'characterData') roots.add(r.target);
          else {
            for (const n of r.addedNodes) roots.add(n);
            for (const n of r.removedNodes) if (holdsMark(n)) whole = true;
          }
        }
        // The term it shows went, or was hidden, with what the panel drew.
        if (anchor !== null && panel.contains(anchor) && (anchor.closest('[hidden]') !== null || !anchor.classList.contains('term'))) hide();
        if (anchor !== null && !anchor.isConnected) hide();
        if (whole) {
          dedupe(panel);
          mark(panel, panel);
        } else for (const root of roots) if (root.isConnected && panel.contains(root)) mark(root, panel);
        // What marking changed is the glossary's own work, not the panel's.
        observer.takeRecords();
        if (anchor !== null) place();
      });
      observer.observe(panel, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
      if (drawn()) {
        mark(panel, panel);
        observer.takeRecords();
      }
      panel.addEventListener('pointerover', (event) => {
        if (event.pointerType !== 'mouse') return;
        const term = termOf(event.target, panel);
        if (term !== null && !(anchor === term && mode === 'pinned')) show(term, anchor === term && mode !== null ? mode : 'hover');
      });
      panel.addEventListener('pointerout', (event) => {
        if (event.pointerType !== 'mouse' || anchor === null || mode !== 'hover') return;
        const term = termOf(event.target, panel);
        if (term === anchor && !(event.relatedTarget instanceof Node && anchor.contains(event.relatedTarget))) hide();
      });
      // A tap or click shows the definition and keeps it; the same again puts it away.
      panel.addEventListener('click', (event) => {
        const term = termOf(event.target, panel);
        if (term === null) return;
        if (anchor === term && mode === 'pinned') hide();
        else show(term, 'pinned');
      });
      panel.addEventListener('focusin', (event) => {
        const term = termOf(event.target, panel);
        if (term !== null && anchor !== term) show(term, 'focus');
      });
      panel.addEventListener('focusout', (event) => {
        const term = termOf(event.target, panel);
        if (term !== null && term === anchor) hide();
      });
    },
  };
}
