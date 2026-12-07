// Storage unavailable or full (R71) and the same save open in two tabs (R72), in a real browser.
// Two pages in one browser context share its storage and see each other's storage events, as two
// tabs do. Driven through roles and labels in the 2D desk, as the other save tests are.
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { PARAMS } from '../../src/params/params.ts';
import { exportCode } from '../../src/save/code.ts';
import { NOTICE_HEADING } from '../../src/ui/notice.ts';
import { createInitialState } from '../../src/sim/state.ts';
import { expectCompanyName, hudValue } from '../app/hud-locator.ts';
import { noticeSlot, showNotice } from '../app/stations.ts';
import { overViewProblems } from '../ui/sheets-check.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';
import type { createSaver } from '../../src/save/slots.ts';
import { RETURN_CLAIM_DELAY_MS } from '../../src/save/tabs.ts';
import type { TabSaver, createTabSaver } from '../../src/save/tabs.ts';
import type { loadGame } from '../../src/save/load.ts';

/** What the race test's bundle of the saving code puts on the page. */
interface Bundle {
  createSaver: typeof createSaver;
  createTabSaver: typeof createTabSaver;
  loadGame: typeof loadGame;
  createInitialState: typeof createInitialState;
  PARAMS: typeof PARAMS;
}

const PREVIEW = '/off/play/';
const SETTINGS = JSON.stringify({ version: 1, desk2d: true, reducedMotion: false, fov: 75, quality: 'auto', sound: false });
const OTHER_TAB = 'This game is saving in another tab';
const UNAVAILABLE = 'Your progress is not being saved';

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

/** A tab in `context`, on the title screen, with the 2D desk on. `fresh` clears what is saved first. */
async function openTab(context: BrowserContext, fresh = false): Promise<Page> {
  const page = await context.newPage();
  await page.goto(PREVIEW);
  if (fresh) {
    await page.evaluate((settings) => {
      localStorage.clear();
      localStorage.setItem('float.founder.settings', settings);
    }, SETTINGS);
    await page.reload();
  }
  return page;
}

async function startNew(page: Page, name: string) {
  await page.getByLabel('Company name (optional)').fill(name);
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
}

const warning = (page: Page) => page.locator('.save-warning');
const code = (name: string, seed: number) => exportCode({ ...createInitialState(seed, PARAMS), companyName: name });

/** What the next visit would continue, read from a new tab's title screen. */
async function nextVisit(context: BrowserContext): Promise<string> {
  const page = await openTab(context);
  const text = (await page.locator('.continue-detail').textContent()) ?? '';
  await page.close();
  return text;
}

test('the tab used last is the one that saves; the other says so at once and stops saving (R72)', async ({ context }) => {
  const a = await openTab(context, true);
  const errorsA = watchErrors(a);
  await startNew(a, 'Tab A');
  await expect(warning(a)).toBeHidden();
  // Play starting saved the game at once.
  expect(await nextVisit(context)).toMatch(/^Saved in this browser: Tab A, /);

  const b = await openTab(context);
  const errorsB = watchErrors(b);
  await b.getByText('Have a save code? Load it').click();
  await b.getByLabel('Paste a save code').fill(await code('Code Co', 31));
  await b.getByRole('button', { name: 'Load save code' }).click();
  await expectCompanyName(b, 'Code Co');

  // Tab A hears of it from the storage event, before its own next save comes round.
  await showNotice(a, OTHER_TAB);
  await expect(a.getByText('This tab has stopped saving')).toBeVisible();
  await expect(b.getByRole('heading', { name: OTHER_TAB })).toHaveCount(0);
  const before = await a.evaluate(() => [localStorage.getItem('float.founder.save.meta'), localStorage.getItem('float.founder.save.a'), localStorage.getItem('float.founder.save.b')]);
  // Tab A is hidden and would save: it writes nothing.
  await a.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const after = await a.evaluate(() => [localStorage.getItem('float.founder.save.meta'), localStorage.getItem('float.founder.save.a'), localStorage.getItem('float.founder.save.b')]);
  expect(after).toEqual(before);
  expect(await nextVisit(context)).toMatch(/^Saved in this browser: Code Co, /);

  // The player makes tab A the one that saves again; now tab B says so.
  await a.getByRole('button', { name: 'Save this tab instead' }).click();
  await expect(a.getByRole('heading', { name: OTHER_TAB })).toBeHidden();
  await showNotice(b, OTHER_TAB);
  expect(await nextVisit(context)).toMatch(/^Saved in this browser: Tab A, /);
  await b.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  expect(await nextVisit(context)).toMatch(/^Saved in this browser: Tab A, /);

  // The stopped tab still offers the save code.
  await b.getByRole('button', { name: 'Get a save code' }).click();
  await expect(b.getByRole('textbox', { name: 'Your save code' })).toHaveValue(/^FOUNDER-SAVE-1\./);
  expect([...errorsA, ...errorsB]).toEqual([]);
});

/** Hides or shows `page` as the browser does when the player switches tabs. */
const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);

const savedKeys = (page: Page) =>
  page.evaluate(() => [localStorage.getItem('float.founder.save.meta'), localStorage.getItem('float.founder.save.a'), localStorage.getItem('float.founder.save.b')]);
/** The generation the meta record holds, as `page` sees storage. */
const savedGeneration = (page: Page) =>
  page.evaluate(() => (JSON.parse(localStorage.getItem('float.founder.save.meta') ?? '{"generation":0}') as { generation: number }).generation);

/**
 * Waits for the claim `page` makes after it is gone back to (it looks RETURN_CLAIM_DELAY_MS later):
 * a generation above `before`, which is read from the tab that saved last, as storage reaches the
 * other tab a moment later.
 */
async function claimLands(page: Page, before: number) {
  await expect.poll(async () => savedGeneration(page), { timeout: 5_000 }).toBeGreaterThan(before);
}

test('a tab the player goes back to and plays in takes the save back, even with the warning dismissed (R72, verify-42 finding)', async ({ context }) => {
  const a = await openTab(context, true);
  const errorsA = watchErrors(a);
  await startNew(a, 'Tab A');
  const b = await openTab(context);
  const errorsB = watchErrors(b);
  await b.getByText('Have a save code? Load it').click();
  await b.getByLabel('Paste a save code').fill(await code('Tab B', 32));
  await b.getByRole('button', { name: 'Load save code' }).click();
  await expectCompanyName(b, 'Tab B');
  await showNotice(a, OTHER_TAB);
  await warning(a).getByRole('button', { name: 'Got it' }).click();
  await expect(a.getByRole('heading', { name: OTHER_TAB })).toBeHidden();

  // The player leaves tab B (it saves on hide, as the owner) and goes back to tab A.
  await setHidden(a, true);
  await setHidden(b, true);
  expect(await nextVisit(context)).toMatch(/^Saved in this browser: Tab B, /);
  let meta = await savedGeneration(b);
  await setHidden(a, false);
  // Tab A is the most recently active: it saved, and its later saves go through.
  await claimLands(a, meta);
  expect(await nextVisit(context)).toMatch(/^Saved in this browser: Tab A, /);
  await expect(a.getByRole('heading', { name: OTHER_TAB })).toBeHidden();
  const before = await savedKeys(a);
  await expect.poll(async () => hudValue(a, 'Time').textContent(), { timeout: 10_000 }).not.toBe(await hudValue(a, 'Time').textContent());
  await a.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  expect(await savedKeys(a)).not.toEqual(before);
  expect(await nextVisit(context)).toMatch(/^Saved in this browser: Tab A, /);
  // Tab B, still in the background, has stopped: its saves write nothing.
  const stopped = await savedKeys(b);
  await b.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  expect(await savedKeys(b)).toEqual(stopped);
  // A focus event while it is still hidden is not the player going back to it.
  await b.evaluate(() => window.dispatchEvent(new Event('focus')));
  await b.waitForTimeout(RETURN_CLAIM_DELAY_MS * 3);
  expect(await savedKeys(b)).toEqual(stopped);

  // Showing tab B again (leaving A) is going back to it: B takes the save back, and A stops and says so.
  await setHidden(a, true);
  meta = await savedGeneration(a);
  await setHidden(b, false);
  await claimLands(b, meta);
  expect(await nextVisit(context)).toMatch(/^Saved in this browser: Tab B, /);
  await expect(b.getByRole('heading', { name: OTHER_TAB })).toBeHidden();
  await expect(warning(a).locator('h2')).toHaveText(OTHER_TAB);

  // Two windows side by side, both shown: focusing one during play is going back to it. Tab A is
  // shown (and takes the save back), then the player clicks into tab B's window: B takes it back.
  meta = await savedGeneration(b);
  await setHidden(a, false);
  await claimLands(a, meta);
  expect(await nextVisit(context)).toMatch(/^Saved in this browser: Tab A, /);
  meta = await savedGeneration(a);
  await b.evaluate(() => window.dispatchEvent(new Event('focus')));
  await claimLands(b, meta);
  expect(await nextVisit(context)).toMatch(/^Saved in this browser: Tab B, /);
  await expect(warning(a).locator('h2')).toHaveText(OTHER_TAB);
  await expect(warning(b)).toBeHidden();
  // Focusing the tab that already saves writes nothing more.
  const held = await savedKeys(b);
  await b.evaluate(() => window.dispatchEvent(new Event('focus')));
  await b.waitForTimeout(RETURN_CLAIM_DELAY_MS * 3);
  expect(await savedKeys(b)).toEqual(held);
  expect([...errorsA, ...errorsB]).toEqual([]);
});

test('going back to a tab on its title screen claims nothing: only play does (R72)', async ({ context }) => {
  const a = await openTab(context, true);
  await startNew(a, 'Playing Co');
  const b = await openTab(context);
  await setHidden(b, true);
  await setHidden(b, false);
  await b.evaluate(() => window.dispatchEvent(new Event('focus')));
  await b.waitForTimeout(RETURN_CLAIM_DELAY_MS * 3);
  await expect(a.getByRole('heading', { name: OTHER_TAB })).toHaveCount(0);
  const before = await savedKeys(a);
  await a.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  expect(await savedKeys(a)).not.toEqual(before);
  expect(await nextVisit(context)).toMatch(/^Saved in this browser: Playing Co, /);
});

test('Continue in a tab opened earlier picks up the save as it is now, not as the title screen found it (R72)', async ({ context }) => {
  const a = await openTab(context, true);
  await startNew(a, 'First Co');
  // Tab B's title screen opens on First Co's save.
  const b = await openTab(context);
  await expect(b.locator('.continue-detail')).toHaveText(/First Co/);
  // Meanwhile tab A loads another game, which it saves at once.
  await a.getByRole('button', { name: 'Pause' }).click();
  await a.getByRole('button', { name: 'Save code' }).click();
  await a.getByLabel('Paste a save code').fill(await code('Later Co', 44));
  await a.getByRole('button', { name: 'Load save code' }).click();
  await expectCompanyName(a, 'Later Co');
  expect(await nextVisit(context)).toMatch(/^Saved in this browser: Later Co, /);

  await b.getByRole('button', { name: 'Continue' }).click();
  await expectCompanyName(b, 'Later Co');
  await expect(a.getByRole('heading', { name: OTHER_TAB })).toBeVisible();
});

test('storage that refuses saves: play goes on, the warning says progress will not survive closing the page, and offers the save code (R71)', async ({ context }) => {
  const page = await openTab(context, true);
  const errors = watchErrors(page);
  // Settings are kept; every write of a save is refused, as a full quota does.
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key.startsWith('float.founder.save')) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      return setItem.call(this, key, value);
    };
  });
  await page.reload();
  await startNew(page, 'Full Co');
  await showNotice(page, UNAVAILABLE);
  await expect(page.getByText('progress will not survive closing this page')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save this tab instead' })).toBeHidden();
  // The game is playable in memory: time runs and a station still works.
  await expectCompanyName(page, 'Full Co');
  const time = hudValue(page, 'Time');
  const first = await time.textContent();
  await expect.poll(async () => time.textContent(), { timeout: 10_000 }).not.toBe(first);
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('float.founder.save')))).toEqual([]);

  // The offer: the save code, which carries the game somewhere it can be kept.
  await page.getByRole('button', { name: 'Get a save code' }).click();
  await expect(page.getByRole('textbox', { name: 'Your save code' })).toHaveValue(/^FOUNDER-SAVE-1\./);
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Resume' }).click();

  // Dismissed, it does not come back at every failed save.
  await warning(page).getByRole('button', { name: 'Got it' }).click();
  await expect(page.getByRole('heading', { name: UNAVAILABLE })).toBeHidden();
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await expect(page.getByRole('heading', { name: UNAVAILABLE })).toBeHidden();
  expect(errors).toEqual([]);
});

test('no storage at all (localStorage throws): the game starts and plays in memory with the warning (R71)', async ({ context }) => {
  const page = await context.newPage();
  const errors = watchErrors(page);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      },
    });
    // No WebGL2 either, so the game opens on the 2D desk without its settings record.
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, id: string, ...rest: unknown[]) {
      if (id === 'webgl2') return null;
      return (getContext as (...a: unknown[]) => unknown).call(this, id, ...rest);
    } as typeof getContext;
  });
  await page.goto(PREVIEW);
  await expect(page.getByRole('button', { name: 'Continue' })).toHaveCount(0);
  await startNew(page, 'Private Co');
  await showNotice(page, UNAVAILABLE);
  await expectCompanyName(page, 'Private Co');
  await showNotice(page, UNAVAILABLE);
  await page.getByRole('button', { name: 'Get a save code' }).click();
  await expect(page.getByRole('textbox', { name: 'Your save code' })).toHaveValue(/^FOUNDER-SAVE-1\./);
  expect(errors).toEqual([]);
});

test('in the compact 3D layout the warning waits in the notice slot, off the clear area, and opens in full on tap (R71, R86)', async ({ page, isMobile, hasTouch }) => {
  const errors = watchErrors(page);
  if (!isMobile) await page.setViewportSize({ width: 700, height: 820 });
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key.startsWith('float.founder.save')) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      return setItem.call(this, key, value);
    };
  });
  await page.goto(PREVIEW);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-scene', '3d');
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'compact');
  await skipTutorial(page);
  // Waiting in the slot behind the newer time notice, with a count; nothing is over the clear area.
  await expect(noticeSlot(page)).toContainText('1 more waiting');
  await expect(page.getByRole('heading', { name: UNAVAILABLE, exact: true })).toBeHidden();
  expect(await overViewProblems(page, hasTouch)).toEqual([]);
  await showNotice(page, NOTICE_HEADING);
  await page.getByRole('button', { name: 'Got it' }).click();
  // Then the slot offers it, as its summary only.
  const inSlot = page.getByRole('button', { name: `Open notice: ${UNAVAILABLE}`, exact: true });
  await expect(inSlot).toBeVisible();
  await expect(page.getByRole('heading', { name: UNAVAILABLE, exact: true })).toBeHidden();
  expect(await overViewProblems(page, hasTouch)).toEqual([]);
  await showNotice(page, UNAVAILABLE);
  await expect(page.getByText('progress will not survive closing this page')).toBeVisible();
  await page.getByRole('button', { name: 'Get a save code' }).click();
  await expect(page.getByRole('textbox', { name: 'Your save code' })).toHaveValue(/^FOUNDER-SAVE-1\./);
  expect(errors).toEqual([]);
});

// Two writers for real (hardening, R72): the tab saver itself, bundled from the source, runs in two
// tabs of one browser on the game's origin, each saving every 25-75 ms (about a thousand times the
// real rate) while the two take the save over from each other at seeded random moments, with the
// browser's own storage events between them. Storage between tabs is only eventually consistent, so
// a save and a claim a few milliseconds apart can both pass the generation check, so a generation can be written twice
// or the older tab can make one more write (both counted and reported, not asserted; see the T26 notes);
// what R72 promises the player is checked after a quiet moment: only one tab still saves, it is the
// one whose claim went through last, the other says so, and the next visit continues the saving tab's
// game. T26_RACE_GAP=0 runs a hot loop with no gap between saves, which measures the window.
test("two tabs racing: once storage settles only one tab saves, and the next visit continues it (R72)", async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'one engine run is enough; the race is in storage, not layout');
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join, resolve } = await import('node:path');
  const { build } = await import('vite');
  const dir = mkdtempSync(join(tmpdir(), 't26-race-'));
  const src = (p: string) => JSON.stringify(resolve(import.meta.dirname, '../../src', p));
  const entry = join(dir, 'entry.ts');
  writeFileSync(
    entry,
    `export { createSaver } from ${src('save/slots.ts')};\n` +
      `export { createTabSaver } from ${src('save/tabs.ts')};\n` +
      `export { loadGame } from ${src('save/load.ts')};\n` +
      `export { createInitialState } from ${src('sim/state.ts')};\n` +
      `export { PARAMS } from ${src('params/params.ts')};\n`,
  );
  const out = (await build({
    configFile: false,
    logLevel: 'silent',
    build: { write: false, minify: false, lib: { entry, formats: ['iife'], name: 'T26', fileName: 't26' } },
  })) as { output: { code?: string }[] } | { output: { code?: string }[] }[];
  const code = (Array.isArray(out) ? out[0] : out).output[0].code as string;

  const context = await browser.newContext();
  const pages = [await context.newPage(), await context.newPage()];
  // A same-origin page with no CSP, so the bundle can be added; storage is the game's.
  for (const p of pages) {
    await p.goto('/healthz');
    await p.addScriptTag({ content: code });
  }
  await pages[0].evaluate(() => localStorage.clear());
  const gap = process.env.T26_RACE_GAP === '0' ? 0 : 25;
  type Write = { tab: string; kind: 'claim' | 'save'; ok: boolean; generation: number | null; name: string; at: number };
  const race = (p: Page, tab: string, seed: number) =>
    p.evaluate(
      async ({ tab, seed, gap }) => {
        const T = (window as unknown as { T26: Bundle }).T26;
        const storage = localStorage;
        const found = T.loadGame(storage);
        const saver = T.createSaver(storage, 'race', found.kind === 'current' || found.kind === 'backup' ? found.position : null);
        const tabSaver = T.createTabSaver(storage, saver);
        (window as unknown as { tabSaver: unknown }).tabSaver = tabSaver;
        window.addEventListener('storage', (e) => {
          if (e.storageArea === storage) tabSaver.storageChanged(e.key, e.newValue);
        });
        const base = T.createInitialState(3, T.PARAMS);
        let a = seed >>> 0;
        const rnd = () => {
          a = (a + 0x6d2b79f5) >>> 0;
          let t = a;
          t = Math.imul(t ^ (t >>> 15), t | 1);
          t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        const writes: { tab: string; kind: 'claim' | 'save'; ok: boolean; generation: number | null; name: string; at: number }[] = [];
        // B opens a moment after A, as a second tab does; two first saves in the same millisecond would
        // be the propagation window itself.
        if (tab === 'B') await new Promise((r) => setTimeout(r, 300));
        const end = Date.now() + 4000;
        let i = 0;
        while (Date.now() < end) {
          const kind = rnd() < 0.05 ? 'claim' : 'save';
          const name = `${tab}-${i++}`;
          const state = { ...base, companyName: name };
          // A save from a tab that has not claimed yet is its claim.
          const claims = kind === 'claim' || tabSaver.status === 'idle';
          const ok = kind === 'claim' ? tabSaver.claim(state) : tabSaver.save(state);
          writes.push({ tab, kind: claims ? 'claim' : 'save', ok, generation: ok ? (saver.last?.generation ?? null) : null, name, at: Date.now() });
          await new Promise((r) => setTimeout(r, gap === 0 ? 0 : gap + rnd() * 50));
        }
        return writes;
      },
      { tab, seed, gap },
    );
  const [wa, wb] = await Promise.all([race(pages[0], 'A', 0x26a), race(pages[1], 'B', 0x26b)]);
  const ok = ([...wa, ...wb] as Write[]).filter((w) => w.ok).sort((x, y) => (x.generation as number) - (y.generation as number));
  const gens = ok.map((w) => w.generation);
  const duplicated = gens.length - new Set(gens).size;
  let holder: string | null = null;
  let outOfTurn = 0;
  for (const w of ok) {
    if (w.kind === 'claim' || holder === null) holder = w.tab;
    else if (w.tab !== holder) outOfTurn++;
  }
  // The most recently active tab: the one whose claim went through last, by the clock both tabs share.
  const lastClaim = ok.filter((w) => w.kind === 'claim').sort((x, y) => x.at - y.at).at(-1) as Write;

  // A quiet moment for storage to settle, then each tab's next save in turn.
  const finalSave = (p: Page, name: string) =>
    p.evaluate(async (name) => {
      await new Promise((r) => setTimeout(r, 300));
      const T = (window as unknown as { T26: Bundle }).T26;
      const t = (window as unknown as { tabSaver: TabSaver }).tabSaver;
      const ok = t.save({ ...T.createInitialState(3, T.PARAMS), companyName: name });
      return { ok, status: t.status as string };
    }, name);
  const finalA = await finalSave(pages[0], 'A-final');
  const finalB = await finalSave(pages[1], 'B-final');
  const finalA2 = await finalSave(pages[0], 'A-final-2');
  const continued = await pages[0].evaluate(() => {
    const T = (window as unknown as { T26: Bundle }).T26;
    const found = T.loadGame(localStorage);
    return found.kind === 'current' ? (found.state.companyName as string) : null;
  });
  const summary = `gap ${gap === 0 ? 0 : '25-75'} ms: ${wa.length + wb.length} attempts, ${ok.length} writes, ${ok.filter((w) => w.kind === 'claim').length} claims, ${duplicated} generations written twice, ${outOfTurn} writes out of turn; after settling A ${JSON.stringify(finalA)}, B ${JSON.stringify(finalB)}, A ${JSON.stringify(finalA2)}, next visit ${continued}`;
  testInfo.annotations.push({ type: 'race', description: summary });
  console.log(`race: ${summary}`);
  // Once settled, only the most recently active tab saves, the other has stopped and says so, and the
  // next visit continues the game the most recent tab saved.
  const [mine, other] = lastClaim.tab === 'A' ? [[finalA, finalA2], [finalB]] : [[finalB], [finalA, finalA2]];
  expect(mine.map((f) => f.ok), summary).toEqual(mine.map(() => true));
  expect(other.map((f) => f.status), summary).toEqual(other.map(() => 'other-tab'));
  expect(continued, summary).toBe(lastClaim.tab === 'A' ? 'A-final-2' : 'B-final');
  await context.close();
});
