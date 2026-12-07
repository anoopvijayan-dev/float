// The model notes page and the one-time time notice in a real browser (R15, R59): /notes/ loads
// cleanly under the CSP, the title screen and the pause menu link to it in a new tab so the run is
// kept, and the first shown cutoff brings the time-compression notice once, without stopping play.
import { expect, test, type Page } from '@playwright/test';
import { hudValue } from '../app/hud-locator.ts';
import { showNotice } from '../app/stations.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';
import { NOTICE_HEADING } from '../../src/ui/notice.ts';

const TIME_TEXT =
  'Game time is compressed. A business day runs from 09:00 to the 17:00 settlement cutoff in 2 real minutes. ' +
  'Chargeback windows, evidence deadlines, reserve hold periods and the monitoring period are all compressed ' +
  'by one factor: one game day stands for 10 real days.';

function watch(page: Page): string[] {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`console ${m.type()}: ${m.text()}`);
  });
  page.on('request', (r) => {
    if (new URL(r.url()).origin !== 'http://127.0.0.1:4173') problems.push(`other origin: ${r.url()}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  return problems;
}

const notice = (page: Page) => page.getByRole('status', { name: 'About time in this game' });

for (const [site, game, robots] of [
  ['/off/', '/off/play/', 'noindex, nofollow'],
  ['/on/', '/on/', null],
] as const) {
  test.describe(`launch ${site === '/off/' ? 'off' : 'on'}`, () => {
    test('the notes page loads cleanly under the CSP, with the values and the time statement', async ({ page }) => {
      const problems = watch(page);
      const response = await page.goto(`${site}notes/`, { waitUntil: 'networkidle' });
      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Model notes');
      await expect(page.getByText(TIME_TEXT)).toBeVisible();
      const cutoff = page.getByRole('row', { name: /^Settlement cutoff, end of the business day/ });
      await expect(cutoff.getByRole('cell').first()).toHaveText('17:00');
      expect(await page.locator('meta[http-equiv="Content-Security-Policy"]').count()).toBe(1);
      expect(await page.locator('meta[name="robots"]').getAttribute('content', { timeout: 1000 }).catch(() => null)).toBe(robots);
      // The stylesheet applied, from the site's own origin.
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(11, 13, 16)');
      // No sideways page scroll, phone width included.
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.getByRole('link', { name: 'Back to the game' }).click();
      await expect(page).toHaveURL(game);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fintech founder');
      expect(problems).toEqual([]);
    });

    test('the title screen links to the notes in a new tab, keeping the game open (R59)', async ({ page, context }) => {
      await page.goto(game);
      const link = page.getByRole('link', { name: 'Model notes: what the game simplifies' });
      await expect(link).toHaveAttribute('target', '_blank');
      const box = await link.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      const [notes] = await Promise.all([context.waitForEvent('page'), link.click()]);
      await notes.waitForLoadState();
      expect(new URL(notes.url()).pathname).toBe(`${site}notes/`);
      await expect(notes.getByRole('heading', { level: 1 })).toHaveText('Model notes');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fintech founder');
    });
  });
}

test('the pause menu links to the notes in a new tab, and the run is kept (R59)', async ({ page, context }) => {
  await page.goto('/off/play/');
  await page.getByLabel('Company name (optional)').fill('Kept Ltd');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await page.getByRole('button', { name: 'Pause' }).click();
  const menu = page.getByRole('dialog', { name: 'Paused' });
  const link = menu.getByRole('link', { name: 'Model notes: what the game simplifies' });
  const [notes] = await Promise.all([context.waitForEvent('page'), link.click()]);
  await notes.waitForLoadState();
  expect(new URL(notes.url()).pathname).toBe('/off/notes/');
  await notes.close();
  await expect(menu).toBeVisible();
  await expect(page.locator('.company')).toHaveText('Kept Ltd');
  await menu.getByRole('button', { name: 'Resume' }).click();
  await expect(hudValue(page, 'Time')).toHaveText(/^Day 1 · 09:\d\d$/);
});

test.describe('time-compression notice (R15)', () => {
  test('is not shown before play shows a cutoff', async ({ page }) => {
    await page.goto('/off/play/');
    await expect(notice(page)).toHaveCount(0);
  });

  test('appears with the first shown cutoff, says the compression, and does not stop the clock', async ({ page }) => {
    const problems = watch(page);
    await page.goto('/off/play/');
    await page.getByRole('button', { name: 'Start' }).click();
    await skipTutorial(page);
    await expect(hudValue(page, 'Settlement cutoff')).toHaveText(/^17:00 /);
    // In the compact 3D layout of a phone it waits in the notice slot until the player opens it (R86).
    await showNotice(page, NOTICE_HEADING);
    await expect(notice(page)).toBeVisible();
    await expect(notice(page).getByText(TIME_TEXT)).toBeVisible();
    await expect(notice(page).getByRole('link', { name: 'Model notes' })).toHaveAttribute('href', '../notes/');
    // Non-modal: the clock keeps running and focus stays where it was.
    await expect(page.getByRole('button', { name: 'Got it' })).not.toBeFocused();
    const before = await hudValue(page, 'Time').textContent();
    await expect(hudValue(page, 'Time')).not.toHaveText(before ?? '', { timeout: 5000 });
    expect(problems).toEqual([]);
  });

  test('is shown once: dismissed, it stays gone through pause and resume', async ({ page }) => {
    await page.goto('/off/play/');
    await page.getByRole('button', { name: 'Start' }).click();
    await skipTutorial(page);
    await showNotice(page, NOTICE_HEADING);
    await expect(notice(page)).toHaveCount(1);
    const gotIt = page.getByRole('button', { name: 'Got it' });
    expect((await gotIt.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await gotIt.click();
    await expect(notice(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Pause' }).click();
    await page.getByRole('dialog', { name: 'Paused' }).getByRole('button', { name: 'Resume' }).click();
    await page.waitForTimeout(500);
    await expect(notice(page)).toHaveCount(0);
    await expect(page.locator('.notice')).toHaveCount(1);
  });

  test('links to the notes at the root after launch', async ({ page }) => {
    await page.goto('/on/');
    await page.getByRole('button', { name: 'Start' }).click();
    await skipTutorial(page);
    await showNotice(page, NOTICE_HEADING);
    await expect(notice(page).getByRole('link', { name: 'Model notes' })).toHaveAttribute('href', 'notes/');
  });
});
