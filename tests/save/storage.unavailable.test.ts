// Storage unavailable or full (R71): the game goes on in memory, the status says saving is
// unavailable, and the warning says progress will not survive closing the page and offers the save
// code. A later save that goes through clears it. The warning is text only, and for a tab that
// another took the save from (R72) it offers to save this tab instead.
import { describe, expect, it } from 'vitest';
import { createAutosave } from '../../src/app/autosave.ts';
import { createStore } from '../../src/app/dispatch.ts';
import { PARAMS } from '../../src/params/params.ts';
import { loadGame } from '../../src/save/load.ts';
import { createSaver } from '../../src/save/slots.ts';
import { META_KEY } from '../../src/save/storage.ts';
import { createTabSaver, type SaveStatus } from '../../src/save/tabs.ts';
import { tick } from '../../src/sim/core.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import {
  DISMISS_ACTION,
  OTHER_TAB_HEADING,
  OTHER_TAB_TEXT,
  SAVE_CODE_ACTION,
  SAVE_HERE_ACTION,
  UNAVAILABLE_HEADING,
  UNAVAILABLE_TEXT,
  createSaveWarning,
} from '../../src/ui/save-warning.ts';
import { FakeElement, fakeDocument } from './code.fake-dom.ts';
import { MemoryStorage } from './memory-storage.ts';

const BUILD = 'test-build';
const DAY = PARAMS.clock.realMsPerBusinessDay;
const start = createInitialState(33, PARAMS);
const at = (days: number): GameState => tick(start, days * DAY, PARAMS).state;

type Shown = FakeElement & { hidden: boolean };

describe('createTabSaver: storage unavailable or full (R71)', () => {
  it('no storage at all: every save is refused and the status says unavailable', () => {
    const t = createTabSaver(null, null);
    const seen: SaveStatus[] = [];
    t.onChange((s) => seen.push(s));
    expect(t.claim(at(0))).toBe(false);
    expect(t.status).toBe('unavailable');
    expect(t.save(at(1))).toBe(false);
    expect(t.status).toBe('unavailable');
    expect(seen).toEqual(['unavailable']);
  });

  it('storage that refuses every write: unavailable from the first save, and nothing is written', () => {
    const s = new MemoryStorage();
    s.writesLeft = 0;
    const t = createTabSaver(s, createSaver(s, BUILD, null));
    expect(t.claim(at(0))).toBe(false);
    expect(t.status).toBe('unavailable');
    expect(t.save(at(1))).toBe(false);
    expect(s.items.size).toBe(0);
  });

  it('storage that refuses reads: unavailable, never mistaken for another tab', () => {
    const s = new MemoryStorage();
    const t = createTabSaver(s, createSaver(s, BUILD, null));
    expect(t.claim(at(0))).toBe(true);
    s.failReads = true;
    s.writesLeft = 0;
    expect(t.save(at(1))).toBe(false);
    expect(t.status).toBe('unavailable');
  });

  it('storage that fills up mid-game: unavailable, the last good save stays current, and saving resumes when there is room', () => {
    const s = new MemoryStorage();
    const t = createTabSaver(s, createSaver(s, BUILD, null));
    const seen: SaveStatus[] = [];
    t.onChange((x) => seen.push(x));
    expect(t.claim(at(0))).toBe(true);
    expect(t.save(at(1))).toBe(true);
    // Full: the slot write is refused.
    s.writesLeft = 0;
    expect(t.save(at(2))).toBe(false);
    expect(t.status).toBe('unavailable');
    const loaded = loadGame(s);
    expect(loaded.kind).toBe('current');
    if (loaded.kind === 'current') expect(loaded.state).toStrictEqual(at(1));
    // Room again.
    s.writesLeft = null;
    expect(t.save(at(3))).toBe(true);
    expect(t.status).toBe('saving');
    expect(seen).toEqual(['saving', 'unavailable', 'saving']);
    expect(JSON.parse(s.items.get(META_KEY) ?? 'null')).toMatchObject({ generation: 3, day: 4 });
  });

  it('play goes on in memory: the game advances and autosave keeps trying without throwing', () => {
    const store = createStore(start, PARAMS);
    const t = createTabSaver(null, null);
    const autosave = createAutosave(store, PARAMS, (state, reason) => (reason === 'start' ? t.claim(state) : t.save(state)));
    autosave.start();
    expect(autosave.saveNow('start')).toBe(false);
    store.advance(DAY * 2);
    expect(store.state.clock.day).toBe(3);
    expect(autosave.saveNow('hidden')).toBe(false);
    expect(t.status).toBe('unavailable');
  });
});

describe('createSaveWarning', () => {
  function make() {
    const calls: string[] = [];
    const warning = createSaveWarning(fakeDocument(), {
      openSaveCode: () => calls.push('code'),
      saveHere: () => calls.push('here'),
    });
    const el = warning.element as unknown as Shown;
    const buttons = () => el.find('button') as (FakeElement & { hidden?: boolean })[];
    const press = (label: string) => buttons().find((b) => b.textContent === label)?.click();
    return { warning, el, calls, buttons, press };
  }

  it('is hidden until saving fails, and a polite status that never takes focus', () => {
    const { warning, el } = make();
    expect(el.hidden).toBe(true);
    expect(el.attributes.get('role')).toBe('status');
    for (const status of ['idle', 'saving', 'newer'] as const) {
      warning.update(status);
      expect(el.hidden).toBe(true);
    }
  });

  it('storage unavailable: says progress will not survive closing the page and offers the save code', () => {
    const { warning, el, calls, buttons, press } = make();
    warning.update('unavailable');
    expect(el.hidden).toBe(false);
    expect(el.allText()).toContain(UNAVAILABLE_HEADING);
    expect(UNAVAILABLE_TEXT).toContain('progress will not survive closing this page');
    expect(el.allText()).toContain(UNAVAILABLE_TEXT);
    expect(buttons().find((b) => b.textContent === SAVE_HERE_ACTION)?.hidden).toBe(true);
    press(SAVE_CODE_ACTION);
    expect(calls).toEqual(['code']);
  });

  it('another tab: says this tab has stopped saving, offers the save code and saving this tab instead', () => {
    const { warning, el, calls, buttons, press } = make();
    warning.update('other-tab');
    expect(el.hidden).toBe(false);
    expect(el.allText()).toContain(OTHER_TAB_HEADING);
    expect(el.allText()).toContain(OTHER_TAB_TEXT);
    expect(OTHER_TAB_TEXT).toContain('This tab has stopped saving');
    expect(buttons().find((b) => b.textContent === SAVE_HERE_ACTION)?.hidden).toBe(false);
    press(SAVE_HERE_ACTION);
    press(SAVE_CODE_ACTION);
    expect(calls).toEqual(['here', 'code']);
  });

  it('dismissed, it stays away while the reason is the same, and comes back when it changes', () => {
    const { warning, el, press } = make();
    warning.update('unavailable');
    press(DISMISS_ACTION);
    expect(el.hidden).toBe(true);
    warning.update('unavailable');
    expect(el.hidden).toBe(true);
    warning.update('other-tab');
    expect(el.hidden).toBe(false);
    expect(el.allText()).toContain(OTHER_TAB_HEADING);
    // Saving again hides it; failing again after that shows it again.
    warning.update('saving');
    expect(el.hidden).toBe(true);
    warning.update('other-tab');
    expect(el.hidden).toBe(false);
  });

  it('sets no markup', () => {
    const { warning, el } = make();
    warning.update('unavailable');
    warning.update('other-tab');
    const all = [el, ...el.children.flatMap(function walk(c: FakeElement): FakeElement[] {
      return [c, ...c.children.flatMap(walk)];
    })];
    expect(all.every((e) => e.markupWrites === 0)).toBe(true);
  });
});
