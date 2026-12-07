// Two writers across versions (R70): a tab of this build left open while a newer build, in another
// tab, writes its save into the main slots. The open tab's next save must not write over it.
import { expect, test, type Page } from '@playwright/test';
import { PARAMS } from '../../src/params/params.ts';
import { SAVE_VERSION, serialiseSave } from '../../src/save/serialise.ts';
import { tick } from '../../src/sim/core.ts';
import { createInitialState } from '../../src/sim/state.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

const PREVIEW = '/off/play/';
const MAIN = { a: 'float.founder.save.a', b: 'float.founder.save.b', meta: 'float.founder.save.meta' };
const SETTINGS = JSON.stringify({ version: 1, desk2d: true, reducedMotion: false, fov: 75, quality: 'auto', sound: false });

const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);

const stored = (page: Page) => page.evaluate((keys) => Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])), Object.values(MAIN));

test('a tab of this build still open when a newer build saves in another tab never writes over the newer save (R70, two writers across versions)', async ({ page, context }) => {
  await page.goto(PREVIEW);
  await page.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('float.founder.settings', s);
  }, SETTINGS);
  await page.reload();
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  // This build saves twice, so both main slots hold its saves and it knows where its last one is.
  for (let i = 0; i < 2; i++) {
    await setHidden(page, true);
    await setHidden(page, false);
  }
  const mine = await stored(page);
  const meta = JSON.parse(mine[MAIN.meta] as string) as { current: 'a' | 'b'; generation: number };

  // A newer build in a second tab loads this game, migrates it, and saves into the other slot with a
  // meta record pointing at it, as R69 says it will.
  const other = await context.newPage();
  await other.goto(PREVIEW);
  const state = tick(createInitialState(41, PARAMS), PARAMS.clock.realMsPerBusinessDay, PARAMS).state;
  const into = meta.current === 'a' ? 'b' : 'a';
  const newer = serialiseSave({ ...state, companyName: 'Future Pay' }, { build: 'next', generation: meta.generation + 1 }).replace(`"version":${SAVE_VERSION},`, `"version":${SAVE_VERSION + 1},`);
  const newerMeta = JSON.stringify({ version: 1, build: 'next', generation: meta.generation + 1, current: into, day: 2 });
  await other.evaluate(
    ([k, v, mk, mv]) => {
      localStorage.setItem(k, v);
      localStorage.setItem(mk, mv);
    },
    [MAIN[into], newer, MAIN.meta, newerMeta] as const,
  );
  // The newer save has reached the first tab. WebKit hands one tab's storage writes to another
  // asynchronously; under load the first tab could otherwise save before it can see them, which is
  // the two tabs saving at once, not a newer build that has already saved.
  await expect.poll(async () => (await stored(page))[MAIN.meta]).toBe(newerMeta);
  await expect.poll(async () => (await stored(page))[MAIN[into]]).toBe(newer);

  // The first tab goes to the background again, and saves.
  for (let i = 0; i < 3; i++) {
    await setHidden(page, true);
    await setHidden(page, false);
  }
  const after = await stored(page);
  // Before the fix (hardener, 2026-12-06) the first tab's next save went into this slot.
  expect(after[MAIN[into]]).toBe(newer);
  expect(after[MAIN.meta]).toBe(newerMeta);
  await other.close();
});
