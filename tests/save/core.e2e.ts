// Saving in a real browser (R65, R68): the game saves when the page is hidden, the next visit offers
// to continue where the player left off, a damaged current save gives way to the backup with a
// notice, and when nothing can be read the title screen offers a new game and the data as a save
// code. Driven through roles and labels, in the 2D desk for speed; the save is the same in 3D.
import { expect, test, type Page } from '@playwright/test';
import { PARAMS } from '../../src/params/params.ts';
import { serialiseSave } from '../../src/save/serialise.ts';
import { createInitialState } from '../../src/sim/state.ts';
import { expectCompanyName, hudValue } from '../app/hud-locator.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

const PREVIEW = '/off/play/';
const META = 'float.founder.save.meta';
const SLOT = { a: 'float.founder.save.a', b: 'float.founder.save.b' };

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

/** Opens the game with nothing saved, in the 2D desk. */
async function open(page: Page) {
  await page.goto(PREVIEW);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('float.founder.settings', JSON.stringify({ version: 1, desk2d: true, reducedMotion: false, fov: 75, quality: 'auto', sound: false }));
  });
  await page.reload();
}

const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);

const time = (page: Page) => hudValue(page, 'Time');
const storedMeta = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), META);

test('the game saves when the page is hidden, and the next visit continues where the player left off (R65)', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page);
  await expect(page.getByRole('button', { name: 'Continue' })).toHaveCount(0);
  await page.getByLabel('Company name (optional)').fill('Acme Pay');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await expect(time(page)).toHaveText(/^Day 1 · 09:(0[5-9]|1\d)$/, { timeout: 10_000 });
  // Play starting saved the game, taking the save for this tab (R72).
  expect(await storedMeta(page)).toMatchObject({ version: 1, generation: 1, current: 'a', day: 1 });

  await setHidden(page, true);
  const saved = (await time(page).textContent()) as string;
  expect(await storedMeta(page)).toMatchObject({ version: 1, generation: 2, current: 'b', day: 1 });

  await page.reload();
  await expect(page.getByText(`Saved in this browser: Acme Pay, ${saved}`)).toBeVisible();
  await expect(page.getByRole('button', { name: 'New game' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  // The saved game, as it was: its company and its time, with no tutorial again.
  await expect(page.getByRole('button', { name: 'Skip tutorial' })).toBeHidden();
  const minutes = (t: string) => Number(t.slice(-5, -3)) * 60 + Number(t.slice(-2));
  const now = (await time(page).textContent()) as string;
  expect(now.startsWith('Day 1 · ')).toBe(true);
  expect(minutes(now)).toBeGreaterThanOrEqual(minutes(saved));
  expect(minutes(now)).toBeLessThan(minutes(saved) + 5);
  await expectCompanyName(page, 'Acme Pay');
  await expect(page.getByRole('heading', { name: 'Loaded your backup save' })).toBeHidden();
  expect(errors).toEqual([]);
});

test('a new game is offered beside Continue and starts afresh (R65)', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await setHidden(page, true);
  await page.reload();
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(page.getByRole('button', { name: 'Skip tutorial' })).toBeVisible();
});

test('a current save that cannot be read loads the backup from the save before, and says so (R68)', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page);
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await expect(time(page)).toHaveText(/^Day 1 · 09:0[2-9]$/, { timeout: 10_000 });
  // Leaving the page saves: the first save.
  await page.reload();
  const detail = page.getByText(/^Saved in this browser: Day 1 · \d\d:\d\d$/);
  const first = ((await detail.textContent()) as string).slice(-14);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(time(page)).not.toHaveText(first, { timeout: 10_000 });
  // And again: the second save, in the other slot; the first is now the backup. (Play starting and
  // the continue each saved too, taking the save for this tab (R72): generations 1 and 3.)
  await page.reload();
  const second = ((await detail.textContent()) as string).slice(-14);
  expect(second).not.toBe(first);
  const meta = await storedMeta(page);
  expect(meta).toMatchObject({ version: 1, generation: 4, day: 1 });
  const current = meta.current as 'a' | 'b';
  const backup = current === 'a' ? 'b' : 'a';
  // Damage the current save, as a torn write would, while no game is playing.
  await page.evaluate((k) => localStorage.setItem(k, (localStorage.getItem(k) as string).slice(0, -20)), SLOT[current]);

  await page.reload();
  await expect(page.getByText(`Saved in this browser: ${first}`)).toBeVisible();
  const good = await page.evaluate((k) => localStorage.getItem(k), SLOT[backup]);
  await page.getByRole('button', { name: 'Continue' }).click();
  const notice = page.getByRole('status').filter({ has: page.getByRole('heading', { name: 'Loaded your backup save' }) });
  await expect(notice).toBeVisible();
  await expect(notice).toContainText(`Your latest save could not be read, so the game loaded the backup from ${first}.`);
  await expect(time(page)).toHaveText(new RegExp(`^${first.slice(0, -2)}|^Day 1 · `));
  await notice.getByRole('button', { name: 'Got it' }).click();
  await expect(notice).toBeHidden();
  // The continue's save went into the damaged slot, keeping the good one as the backup.
  expect(await storedMeta(page)).toMatchObject({ generation: 5, current });
  expect(await page.evaluate((k) => localStorage.getItem(k), SLOT[backup])).toBe(good);
  expect(errors).toEqual([]);
});

test('when no save can be read, the title offers a new game and the data as a save code (R68)', async ({ page, context, browserName }) => {
  const errors = watchErrors(page);
  await open(page);
  await page.evaluate(
    ([meta, a, b]) => {
      localStorage.setItem(meta, '{"version":1,"build":"x","generation":2,"current":"b","day":3}');
      localStorage.setItem(a, 'garbage <b>not markup</b>');
      localStorage.setItem(b, '{"format":"float.founder.save"}\n{}');
    },
    [META, SLOT.a, SLOT.b],
  );
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your saved game could not be read' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue' })).toHaveCount(0);
  const code = page.getByLabel('Unreadable save data');
  await expect(code).toHaveValue(/^founder-unreadable-1\.[A-Za-z0-9_-]+$/);
  // Nothing from the data became markup.
  await expect(page.locator('.unreadable-save b')).toHaveCount(0);
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copy save code' }).click();
  await expect(page.getByText(/^(Copied\.|Select the code in the box and copy it\.)$/)).toBeVisible();
  if (browserName === 'chromium') expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await code.inputValue());

  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await setHidden(page, true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your saved game could not be read' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a saved company name is shown as text, never as markup', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page);
  const name = '<img src=x onerror=alert(1)>';
  const state = { ...createInitialState(99, PARAMS), companyName: name };
  const raw = serialiseSave(state, { build: 'e2e', generation: 1 });
  await page.evaluate(
    ([meta, slot, text]) => {
      localStorage.setItem(slot, text);
      localStorage.setItem(meta, JSON.stringify({ version: 1, build: 'e2e', generation: 1, current: 'a', day: 1 }));
    },
    [META, SLOT.a, raw],
  );
  await page.reload();
  await expect(page.getByText(`Saved in this browser: ${name}, Day 1 · 09:00`)).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('region', { name: 'Status' })).toBeVisible();
  await expectCompanyName(page, name);
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
