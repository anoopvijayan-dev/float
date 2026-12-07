// The save code panel (R66, R67): the pause menu's view copies the game's code and loads one; the
// title screen's only loads. A refused code gets its plain message; in play the message adds that
// the game was not changed. Everything is set as text or a form value, never as markup, and no file
// in the game sets markup or runs text as code at all.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { IMPORT_MESSAGES, exportCode, importCode, type ImportResult } from '../../src/save/code.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import {
  COPIED_CODE_TEXT,
  COPY_CODE_BY_HAND_TEXT,
  EXPORT_LABEL,
  IMPORT_LABEL,
  MAKE_FAILED_TEXT,
  MAKING_TEXT,
  TITLE_SUMMARY,
  UNTOUCHED_TEXT,
  createSaveCodePanel,
  createTitleSaveCode,
  refusedText,
  type SaveCodeOptions,
} from '../../src/ui/save-code.ts';
import { FakeElement, fakeDocument, settle, until } from './code.fake-dom.ts';

const STATE = createInitialState(4, PARAMS);

function make(overrides: Partial<SaveCodeOptions> = {}) {
  const loaded: GameState[] = [];
  const options: SaveCodeOptions = {
    exportCode: () => exportCode(STATE),
    importCode,
    onLoad: (s) => loaded.push(s),
    device: {},
    inPlay: true,
    idPrefix: 'test',
    ...overrides,
  };
  const element = createSaveCodePanel(fakeDocument(), options) as unknown as FakeElement;
  const buttons = element.find('button');
  const byText = (text: string) => buttons.find((b) => b.textContent === text) as FakeElement;
  return { element, loaded, byText, boxes: element.find('textarea'), labels: element.find('label'), status: element.find('p').filter((p) => p.attributes.has('role')) };
}

describe('the export part', () => {
  it('fills a read-only box with the code, labelled, and lets Copy put it on the clipboard', async () => {
    const copied: string[] = [];
    const p = make({ device: { clipboard: { writeText: async (t) => void copied.push(t) } } });
    const [box] = p.boxes;
    const [status] = p.status;
    expect(p.labels[0].textContent).toBe(EXPORT_LABEL);
    expect(p.labels[0].htmlFor).toBe(box.id);
    expect(box.id).toBe('test-export-code');
    expect(box.readOnly).toBe(true);
    expect(status.textContent).toBe(MAKING_TEXT);
    expect(p.byText('Copy save code').disabled).toBe(true);
    await until(() => box.value !== '');
    const code = await exportCode(STATE);
    expect(box.value).toBe(code);
    expect(status.textContent).toBe('');
    expect(p.byText('Copy save code').disabled).toBe(false);
    p.byText('Copy save code').click();
    await settle();
    expect(copied).toEqual([code]);
    expect(status.textContent).toBe(COPIED_CODE_TEXT);
  });

  it('selects the code to copy by hand where there is no clipboard, or it refuses', async () => {
    for (const device of [{}, { clipboard: { writeText: () => Promise.reject(new Error('denied')) } }]) {
      const p = make({ device });
      await until(() => p.boxes[0].value !== '');
      p.byText('Copy save code').click();
      await settle();
      expect(p.boxes[0].focused).toBe(true);
      expect(p.boxes[0].selected).toBe(true);
      expect(p.status[0].textContent).toBe(COPY_CODE_BY_HAND_TEXT);
    }
  });

  it('says so when the code cannot be made, and Copy stays off', async () => {
    const p = make({ exportCode: () => Promise.reject(new Error('no')) });
    await settle();
    expect(p.status[0].textContent).toBe(MAKE_FAILED_TEXT);
    expect(p.byText('Copy save code').disabled).toBe(true);
  });
});

describe('the import part', () => {
  it('is a labelled box and Load; a refused code says why and that the game is untouched, and Load comes back', async () => {
    let answer: ImportResult = { ok: false, reason: 'damaged' };
    const p = make({ importCode: async () => answer });
    const box = p.boxes[1];
    const alert = p.status.find((s) => s.attributes.get('role') === 'alert') as FakeElement;
    expect(p.labels[1].textContent).toBe(IMPORT_LABEL);
    expect(p.labels[1].htmlFor).toBe('test-import-code');
    expect(box.readOnly).toBe(false);
    const load = p.byText('Load save code');
    load.click();
    expect(load.disabled).toBe(true);
    expect(alert.textContent).toBe('Checking the save code…');
    await settle();
    expect(alert.textContent).toBe(`${IMPORT_MESSAGES.damaged} ${UNTOUCHED_TEXT}`);
    expect(box.attributes.get('aria-invalid')).toBe('true');
    expect(box.attributes.get('aria-describedby')).toBe(alert.id);
    expect(load.disabled).toBe(false);
    expect(p.loaded).toEqual([]);
    answer = { ok: true, state: STATE };
    load.click();
    expect(box.attributes.has('aria-invalid')).toBe(false);
    await settle();
    expect(p.loaded).toEqual([STATE]);
    expect(alert.textContent).toBe('');
    // Loaded: Load stays off, so a second tap does nothing.
    expect(load.disabled).toBe(true);
    load.click();
    await settle();
    expect(p.loaded).toHaveLength(1);
  });

  it('a check that fails outright is a refusal too', async () => {
    const p = make({ importCode: () => Promise.reject(new Error('boom')) });
    p.byText('Load save code').click();
    await settle();
    expect(p.status.find((s) => s.attributes.get('role') === 'alert')?.textContent).toBe(`${IMPORT_MESSAGES.damaged} ${UNTOUCHED_TEXT}`);
    expect(p.byText('Load save code').disabled).toBe(false);
    expect(p.loaded).toEqual([]);
  });

  it('refusedText adds the untouched sentence only in play', () => {
    expect(refusedText({ ok: false, reason: 'not a code' }, true)).toBe('That is not a save code from this game. Your current game has not been changed.');
    expect(refusedText({ ok: false, reason: 'not a code' }, false)).toBe('That is not a save code from this game.');
  });
});

describe('the title screen', () => {
  it('folds the load part away under one summary, with no export part', async () => {
    const loaded: GameState[] = [];
    const details = createTitleSaveCode(fakeDocument(), { importCode, onLoad: (s) => loaded.push(s), device: {}, idPrefix: 'title' }) as unknown as FakeElement;
    expect(details.tag).toBe('details');
    expect(details.find('summary')[0].textContent).toBe(TITLE_SUMMARY);
    expect(details.find('textarea')).toHaveLength(1);
    expect(details.allText()).toContain('to carry on that game here.');
    expect(details.allText()).not.toContain('replaces the game');
    const box = details.find('textarea')[0];
    box.value = 'nope';
    const load = details.find('button')[0];
    load.click();
    await settle();
    const alert = details.find('p').find((x) => x.attributes.get('role') === 'alert') as FakeElement;
    expect(alert.textContent).toBe(IMPORT_MESSAGES['not a code']);
    box.value = await exportCode(STATE);
    load.click();
    await until(() => loaded.length > 0);
    expect(loaded).toHaveLength(1);
    expect(loaded[0]).toStrictEqual(STATE);
  });
});

describe('no save content is ever inserted as markup or run as code (R67, R77)', () => {
  it('the panel sets no markup', async () => {
    const p = make();
    await until(() => p.boxes[0].value !== '');
    const all = [p.element, ...p.element.find('section'), ...p.element.find('p'), ...p.boxes];
    expect(all.reduce((n, e) => n + e.markupWrites, 0)).toBe(0);
  });

  it('no source file sets markup or turns text into code', () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|js)$/.test(name)) files.push(path);
      }
    };
    walk('src');
    expect(files.length).toBeGreaterThan(50);
    const banned = /\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|document\.write|\beval\s*\(|new Function\s*\(|createContextualFragment|setTimeout\s*\(\s*['"`]|setInterval\s*\(\s*['"`]|DOMParser/;
    const offenders = files.filter((f) => banned.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
