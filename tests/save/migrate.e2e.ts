// A save from a newer version, in a real browser (R70): after a rollback, the title screen says the
// saved game comes from a newer version and offers a new game; the newer save, its backup and its
// meta record are never written over; and the new game saves in a separate slot, which the next
// visit continues. Driven through roles and labels, in the 2D desk for speed.
import { expect, test, type Page } from '@playwright/test';
import { PARAMS } from '../../src/params/params.ts';
import { SAVE_VERSION, serialiseSave } from '../../src/save/serialise.ts';
import { tick } from '../../src/sim/core.ts';
import { createInitialState } from '../../src/sim/state.ts';
import { expectCompanyName } from '../app/hud-locator.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

const PREVIEW = '/off/play/';
const MAIN = { a: 'float.founder.save.a', b: 'float.founder.save.b', meta: 'float.founder.save.meta' };
const SEPARATE = { a: `float.founder.save.v${SAVE_VERSION}.a`, b: `float.founder.save.v${SAVE_VERSION}.b`, meta: `float.founder.save.v${SAVE_VERSION}.meta` };

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);

/** Every key the game saves under, as stored. */
const stored = (page: Page) =>
  page.evaluate((keys) => Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])), [...Object.values(MAIN), ...Object.values(SEPARATE)]);

/** A save the next format's build wrote, with a company name, and its backup and meta record. */
function newerSaves() {
  const state = { ...tick(createInitialState(41, PARAMS), PARAMS.clock.realMsPerBusinessDay * 2, PARAMS).state, companyName: 'Future Pay' };
  const next = (generation: number) => serialiseSave(state, { build: 'next', generation }).replace(`"version":${SAVE_VERSION},`, `"version":${SAVE_VERSION + 1},`);
  return { [MAIN.a]: next(3), [MAIN.b]: next(2), [MAIN.meta]: JSON.stringify({ version: 2, build: 'next', generation: 3, current: 'a', day: 3, tabs: [] }) };
}

test('a save from a newer version is left untouched, said so, and a new game is saved in a separate slot (R70)', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(PREVIEW);
  const newer = newerSaves();
  await page.evaluate((items) => {
    localStorage.clear();
    localStorage.setItem('float.founder.settings', JSON.stringify({ version: 1, desk2d: true, reducedMotion: false, fov: 75, quality: 'auto', sound: false }));
    for (const [k, v] of Object.entries(items)) localStorage.setItem(k, v);
  }, newer);
  await page.reload();

  const heading = page.getByRole('heading', { name: 'Your saved game is from a newer version' });
  await expect(heading).toBeVisible();
  await expect(page.getByText('It is kept exactly as it is, for when the newer version is back. A new game here is saved separately and will not overwrite it.', { exact: false })).toBeVisible();
  // Nothing to continue here, and nothing the newer save holds is shown as this build's game.
  await expect(page.getByRole('button', { name: 'Continue' })).toHaveCount(0);
  await expect(page.getByText(/Future Pay/)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Your saved game could not be read' })).toHaveCount(0);

  await page.getByLabel('Company name (optional)').fill('Rollback Pay');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await setHidden(page, true);
  const afterSave = await stored(page);
  for (const key of Object.values(MAIN)) expect(afterSave[key]).toBe(newer[key]);
  // Play starting saved (generation 1, R72), then hiding the page (generation 2).
  expect(JSON.parse(afterSave[SEPARATE.meta] as string)).toMatchObject({ version: 1, generation: 2, current: 'b', day: 1 });
  expect(afterSave[SEPARATE.a]).toMatch(new RegExp(`^\\{"format":"float\\.founder\\.save","version":${SAVE_VERSION},`));

  // The next visit says so again, and continues the game saved separately.
  await page.reload();
  await expect(heading).toBeVisible();
  await expect(page.getByText(/^Saved in this browser: Rollback Pay, Day 1 · \d\d:\d\d$/)).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expectCompanyName(page, 'Rollback Pay');
  await setHidden(page, true);
  const afterSecond = await stored(page);
  for (const key of Object.values(MAIN)) expect(afterSecond[key]).toBe(newer[key]);
  // The continue saved (generation 3, slot a, R72); hiding the page saves again (4, slot b) only if
  // a frame of play ran in between, since an unchanged game is not written twice.
  const second = JSON.parse(afterSecond[SEPARATE.meta] as string);
  expect([{ generation: 3, current: 'a' }, { generation: 4, current: 'b' }]).toContainEqual({ generation: second.generation, current: second.current });
  expect(errors).toEqual([]);
});

test('with a save of this version, no newer-version note is shown', async ({ page }) => {
  await page.goto(PREVIEW);
  const raw = serialiseSave(createInitialState(5, PARAMS), { build: 'e2e', generation: 1 });
  await page.evaluate(
    ([keys, text]) => {
      localStorage.clear();
      localStorage.setItem('float.founder.settings', JSON.stringify({ version: 1, desk2d: true, reducedMotion: false, fov: 75, quality: 'auto', sound: false }));
      localStorage.setItem(keys.a, text);
      localStorage.setItem(keys.meta, JSON.stringify({ version: 1, build: 'e2e', generation: 1, current: 'a', day: 1 }));
    },
    [MAIN, raw] as const,
  );
  await page.reload();
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your saved game is from a newer version' })).toHaveCount(0);
});

test('two tabs playing after a rollback: only the tab gone back to last saves, and neither writes over the newer save (R70, R72)', async ({ page, context }) => {
  const errors = watchErrors(page);
  await page.goto(PREVIEW);
  const newer = newerSaves();
  await page.evaluate((items) => {
    localStorage.clear();
    localStorage.setItem('float.founder.settings', JSON.stringify({ version: 1, desk2d: true, reducedMotion: false, fov: 75, quality: 'auto', sound: false }));
    for (const [k, v] of Object.entries(items)) localStorage.setItem(k, v);
  }, newer);
  await page.reload();
  // A second tab in the same browser, so the two share storage.
  const other = await context.newPage();
  const otherErrors = watchErrors(other);
  await other.goto(PREVIEW);
  for (const [tab, name] of [[page, 'Tab One Pay'], [other, 'Tab Two Pay']] as const) {
    await expect(tab.getByRole('heading', { name: 'Your saved game is from a newer version' })).toBeVisible();
    await tab.getByLabel('Company name (optional)').fill(name);
    await tab.getByRole('button', { name: 'Start' }).click();
    await skipTutorial(tab);
  }
  // The player switches between the two, back and forth, as a browser does (the tab left is hidden,
  // the one gone back to shown): each tab gone back to takes the save over (R72).
  const generation = (tab: Page) =>
    tab.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? '{"generation":0}') as { generation: number }).generation, SEPARATE.meta);
  await setHidden(page, true);
  for (let i = 0; i < 4; i++) {
    for (const [to, from] of [[page, other], [other, page]] as const) {
      await setHidden(from, true);
      // Read where the tab left saved last; storage reaches the other tab a moment later.
      const before = await generation(from);
      await setHidden(to, false);
      await expect.poll(() => generation(to)).toBeGreaterThan(before);
      // The claim lands a moment after the tab is shown: wait until the one left has heard of it.
      await expect(from.locator('.save-warning h2')).toHaveText('This game is saving in another tab');
      await expect(to.locator('.save-warning')).toBeHidden();
    }
  }
  // Tab two was gone back to last: tab one has stopped saving, says so, and its saves write nothing.
  const beforeRefused = await stored(page);
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  expect(await stored(page)).toEqual(beforeRefused);
  // The warning's own text (in the compact layout it waits in the notice slot, so it is read here
  // without opening it).
  await expect(page.locator('.save-warning h2')).toHaveText('This game is saving in another tab');
  await expect(other.locator('.save-warning')).toBeHidden();
  const after = await stored(page);
  for (const key of Object.values(MAIN)) expect(after[key]).toBe(newer[key]);
  // The separate slots hold a save of this build that a fresh visit can continue.
  const meta = JSON.parse(after[SEPARATE.meta] as string) as { current: 'a' | 'b' };
  expect(after[SEPARATE[meta.current]]).toMatch(new RegExp(`^\\{"format":"float\\.founder\\.save","version":${SAVE_VERSION},`));
  // A new visit now continues tab two's game, the one gone back to last.
  const visit = await context.newPage();
  await visit.goto(PREVIEW);
  await expect(visit.getByText(/^Saved in this browser: Tab Two Pay, Day 1 · \d\d:\d\d$/)).toBeVisible();
  await visit.close();
  // Closing tab two hands the focus to tab one, which may then take the save back: either game is
  // the one gone back to last, and a fresh visit continues it from the separate slots.
  await other.close();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your saved game is from a newer version' })).toBeVisible();
  await expect(page.getByText(/^Saved in this browser: Tab (One|Two) Pay, Day 1 · \d\d:\d\d$/)).toBeVisible();
  expect([...errors, ...otherErrors]).toEqual([]);
});
