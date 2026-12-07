// The sponsor bank in a real browser (R17, R37): the HUD shows the day and time, the cutoff and the
// next deadline, cash, reserves, collateral required against held and this period's chargeback
// ratio against the thresholds; the first settlement takes the collateral from cash and the bank
// says why. On a phone (the compact layout, R84) the test expands the status before it reads a
// figure the slim bar does not show, and folds it away before it taps anything else. The end of a run and its rewind take days of play, so they are tested in
// bank.hud.test.ts on the same model the screen draws.
import { expect, test } from '@playwright/test';
import { collapseStatus, expandStatus, hudValue } from '../app/hud-locator.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';
import { openFromList } from '../app/stations.ts';

test('the HUD shows the sponsor bank’s figures, and the first settlement takes collateral from cash', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await expandStatus(page);
  await expect(hudValue(page, 'Time')).toHaveText(/^Day 1 · 09:0\d$/);
  await expect(hudValue(page, 'Next deadline')).toHaveText('No evidence deadlines');
  await expect(hudValue(page, 'Cash')).toHaveText('£5,000.00');
  await expect(hudValue(page, 'Reserves held')).toHaveText('£0.00');
  await expect(hudValue(page, 'Collateral')).toHaveText('£500.00 required · £0.00 held · £500.00 more taken from cash at the next settlement');
  await expect(hudValue(page, 'Chargeback ratio')).toHaveText('No payments settled yet · 0 chargebacks / 0 settled · period 1, days 1–3');
  await expect(hudValue(page, 'Sponsor bank thresholds')).toHaveText('Early warning 0.65% · excessive 0.90% · from 5 chargebacks: not applied yet (0 of 5)');
  await expect(page.getByLabel('Sponsor bank')).toBeHidden();

  await collapseStatus(page);
  await openFromList(page, 'Settlement');
  await page.getByRole('region', { name: 'Settlement' }).getByRole('button', { name: 'Run settlement' }).click();
  await expandStatus(page);
  await expect(hudValue(page, 'Collateral')).toHaveText('£500.00 required · £500.00 held');
  await expect(hudValue(page, 'Cash')).toHaveText('£4,500.00');
  await expect(page.getByLabel('Sponsor bank')).toHaveText(/^Collateral required rose to £500\.00 .*so £500\.00 was taken from cash\. Why: the sponsor bank holds collateral from your first settlement\.$/);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  expect(errors).toEqual([]);
});
