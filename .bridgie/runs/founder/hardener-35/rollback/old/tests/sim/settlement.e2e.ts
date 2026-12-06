// Settlement and reserves in a real browser (R33, R36): approve a payment, see it waiting to settle
// with its fees, margin, reserve hold and payout, run the batch once, and change a merchant's
// reserve from the merchants panel.
import { expect, test } from '@playwright/test';
import { skipTutorial } from '../app/tutorial-skip.ts';

test('a captured payment waits to settle with its fees and payout, and the batch runs once', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await expect(page.getByText('Not run today; nothing waiting.')).toBeVisible();
  await page.getByRole('button', { name: 'Open Authorisation queue' }).click();
  const payment = page.getByRole('region', { name: 'Authorisation queue' }).getByRole('article').first();
  await expect(payment).toBeVisible({ timeout: 40_000 });
  await payment.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByText('Not run today; 1 capture waiting.')).toBeVisible();

  await page.getByRole('button', { name: 'Open Settlement' }).click();
  const panel = page.getByRole('region', { name: 'Settlement' });
  await expect(panel.getByText(/^Not run today\. Run it before the 17:00 cutoff/)).toBeVisible();
  const line = panel.getByRole('article').first();
  for (const term of ['Captures', 'Merchant service charge', 'Interchange and scheme fees', 'Your margin', 'Reserve hold', 'Net payout']) {
    await expect(line.getByRole('term').filter({ hasText: new RegExp(`^${term}$`) })).toBeVisible();
  }
  await expect(line.getByText(/^1 payment, £[\d,]+\.\d\d$/)).toBeVisible();
  const run = panel.getByRole('button', { name: 'Run settlement' });
  await run.dblclick();
  await expect(panel.getByText(/^Ran today at \d\d:\d\d \(batch-1\)\. Payouts are paid at 09:00 on Day 2\./)).toBeVisible();
  await expect(run).toBeDisabled();
  await expect(panel.getByRole('region', { name: 'Payouts due' }).getByText(/^Day 2 · 09:00: £[\d,]+\.\d\d to .+ \(batch-1\)$/)).toBeVisible();
  // A double press ran one batch.
  await expect(panel.getByRole('region', { name: 'Batches run' }).getByRole('listitem')).toHaveCount(1);
  await expect(page.getByText('Ran today.')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the merchants panel shows each reserve and changes it from the next batch', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await page.getByRole('button', { name: 'Open Merchants' }).click();
  const panel = page.getByRole('region', { name: 'Merchants' });
  const first = panel.getByRole('article').first();
  const reserve = first.getByText(/^Reserve$/).locator('xpath=following-sibling::dd[1]');
  // The café starts with a small fixed reserve.
  await expect(reserve).toHaveText('Fixed: holds 20.00% of each payout until £250.00 is held, released 12 business days after the merchant leaves.');
  await expect(first.getByText(/^Reserve held$/).locator('xpath=following-sibling::dd[1]')).toHaveText('£0.00');
  await expect(first.getByText('No holds yet.')).toBeVisible();
  await first.getByLabel('Change reserve').selectOption({ label: 'Rolling 20.00%' });
  await first.getByRole('button', { name: /^Set reserve for / }).click();
  await expect(reserve).toHaveText('Rolling: holds 20.00% of each payout for 9 business days, then releases it.');
  await expect(first.getByText('Reserve changed: it applies from the next settlement batch.')).toBeVisible();
  // And back again: a fresh command, so it applies.
  await first.getByLabel('Change reserve').selectOption({ label: 'Fixed, up to £250.00' });
  await first.getByRole('button', { name: /^Set reserve for / }).click();
  await expect(reserve).toHaveText(/^Fixed: holds 20\.00% of each payout until £250\.00 is held/);
  await first.getByLabel('Change reserve').selectOption({ label: 'Rolling 20.00%' });
  await first.getByRole('button', { name: /^Set reserve for / }).click();
  await expect(reserve).toHaveText(/^Rolling: holds 20\.00%/);
  expect(errors).toEqual([]);
});
