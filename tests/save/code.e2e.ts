// Save codes in a real browser (R66, R67): the pause menu gives the game as a save code, and another
// browser (a separate browser context, with its own storage) carries on the same game from it via
// the title screen. A code that fails validation is refused with a plain message, on the title
// screen and in play, and the game and its saves are left as they were. A crafted code's text is
// shown as text, never as markup, and nothing in it runs. Driven through roles and labels in the
// 2D desk, as the other save tests are.
import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test';
import { PARAMS } from '../../src/params/params.ts';
import { exportCode, packCode } from '../../src/save/code.ts';
import { SAVE_FORMAT, checksum } from '../../src/save/serialise.ts';
import { createInitialState } from '../../src/sim/state.ts';
import { hudValue } from '../app/hud-locator.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

const PREVIEW = '/off/play/';
const SAVE_KEYS = ['float.founder.save.meta', 'float.founder.save.a', 'float.founder.save.b'];
const CODE = /^FOUNDER-SAVE-1\.[zp]\.[A-Za-z0-9_-]+\.[0-9a-f]{8}$/;

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  // A dialog would mean something in a code ran (alert, confirm, prompt).
  page.on('dialog', (d) => {
    errors.push(`dialog: ${d.message()}`);
    void d.dismiss();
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

/** Another browser: a fresh context with this project's device, so its own empty storage. */
async function otherBrowser(browser: Browser, info: TestInfo) {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, baseURL } = info.project.use;
  const context = await browser.newContext({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, baseURL });
  return { context, page: await context.newPage() };
}

const saves = (page: Page) => page.evaluate((keys) => keys.map((k) => localStorage.getItem(k)), SAVE_KEYS);

/** On the title screen: opens the folded load part, pastes `code` and presses Load. */
async function loadOnTitle(page: Page, code: string) {
  await page.getByText('Have a save code? Load it').click();
  await page.getByLabel('Paste a save code').fill(code);
  await page.getByRole('button', { name: 'Load save code' }).click();
}

/** In play: opens the pause menu's save code view. */
async function openSaveCode(page: Page) {
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('dialog', { name: 'Paused' }).getByRole('button', { name: 'Save code' }).click();
  return page.getByRole('dialog', { name: 'Save code' });
}

const minutes = (t: string) => Number(t.slice(-5, -3)) * 60 + Number(t.slice(-2));

test('a game copied as a save code carries on in another browser, and is saved there (R66)', async ({ page, browser }, info) => {
  const errors = watchErrors(page);
  await open(page);
  await page.getByLabel('Company name (optional)').fill('Acme Pay');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await expect(hudValue(page, 'Time')).toHaveText(/^Day 1 · 09:(0[3-9]|1\d)$/, { timeout: 10_000 });

  const dialog = await openSaveCode(page);
  const box = dialog.getByLabel('Your save code', { exact: true });
  await expect(box).toHaveValue(CODE);
  await expect(box).toHaveJSProperty('readOnly', true);
  const code = await box.inputValue();
  // Paused while the menu is open, so these are the game's figures at the moment of the code.
  const time = (await hudValue(page, 'Time').textContent()) as string;
  const cash = (await hudValue(page, 'Cash').textContent()) as string;
  await dialog.getByRole('button', { name: 'Copy save code' }).click();
  await expect(dialog.getByText(/^(Copied\.|Select the code in the box and copy it\.)$/)).toBeVisible();

  const other = await otherBrowser(browser, info);
  const errorsThere = watchErrors(other.page);
  await open(other.page);
  await expect(other.page.getByRole('button', { name: 'Continue' })).toHaveCount(0);
  await loadOnTitle(other.page, code);
  // The same game: its company, its cash and its time, with the tutorial as it was (skipped).
  await expect(other.page.getByText('Acme Pay', { exact: true })).toBeVisible();
  await expect(hudValue(other.page, 'Cash')).toHaveText(cash);
  const there = (await hudValue(other.page, 'Time').textContent()) as string;
  expect(there.slice(0, 8)).toBe(time.slice(0, 8));
  expect(minutes(there)).toBeGreaterThanOrEqual(minutes(time));
  expect(minutes(there)).toBeLessThan(minutes(time) + 5);
  await expect(other.page.getByRole('button', { name: 'Skip tutorial' })).toBeHidden();
  // Saved in that browser at once, so the next visit there continues it.
  expect(await other.page.evaluate(() => JSON.parse(localStorage.getItem('float.founder.save.meta') ?? 'null'))).toMatchObject({ version: 1, generation: 1 });
  await other.page.reload();
  await expect(other.page.getByText(/^Saved in this browser: Acme Pay, Day 1 · \d\d:\d\d$/)).toBeVisible();
  await other.context.close();
  expect(errors).toEqual([]);
  expect(errorsThere).toEqual([]);
});

test('a code that fails validation on the title screen is refused with a plain message, and nothing starts (R67)', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page);
  const good = await exportCode(createInitialState(5, PARAMS));
  const cases: [string, string][] = [
    ['hello', 'That is not a save code from this game.'],
    [good.slice(0, -4), 'That save code is damaged or incomplete. Check that you copied all of it.'],
    [good.replace('FOUNDER-SAVE-1.', 'FOUNDER-SAVE-2.'), 'That save code comes from a different version of the game, which this one cannot load.'],
    ['', 'Paste a save code into the box first.'],
  ];
  for (const [code, message] of cases) {
    if (code === cases[0][0]) await loadOnTitle(page, code);
    else {
      await page.getByLabel('Paste a save code').fill(code);
      await page.getByRole('button', { name: 'Load save code' }).click();
    }
    await expect(page.getByRole('alert').filter({ hasText: message })).toHaveText(message);
    await expect(page.getByLabel('Paste a save code')).toHaveAttribute('aria-invalid', 'true');
  }
  // Still on the title screen, with nothing saved.
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
  expect(await saves(page)).toEqual([null, null, null]);
  expect(errors).toEqual([]);
});

test('a code that fails validation in play changes neither the game nor its saves (R67, P10)', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page);
  await page.getByLabel('Company name (optional)').fill('Keep Me Ltd');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await expect(hudValue(page, 'Time')).toHaveText(/^Day 1 · 09:0[2-9]$/, { timeout: 10_000 });
  const dialog = await openSaveCode(page);
  await expect(dialog.getByLabel('Your save code', { exact: true })).toHaveValue(CODE);
  const before = { time: await hudValue(page, 'Time').textContent(), cash: await hudValue(page, 'Cash').textContent(), saves: await saves(page) };

  const crafted = `${JSON.stringify({ format: SAVE_FORMAT, version: 1, build: 'x', generation: 1, day: 1, checksum: checksum('{}') })}\n{}`;
  for (const [code, message] of [
    ['FOUNDER-SAVE-1.z.AAAA.00000000', 'That save code is damaged or incomplete. Check that you copied all of it.'],
    [await packCode(crafted, 'z'), 'That save code holds something this game cannot load. It may have been changed.'],
  ]) {
    await dialog.getByLabel('Paste a save code').fill(code);
    await dialog.getByRole('button', { name: 'Load save code' }).click();
    await expect(dialog.getByRole('alert')).toHaveText(`${message} Your current game has not been changed.`);
  }
  expect({ time: await hudValue(page, 'Time').textContent(), cash: await hudValue(page, 'Cash').textContent(), saves: await saves(page) }).toEqual(before);
  await dialog.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('dialog', { name: 'Paused' }).getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByText('Keep Me Ltd', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a crafted code is shown only as text and nothing in it runs; prototype keys are refused (R67)', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page);
  // A code someone else made: a company name that is markup with a script in it.
  const name = '<img src=x onerror=alert(1)>';
  const code = await exportCode({ ...createInitialState(77, PARAMS), companyName: name });
  // And one whose state carries a prototype key, with every checksum right.
  const body = JSON.stringify(createInitialState(78, PARAMS)).replace('{"stateVersion"', '{"__proto__":{"polluted":"yes"},"stateVersion"');
  const polluting = await packCode(`${JSON.stringify({ format: SAVE_FORMAT, version: 1, build: 'x', generation: 1, day: 1, checksum: checksum(body) })}\n${body}`, 'z');

  await loadOnTitle(page, polluting);
  await expect(page.getByRole('alert')).toHaveText('That save code holds something this game cannot load. It may have been changed.');
  expect(await page.evaluate(() => (({}) as Record<string, unknown>).polluted)).toBeUndefined();

  await page.getByLabel('Paste a save code').fill(code);
  await page.getByRole('button', { name: 'Load save code' }).click();
  await expect(page.getByText(name, { exact: true })).toBeVisible();
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  // The menu's code for it carries the name, inside a form value only.
  const dialog = await openSaveCode(page);
  await expect(dialog.getByLabel('Your save code', { exact: true })).toHaveValue(CODE);
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
