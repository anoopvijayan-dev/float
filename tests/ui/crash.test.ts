// The crash recovery screen (R83): it replaces play, says nothing was sent, reloads from the last
// save (or starts again when this browser holds none), and copies the error report: by the
// clipboard where it works, from a box the player selects by hand where it does not. The report is
// shown as it will be copied, and everything is set as text, never as markup (R67). Driven in a
// real browser in tests/e2e/crash.spec.ts.
import { describe, expect, it } from 'vitest';
import {
  COPY_REPORT_TEXT,
  CRASH_HEADING,
  CRASH_TEXT,
  NO_SAVE_TEXT,
  RELOAD_TEXT,
  REPORT_BY_HAND_TEXT,
  REPORT_COPIED_TEXT,
  REPORT_LABEL,
  START_AGAIN_TEXT,
  TITLE_TEXT,
  AGAIN_TEXT,
  createCrashScreen,
  type CrashOptions,
} from '../../src/ui/crash.ts';
import type { ShareDevice } from '../../src/ui/share.ts';
import { FakeElement, fakeDocument, settle } from '../save/code.fake-dom.ts';

const REPORT = 'Error: TypeError: x\nBuild: b\nBrowser: Chrome 1\nSeed: 7';

function make(overrides: Partial<CrashOptions> = {}, device: ShareDevice = {}) {
  let reloads = 0;
  let titles = 0;
  const screen = createCrashScreen(fakeDocument(), {
    report: REPORT,
    lastSave: 'Saved in this browser: Kept Ltd, Day 3 · 11:20',
    again: false,
    onReload: () => reloads++,
    onTitle: () => titles++,
    device,
    ...overrides,
  });
  const el = screen.element as unknown as FakeElement;
  const buttons = el.find('button');
  const byText = (t: string) => buttons.find((b) => b.textContent === t) as FakeElement;
  return {
    screen,
    el,
    reload: buttons[0],
    copy: byText(COPY_REPORT_TEXT),
    box: el.find('textarea')[0],
    status: el.find('p').find((p) => p.attributes.get('role') === 'status') as FakeElement,
    reloads: () => reloads,
    titles: () => titles,
    buttons,
    byText,
  };
}

describe('the crash recovery screen (R83)', () => {
  it('is an alert dialog with its heading, says what happened and that nothing was sent', () => {
    const { el } = make();
    expect(el.tag).toBe('section');
    expect(el.attributes.get('role')).toBe('alertdialog');
    const heading = el.find('h2')[0];
    expect(heading.textContent).toBe(CRASH_HEADING);
    expect(el.attributes.get('aria-labelledby')).toBe(heading.id);
    expect(el.allText()).toContain(CRASH_TEXT);
    expect(CRASH_TEXT).toMatch(/nothing has been sent anywhere/i);
  });

  it('shows the report, as it will be copied, in a read-only box with its label', () => {
    const { el, box } = make();
    expect(box.value).toBe(REPORT);
    expect(box.readOnly).toBe(true);
    const label = el.find('label')[0];
    expect(label.textContent).toBe(REPORT_LABEL);
    expect(label.htmlFor).toBe(box.id);
    expect(box.id).not.toBe('');
  });

  it('reloads from the last save, and says which save that is', () => {
    const t = make();
    expect(t.reload.textContent).toBe(RELOAD_TEXT);
    expect(t.el.allText()).toContain('Saved in this browser: Kept Ltd, Day 3 · 11:20');
    expect(t.reloads()).toBe(0);
    t.reload.click();
    expect(t.reloads()).toBe(1);
  });

  it('starts again when this browser holds no save, and says so', () => {
    const t = make({ lastSave: null });
    expect(t.reload.textContent).toBe(START_AGAIN_TEXT);
    expect(t.el.allText()).toContain(NO_SAVE_TEXT);
    t.reload.click();
    expect(t.reloads()).toBe(1);
  });

  it('always offers the title screen as well, so a save that stops the game again is never a trap (F3)', () => {
    const t = make();
    const title = t.byText(TITLE_TEXT);
    expect(title).toBeDefined();
    title.click();
    expect(t.titles()).toBe(1);
    expect(t.reloads()).toBe(0);
    expect(t.el.find('p').map((p) => p.textContent)).not.toContain(AGAIN_TEXT);
  });

  it('when the reloaded save stopped the game again, says so and puts the title screen first (F3)', () => {
    const t = make({ again: true });
    expect(t.el.find('p').map((p) => p.textContent)).toContain(AGAIN_TEXT);
    expect(t.buttons[0].textContent).toBe(TITLE_TEXT);
    expect(t.buttons.map((b) => b.textContent)).toContain(RELOAD_TEXT);
  });

  it('with no save, Start again already goes to the title screen, so it is not offered twice', () => {
    const t = make({ lastSave: null });
    expect(t.buttons.filter((b) => b.textContent === TITLE_TEXT)).toHaveLength(0);
  });

  it('copies the report, and only the report, when the clipboard works', async () => {
    const copied: string[] = [];
    const t = make({}, { clipboard: { writeText: async (x) => void copied.push(x) } });
    expect(t.status.textContent).toBe('');
    t.copy.click();
    await settle();
    expect(copied).toEqual([REPORT]);
    expect(t.status.textContent).toBe(REPORT_COPIED_TEXT);
    expect(t.box.selected).toBe(false);
  });

  it('leaves the report selected in the box to copy by hand when the clipboard refuses', async () => {
    const t = make({}, { clipboard: { writeText: () => Promise.reject(new Error('denied')) } });
    t.copy.click();
    await settle();
    expect(t.status.textContent).toBe(REPORT_BY_HAND_TEXT);
    expect(t.box.selected).toBe(true);
    expect(t.box.focused).toBe(true);
  });

  it('leaves the report selected in the box when there is no clipboard', async () => {
    const t = make({}, {});
    await t.screen.copy();
    expect(t.status.textContent).toBe(REPORT_BY_HAND_TEXT);
    expect(t.box.selected).toBe(true);
  });

  it('never uses the share sheet: the report is copy-only', async () => {
    let shared = 0;
    const copied: string[] = [];
    const t = make({}, { share: async () => void shared++, clipboard: { writeText: async (x) => void copied.push(x) } });
    await t.screen.copy();
    expect(shared).toBe(0);
    expect(copied).toEqual([REPORT]);
  });

  it('sets no markup, whatever the error says', () => {
    const t = make({ report: '<img src=x onerror=alert(1)>', lastSave: '<b>x</b>' });
    const all = [t.el, ...t.el.find('h2'), ...t.el.find('p'), ...t.el.find('button'), ...t.el.find('textarea'), ...t.el.find('label')];
    expect(all.every((e) => e.markupWrites === 0)).toBe(true);
    expect(t.box.value).toBe('<img src=x onerror=alert(1)>');
  });
});
