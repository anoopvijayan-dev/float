// The glossary (R60): a one-line definition for each payments term the panels use, found in a
// panel's text by its forms (whole words, any case, the longest first), marked once per panel, and
// shown in a tip placed beside the term without leaving the panel. Exact positions, exact runs and
// both sides of every comparison in the placement.
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { DEFINITION_MAX_CHARS, GLOSSARY, type GlossaryEntry } from '../../src/params/glossary.ts';
import { PARAMS } from '../../src/params/params.ts';
import { formatClockTime } from '../../src/ui/format.ts';
import { slimBarBottom } from '../../src/ui/panel-base.ts';
import { GLOSSARY_SKIP, entryFor, findTerms, glossaryRuns, tipPlacement, wholeTerm } from '../../src/ui/glossary.ts';

const ids = (text: string) => findTerms(text).map((m) => [m.start, m.end, m.id]);

describe('the glossary entries (R60)', () => {
  it('has a unique id and term, and no form claimed by two entries', () => {
    const seen = new Set<string>();
    for (const e of GLOSSARY) {
      expect(seen.has(e.id), e.id).toBe(false);
      seen.add(e.id);
      expect(e.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
    expect(new Set(GLOSSARY.map((e) => e.term.toLowerCase())).size).toBe(GLOSSARY.length);
    const forms = GLOSSARY.flatMap((e) => e.forms.map((f) => f.toLowerCase()));
    expect(new Set(forms).size).toBe(forms.length);
  });

  it('finds every entry by its own term', () => {
    for (const e of GLOSSARY) {
      expect(e.forms.length, e.id).toBeGreaterThan(0);
      for (const f of e.forms) expect(f, e.id).toBe(f.trim());
      expect(findTerms(e.term).map((m) => m.id), e.id).toEqual([e.id]);
      for (const f of e.forms) expect(findTerms(f), `${e.id}: ${f}`).toEqual([{ start: 0, end: f.length, id: e.id }]);
    }
  });

  it('gives each a one-line definition: one sentence, a full stop, no line break, at most the limit', () => {
    expect(DEFINITION_MAX_CHARS).toBe(150);
    for (const e of GLOSSARY) {
      const d = e.definition;
      expect(d, e.id).not.toMatch(/[\r\n]/);
      expect(d.length, e.id).toBeLessThanOrEqual(DEFINITION_MAX_CHARS);
      expect(d.length, e.id).toBeGreaterThan(20);
      expect(d, e.id).toMatch(/^[A-Z3].*[^.]\.$/);
      // One sentence: no full stop, question or exclamation mark before the end.
      expect(d.slice(0, -1), e.id).not.toMatch(/[.?!]\s/);
    }
  });

  it('carries no figures, so it cannot drift from the parameter file (P12)', () => {
    for (const e of GLOSSARY) expect(e.definition.replace(/3-D Secure/g, ''), e.id).not.toMatch(/\d/);
  });

  it('is written in UK English', () => {
    const us = /\b(authoriz|capitaliz|organiz|recogniz|realiz|minimiz|maximiz|prioritiz|apologiz|color|favor|behavior|center\b|canceled|fulfill\b)/i;
    for (const e of GLOSSARY) {
      expect(e.definition, e.id).not.toMatch(us);
      expect(e.term, e.id).not.toMatch(us);
    }
  });

  it('covers the words with one meaning, and keeps reserve and collateral apart', () => {
    const words = ['authorisation', 'capture', 'settlement batch', 'payout', 'chargeback', 'representment', 'pre-arbitration', 'refund', 'chargeback ratio', 'monitoring period', 'reserve', 'collateral'];
    for (const w of words) expect(findTerms(w).length, w).toBe(1);
    // The design's two that need care: reserve is the merchant's money, collateral is yours.
    expect(entryFor('reserve')!.definition).toMatch(/^The merchant’s money that you hold/);
    expect(entryFor('collateral')!.definition).toMatch(/^Your own money held by the sponsor bank/);
  });

  it('looks entries up by id, and nothing for an unknown id', () => {
    expect(entryFor('chargeback')?.term).toBe('Chargeback');
    expect(entryFor('three-d-secure')?.term).toBe('3-D Secure');
    expect(entryFor('nothing-here')).toBeUndefined();
  });

  it('names the parameters it stands beside without quoting them: the cutoff is the end of the business day', () => {
    // The cutoff's time comes from params; the glossary describes it in words only.
    const cutoff = formatClockTime(PARAMS.clock.cutoffMinute);
    expect(cutoff).toBe('17:00');
    for (const e of GLOSSARY) expect(e.definition, e.id).not.toContain(cutoff);
    expect(entryFor('settlement-cutoff')!.definition).toMatch(/^The end of the business day/);
  });
});

describe('findTerms (R60)', () => {
  it('finds a term with its exact span', () => {
    expect(ids('A chargeback lands.')).toEqual([[2, 12, 'chargeback']]);
    expect(ids('chargeback')).toEqual([[0, 10, 'chargeback']]);
    expect(ids('Run settlement')).toEqual([[4, 14, 'settlement']]);
  });

  it('matches regardless of case, and finds plural and listed forms', () => {
    expect(ids('Chargebacks')).toEqual([[0, 11, 'chargeback']]);
    expect(ids('CHARGEBACK')).toEqual([[0, 10, 'chargeback']]);
    expect(ids('it was refunded')).toEqual([[7, 15, 'refund']]);
    expect(ids('3ds says')).toEqual([[0, 3, 'three-d-secure']]);
  });

  it('takes the longest term at a place', () => {
    expect(ids('The chargeback ratio is high')).toEqual([[4, 20, 'chargeback-ratio']]);
    expect(ids('a chargeback fee')).toEqual([[2, 16, 'chargeback-fee']]);
    expect(ids('Rolling reserve held')).toEqual([[0, 15, 'rolling-reserve']]);
    expect(ids('before the settlement cutoff')).toEqual([[11, 28, 'settlement-cutoff']]);
    expect(ids('Reconciliation breaks')).toEqual([[0, 21, 'reconciliation-break']]);
    expect(ids('Reconciliation')).toEqual([[0, 14, 'reconciliation']]);
  });

  it('matches whole words only, with letters and digits on either side ruling a match out', () => {
    expect(ids('chargebackx')).toEqual([]);
    expect(ids('xchargeback')).toEqual([]);
    expect(ids('2chargeback')).toEqual([]);
    expect(ids('chargeback2')).toEqual([]);
    expect(ids('reserved')).toEqual([]);
    expect(ids('arbitration')).toEqual([]);
    expect(ids('premargin')).toEqual([]);
    // Punctuation and spaces are edges.
    expect(ids('(chargeback)')).toEqual([[1, 11, 'chargeback']]);
    expect(ids('chargeback’s fee')).toEqual([[0, 10, 'chargeback']]);
    expect(ids('Margin: £0.50')).toEqual([[0, 6, 'margin']]);
    expect(ids('é margin')).toEqual([[2, 8, 'margin']]);
    expect(ids('émargin')).toEqual([]);
  });

  it('finds several terms in order and none in plain text', () => {
    expect(ids('A refund is not a chargeback.')).toEqual([
      [2, 8, 'refund'],
      [18, 28, 'chargeback'],
    ]);
    expect(ids('chargeback chargeback')).toEqual([
      [0, 10, 'chargeback'],
      [11, 21, 'chargeback'],
    ]);
    expect(ids('Nothing waiting.')).toEqual([]);
    expect(ids('')).toEqual([]);
  });

  it('reads a list of entries other than the game’s own', () => {
    const entries: GlossaryEntry[] = [
      { id: 'a', term: 'Ab', forms: ['ab'], definition: 'A.' },
      { id: 'b', term: 'Ab cd', forms: ['ab cd'], definition: 'B.' },
    ];
    expect(findTerms('ab cd ab', entries)).toEqual([
      { start: 0, end: 5, id: 'b' },
      { start: 6, end: 8, id: 'a' },
    ]);
    expect(findTerms('ab cd', [])).toEqual([]);
  });
});

describe('findTerms against an independent scan (R60, hardening)', () => {
  // A plain left-to-right scan: at each place with no letter or digit before it, the longest form
  // whose text lowercases to it and has no letter or digit after it. Seed 20261211 found the
  // regex's Unicode case folding matching "reserveſ" (long s) as "reserves" with no entry id.
  const forms = GLOSSARY.flatMap((e) => e.forms.map((f) => [f.toLowerCase(), e.id] as const)).sort((a, b) => b[0].length - a[0].length);
  const wordy = (c: number | undefined) => c !== undefined && /[\p{L}\p{N}]/u.test(String.fromCodePoint(c));
  const prevCp = (t: string, i: number) => (i === 0 ? undefined : i >= 2 && /[\uDC00-\uDFFF]/.test(t[i - 1]) ? t.codePointAt(i - 2) : t.codePointAt(i - 1));
  function scan(t: string) {
    const out: string[] = [];
    for (let i = 0; i < t.length; ) {
      const hit = wordy(prevCp(t, i)) ? undefined : forms.find(([f]) => t.slice(i, i + f.length).toLowerCase() === f && !wordy(t.codePointAt(i + f.length)));
      if (hit === undefined) i += 1;
      else {
        out.push(`${i}-${i + hit[0].length}-${hit[1]}`);
        i += hit[0].length;
      }
    }
    return out;
  }

  it('agrees on 3000 generated texts, lookalike letters included (seed 20261211)', () => {
    const pieces = ['chargeback', 'Chargebacks', 'chargeback ratio', 'CHARGEBACK FEE', 'ratio', 'refund', 'refunded', 'x', 'é', ' ', '  ', '.', '-', '’s', 'reserve', 'rolling reserve', 'settlement', 'cutoff', 'settlement cutoff', '3-D Secure', '3ds', '2', 'pre-arbitration', 'arbitration', 'early warning', 'early-warning threshold', '\n', '\u212A', '\u017F', 'İ', '😀', 'card network', 'networks', 'un', 'settled', 'unsettled funds', 'issuing bank'];
    let seed = 20261211;
    const next = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31);
    for (let n = 0; n < 3000; n++) {
      const text = Array.from({ length: next() % 14 }, () => pieces[next() % pieces.length]).join(next() % 3 === 0 ? '' : ' ');
      const found = findTerms(text);
      expect(found.map((m) => `${m.start}-${m.end}-${m.id}`), JSON.stringify(text)).toEqual(scan(text));
      for (const m of found) expect(entryFor(m.id), JSON.stringify(text)).toBeDefined();
    }
  });

  it('takes a lookalike letter for no term, and still finds the real one beside it', () => {
    expect(ids('reserveſ')).toEqual([]);
    // The Kelvin sign lowercases to "k", so there the form really is there.
    expect(ids('chargebac\u212A')).toEqual([[0, 10, 'chargeback']]);
    expect(ids('reserveſ reserve')).toEqual([[9, 16, 'reserve']]);
  });

  it('stays linear on huge text', () => {
    const t0 = performance.now();
    for (const s of ['chargeback '.repeat(20000), 'a'.repeat(200000), 'chargebac'.repeat(20000)]) findTerms(s);
    expect(performance.now() - t0).toBeLessThan(500);
  });
});

describe('glossaryRuns (R60)', () => {
  it('splits text into plain runs and term runs that join back to the text', () => {
    expect(glossaryRuns('A refund is not a chargeback.', new Set())).toEqual([
      { text: 'A ' },
      { text: 'refund', id: 'refund' },
      { text: ' is not a ' },
      { text: 'chargeback', id: 'chargeback' },
      { text: '.' },
    ]);
  });

  it('marks each term once: the first time in the text, and not at all when the panel has it already', () => {
    expect(glossaryRuns('chargeback and chargeback', new Set())).toEqual([{ text: 'chargeback', id: 'chargeback' }, { text: ' and chargeback' }]);
    expect(glossaryRuns('chargeback and refund', new Set(['chargeback']))).toEqual([{ text: 'chargeback and ' }, { text: 'refund', id: 'refund' }]);
    expect(glossaryRuns('chargeback', new Set(['chargeback']))).toEqual([{ text: 'chargeback' }]);
  });

  it('does not mark a shorter term inside a longer one the panel already has', () => {
    expect(glossaryRuns('chargeback ratio', new Set(['chargeback-ratio']))).toEqual([{ text: 'chargeback ratio' }]);
  });

  it('gives one plain run for text with no term, and nothing for empty text', () => {
    expect(glossaryRuns('Nothing waiting.', new Set())).toEqual([{ text: 'Nothing waiting.' }]);
    expect(glossaryRuns('', new Set())).toEqual([]);
  });

  it('leaves the marked set as it was', () => {
    const marked = new Set(['refund']);
    glossaryRuns('chargeback', marked);
    expect([...marked]).toEqual(['refund']);
  });

  it('always joins back to the text it was given, with no empty run (seeded sweep)', () => {
    const words = ['chargeback', 'Chargebacks', 'ratio', 'refund', 'x', ' ', '.', 'reserve', 'rolling', 'settlement', 'cutoff', '3-D Secure', 'é', '’s', '2'];
    let seed = 7;
    const next = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31);
    for (let n = 0; n < 500; n++) {
      const text = Array.from({ length: next() % 12 }, () => words[next() % words.length]).join(next() % 2 === 0 ? ' ' : '');
      const runs = glossaryRuns(text, new Set());
      expect(runs.map((r) => r.text).join('')).toBe(text);
      for (const r of runs) expect(r.text.length).toBeGreaterThan(0);
      const marked = runs.filter((r) => r.id !== undefined).map((r) => r.id);
      expect(new Set(marked).size).toBe(marked.length);
      // Plain runs never sit next to each other.
      for (let i = 1; i < runs.length; i++) expect(runs[i - 1].id === undefined && runs[i].id === undefined).toBe(false);
    }
  });
});

describe('wholeTerm (R60)', () => {
  it('names the term when the text is exactly one term, give or take spaces', () => {
    expect(wholeTerm('Reserve')).toBe('reserve');
    expect(wholeTerm('  3-D Secure ')).toBe('three-d-secure');
    expect(wholeTerm('Chargeback ratio')).toBe('chargeback-ratio');
  });

  it('is null for text that holds more than the term, or no term', () => {
    expect(wholeTerm('Reserve held')).toBeNull();
    expect(wholeTerm('The reserve')).toBeNull();
    expect(wholeTerm('Reserve.')).toBeNull();
    expect(wholeTerm('Card age')).toBeNull();
    expect(wholeTerm('')).toBeNull();
  });
});

describe('GLOSSARY_SKIP (R60)', () => {
  it('leaves controls, headings and marked terms alone', () => {
    for (const s of ['button', 'a', 'input', 'select', 'textarea', 'label', 'option', 'summary', 'h2', 'h3', '[contenteditable]', '.term', '.sheet-close', '[data-no-glossary]']) {
      expect(GLOSSARY_SKIP.split(', ')).toContain(s);
    }
  });
});

describe('tipPlacement (R60)', () => {
  const vp = { width: 400, height: 800 };
  const tip = { width: 200, height: 60 };
  const anchor = (left: number, top: number, width = 50, height = 20) => ({ left, top, right: left + width, bottom: top + height });

  it('puts the tip below the term, at its left edge, with a gap', () => {
    expect(tipPlacement(anchor(40, 100), tip, vp)).toEqual({ left: 40, top: 126, side: 'below' });
  });

  it('keeps the tip a margin inside the viewport on the left and right', () => {
    expect(tipPlacement(anchor(8, 100), tip, vp).left).toBe(8);
    expect(tipPlacement(anchor(7, 100), tip, vp).left).toBe(8);
    expect(tipPlacement(anchor(-30, 100), tip, vp).left).toBe(8);
    // 400 - 200 - 8 = 192 is the last place it fits.
    expect(tipPlacement(anchor(192, 100), tip, vp).left).toBe(192);
    expect(tipPlacement(anchor(193, 100), tip, vp).left).toBe(192);
    expect(tipPlacement(anchor(350, 100), tip, vp).left).toBe(192);
  });

  it('pins a tip wider than the viewport to the left margin', () => {
    expect(tipPlacement(anchor(100, 100), { width: 500, height: 60 }, vp).left).toBe(8);
  });

  it('goes above the term when it does not fit below, and below when it just fits', () => {
    // Below: bottom 20 + top + 6 + 60 <= 800 - 8.
    expect(tipPlacement(anchor(40, 706), tip, vp)).toEqual({ left: 40, top: 732, side: 'below' });
    expect(tipPlacement(anchor(40, 707), tip, vp)).toEqual({ left: 40, top: 641, side: 'above' });
  });

  it('above, keeps a margin at the top; with room neither side, sits on the side with more room inside the viewport', () => {
    // Above just fits: top - 6 - 60 >= 8.
    const short = { width: 400, height: 150 };
    expect(tipPlacement(anchor(10, 74, 50, 60), tip, short)).toEqual({ left: 10, top: 8, side: 'above' });
    expect(tipPlacement(anchor(10, 73, 50, 60), tip, short)).toEqual({ left: 10, top: 82, side: 'below' });
    // Too tall for either side: below, but kept inside.
    expect(tipPlacement(anchor(10, 40, 50, 20), { width: 200, height: 140 }, short)).toEqual({ left: 10, top: 8, side: 'below' });
  });

  describe('below what is fixed over the top of the page (the slim bar in the compact layout, R84)', () => {
    const land = { width: 640, height: 280 };
    it('never draws the tip over the slim bar: the reviewer case, compact landscape 640 x 280', () => {
      // Below: 166 + 6 + 120 = 292 > 272. Above: 140 - 6 - 120 = 14 < 56 + 8. So it is held inside, below the bar.
      const at = tipPlacement(anchor(40, 140, 80, 26), { width: 300, height: 120 }, land, 56);
      expect(at).toEqual({ left: 40, top: 152, side: 'below' });
      expect(at.top).toBeGreaterThanOrEqual(56);
      // Without a cover the same tip went over the bar's place.
      expect(tipPlacement(anchor(40, 140, 80, 26), { width: 300, height: 120 }, land)).toEqual({ left: 40, top: 14, side: 'above' });
    });

    it('goes above only when it fits a margin below the cover, both sides of the edge', () => {
      // Above just fits: 190 - 6 - 120 = 64 = 56 + 8.
      expect(tipPlacement(anchor(40, 190, 80, 60), { width: 300, height: 120 }, land, 56)).toEqual({ left: 40, top: 64, side: 'above' });
      // One pixel higher it does not: held inside, top = min(250 + 6, 280 - 8 - 120) = 152, not under 64.
      expect(tipPlacement(anchor(40, 189, 80, 60), { width: 300, height: 120 }, land, 56)).toEqual({ left: 40, top: 152, side: 'below' });
    });

    it('a tip too tall for the room left is pinned a margin below the cover, not over it', () => {
      expect(tipPlacement(anchor(40, 100, 80, 20), { width: 300, height: 260 }, land, 56)).toEqual({ left: 40, top: 64, side: 'below' });
      expect(tipPlacement(anchor(40, 100, 80, 20), { width: 300, height: 260 }, land, 0)).toEqual({ left: 40, top: 12, side: 'below' });
    });

    it('a term scrolled up under the bar puts its tip just below the bar, not over it', () => {
      // Below would be 40 + 6 = 46, under the bar's 56: held at 56 + 8.
      expect(tipPlacement(anchor(40, 20, 80, 20), { width: 300, height: 60 }, land, 56)).toEqual({ left: 40, top: 64, side: 'below' });
      // Just clear of it, below is used as it is: 58 + 6 = 64.
      expect(tipPlacement(anchor(40, 38, 80, 20), { width: 300, height: 60 }, land, 56)).toEqual({ left: 40, top: 64, side: 'below' });
      expect(tipPlacement(anchor(40, 39, 80, 20), { width: 300, height: 60 }, land, 56)).toEqual({ left: 40, top: 65, side: 'below' });
      // A negative cover counts as none.
      expect(tipPlacement(anchor(40, 20, 80, 20), { width: 300, height: 60 }, land, -30)).toEqual({ left: 40, top: 46, side: 'below' });
    });

    it('below the term is unchanged by the cover when it fits', () => {
      expect(tipPlacement(anchor(40, 60, 80, 20), { width: 300, height: 60 }, land, 56)).toEqual({ left: 40, top: 86, side: 'below' });
    });
  });
});

describe('the term pattern runs where regex lookbehind does not (iOS before 16.4, R2)', () => {
  const LOOKBEHIND = /\(\?<[=!]/;

  it('finds terms with a RegExp that refuses lookbehind, as Safari before 16.4 does', async () => {
    const Real = RegExp;
    class OldSafariRegExp extends Real {
      constructor(pattern: string | RegExp, flags?: string) {
        const source = typeof pattern === 'string' ? pattern : pattern.source;
        if (LOOKBEHIND.test(source)) throw new SyntaxError('Invalid regular expression: invalid group specifier name');
        super(pattern, flags);
      }
    }
    vi.resetModules();
    vi.stubGlobal('RegExp', OldSafariRegExp);
    try {
      const fresh = await import('../../src/ui/glossary.ts');
      expect(fresh.findTerms('A chargeback on 3-D Secure.').map((m) => [m.start, m.end, m.id])).toEqual([
        [2, 12, 'chargeback'],
        [16, 26, 'three-d-secure'],
      ]);
      // Inside a word is still not a term, before or after.
      expect(fresh.findTerms('xchargeback chargebackx 1chargeback chargeback1 échargeback')).toEqual([]);
    } finally {
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  });

  it('no source file the game ships writes a lookbehind', () => {
    const files = readdirSync(resolve(import.meta.dirname, '../../src'), { recursive: true, encoding: 'utf8' }).filter((f) => /\.(ts|js)$/.test(f));
    expect(files.length).toBeGreaterThan(10);
    const offenders = files.filter((f) => LOOKBEHIND.test(readFileSync(resolve(import.meta.dirname, '../../src', f), 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('a term right after another word character, of any script or a digit, is not found; after a space, dash or symbol it is', () => {
    for (const before of ['a', 'Z', '7', 'é', 'Ж', '中', '𝐀']) expect(findTerms(`${before}chargeback`), before).toEqual([]);
    for (const before of [' ', '-', '(', '£', '😀', ' ']) expect(findTerms(`${before}chargeback`), JSON.stringify(before)).toEqual([{ start: before.length, end: before.length + 10, id: 'chargeback' }]);
    // A word character before one term does not hide the next.
    expect(ids('xrefund refund')).toEqual([[8, 14, 'refund']]);
  });
});

describe('slimBarBottom: what the tip keeps below (R60, R84)', () => {
  const doc = (layout: string | undefined, bar: { bottom: number } | null) =>
    ({ documentElement: { dataset: layout === undefined ? {} : { layout } }, querySelector: (sel: string) => (sel === '.slim-bar' && bar !== null ? { getBoundingClientRect: () => bar } : null) }) as unknown as Document;

  it('is the slim bar\'s bottom edge in the compact layout, where the bar is fixed over the page', () => {
    expect(slimBarBottom(doc('compact', { bottom: 56 }))).toBe(56);
    // Below a notch: the safe area plus the bar.
    expect(slimBarBottom(doc('compact', { bottom: 103 }))).toBe(103);
  });

  it('is 0 in the full layout, with no layout yet, or with no bar', () => {
    expect(slimBarBottom(doc('full', { bottom: 56 }))).toBe(0);
    expect(slimBarBottom(doc(undefined, { bottom: 56 }))).toBe(0);
    expect(slimBarBottom(doc('compact', null))).toBe(0);
  });
});
