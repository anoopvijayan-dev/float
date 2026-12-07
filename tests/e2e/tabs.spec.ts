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
