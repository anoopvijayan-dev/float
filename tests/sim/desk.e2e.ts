// The minimal 2D desk in a real browser: the HUD shows the day and time, the cutoff and the
// ledger-derived cash in UK formats, and game time runs from the fixed-step loop.
import { expect, test } from '@playwright/test';
import { hudValue } from '../app/hud-locator.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';
import { openStationList } from '../app/stations.ts';

test('the desk HUD shows day and time, cutoff and cash, and the clock runs', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  const status = page.getByRole('region', { name: 'Status' });
  await expect(status).toBeVisible();
  const time = hudValue(page, 'Time');
  await expect(time).toHaveText(/^Day 1 · 09:0\d$/);
  await expect(hudValue(page, 'Settlement cutoff')).toHaveText(/^17:00 \(in [78]h \d\dm\)$/);
  await expect(hudValue(page, 'Cash')).toHaveText('£5,000.00');
  // One game minute per 250 ms of play: within 3 s the clock has moved past 09:05.
  await expect(time).toHaveText(/^Day 1 · 09:(0[5-9]|1\d)$/, { timeout: 5000 });
  // In the compact 3D layout of a phone the list waits behind the Stations control (R86).
  await openStationList(page);
  await expect(page.getByRole('heading', { level: 2, name: 'Stations' })).toBeVisible();
  await expect(page.getByRole('listitem').getByText('Authorisation queue', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('no game time passes while the page is hidden', async ({ page }) => {
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  const time = hudValue(page, 'Time');
  await expect(time).toHaveText(/^Day 1 · 09:0[1-9]$/, { timeout: 5000 });
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const frozen = await time.textContent();
  await page.waitForTimeout(1500);
  await expect(time).toHaveText(frozen ?? '');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(time).not.toHaveText(frozen ?? '', { timeout: 5000 });
});
