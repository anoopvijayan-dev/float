// Two tabs and a save code (R66, R72): found by the T24 hardening run. Tab B loads a save code and
// saves it (generation 2, slot b); tab A, still playing its own game, then saves on pagehide into
// slot b under the same generation, so the next visit continues tab A's game and the loaded one is
// gone without a word. T26's two-tab coordination by the generation counter fixes it: loading the
// code claims the save for tab B, and tab A, no longer the latest active tab, stops saving (R72).
import { expect, test } from '@playwright/test';
import { PARAMS } from '../../src/params/params.ts';
import { exportCode } from '../../src/save/code.ts';
import { createInitialState } from '../../src/sim/state.ts';
import { expectCompanyName } from '../app/hud-locator.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

test('a code loaded in one tab is not overwritten by another tab still playing (R72, T26)', async ({ context }) => {
  const a = await context.newPage();
  await a.goto('/off/play/');
  await a.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('float.founder.settings', JSON.stringify({ version: 1, desk2d: true, reducedMotion: false, fov: 75, quality: 'auto', sound: false }));
  });
  await a.reload();
  await a.getByLabel('Company name (optional)').fill('Tab A');
  await a.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(a);
  await a.evaluate(() => window.dispatchEvent(new Event('pagehide')));

  const b = await context.newPage();
  await b.goto('/off/play/');
  await b.getByText('Have a save code? Load it').click();
  await b.getByLabel('Paste a save code').fill(await exportCode({ ...createInitialState(31, PARAMS), companyName: 'Code Co' }));
  await b.getByRole('button', { name: 'Load save code' }).click();
  await expectCompanyName(b, 'Code Co');

  // Tab A, no longer the latest active tab, is hidden and would save.
  await a.waitForTimeout(1500);
  await a.evaluate(() => window.dispatchEvent(new Event('pagehide')));

  const next = await context.newPage();
  await next.goto('/off/play/');
  await expect(next.getByText(/^Saved in this browser: Code Co, /)).toBeVisible();
});
