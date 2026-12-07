// The disputes station in a real browser (R27): it opens from the station list as a region of its
// own, says nothing waits before any chargeback, and lists its sections. Chargebacks arrive a business
// day or more after approval (2 real minutes each), so their content is checked in disputes-panel.test.ts.
import { expect, test } from '@playwright/test';
import { openStationList } from '../app/stations.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

test('the disputes station opens its panel and says nothing waits before any chargeback', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  // In the compact 3D layout of a phone the list waits behind the Stations control (R86).
  await openStationList(page);
  const station = page.getByRole('listitem').filter({ hasText: 'Accept or fight chargebacks.' });
  await expect(station.getByText('Nothing waiting.')).toBeVisible();
  await station.getByRole('button', { name: 'Open Disputes' }).click();
  const panel = page.getByRole('region', { name: 'Disputes' });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('region', { name: 'Chargebacks to answer' }).getByText('No chargebacks to answer.')).toBeVisible();
  await expect(panel.getByRole('region', { name: 'Fights waiting for a result' }).getByText('No fights waiting.')).toBeVisible();
  await expect(panel.getByRole('region', { name: 'Outcomes' }).getByText('No outcomes yet.')).toBeVisible();
  // The list's Close, or the sheet's own where the list was put away when the panel opened.
  await page.getByRole('button', { name: 'Close Disputes' }).click();
  await expect(panel).toBeHidden();
  expect(errors).toEqual([]);
});
