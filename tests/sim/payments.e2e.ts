// The authorisation queue in a real browser (R8, R22, R23): open the station, see a payment with its
// signals and what each decision earns or costs, and approve, decline and hold it by button and by key.
import { expect, test, type Page } from '@playwright/test';
import { skipTutorial } from '../app/tutorial-skip.ts';
import { openFromList, openStationList } from '../app/stations.ts';

async function openQueue(page: Page) {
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
  const open = page.getByRole('button', { name: 'Open Authorisation queue' });
  await expect(open).toHaveAttribute('aria-expanded', 'false');
  await open.click();
  // The list's own button says the panel is open, whether or not the list is drawn now.
  const listToggle = page.locator('#station-list').getByRole('button', { name: 'Close Authorisation queue', includeHidden: true });
  await expect(listToggle).toHaveAttribute('aria-expanded', 'true');
  const panel = page.getByRole('region', { name: 'Authorisation queue' });
  await expect(panel).toBeVisible();
  // Day 1's payments are spread one to each slot of the day, so the first is due within half a minute.
  const payments = panel.getByRole('article');
  await expect(payments.first()).toBeVisible({ timeout: 40_000 });
  return { panel, payments, errors };
}

test('a queued payment shows its signals and outlook, and approve, decline and hold act on it', async ({ page }) => {
  const { panel, payments, errors } = await openQueue(page);
  const first = payments.first();
  for (const term of ['Amount', 'Merchant', 'Merchant age', 'Card', 'Card age', 'Card and IP country', '3-D Secure', 'Card velocity', 'Risk score']) {
    await expect(first.getByRole('term').filter({ hasText: new RegExp(`^${term}$`) })).toBeVisible();
  }
  await expect(first.getByText(/^Approve earns £\d+\.\d\d margin\. If it is fraud, a chargeback costs £[\d,]+\.\d\d/)).toBeVisible();
  await expect(first.getByText(/^Decline earns nothing\. If it is genuine, it is a false decline/)).toBeVisible();
  await expect(first.getByText(/^Card age$/).locator('xpath=following-sibling::dd[1]')).toHaveText(/^First seen /);
  // The list's backlog, read whether or not it is drawn (in the compact 3D layout it waits behind Stations).
  await expect(page.locator('#station-list ul.stations')).toContainText(/\b\d+ waiting\./);

  // Hold: it stays in the queue, says it is held, and loses its hold button.
  const label = await first.getAttribute('aria-label');
  await first.getByRole('button', { name: 'Hold for review' }).click();
  const held = panel.getByRole('article', { name: label ?? '' });
  await expect(held.getByText(/^Held for review: declined as abandoned at 17:00/)).toBeVisible();
  await expect(held.getByRole('button', { name: 'Hold for review' })).toBeHidden();
  // Approve by button: it leaves the queue.
  await held.getByRole('button', { name: 'Approve' }).click();
  await expect(held).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('A and D act on the selected payment while the panel is open, and not once it is closed', async ({ page }) => {
  // Two payments are queued by the end of the second of day 1's slots, at most 48 real seconds in.
  test.setTimeout(120_000);
  const { payments, errors } = await openQueue(page);
  await expect(payments.nth(1)).toBeVisible({ timeout: 60_000 });
  const first = payments.first();
  const label = (await first.getAttribute('aria-label')) ?? '';
  await expect(page.getByRole('listitem').filter({ has: page.getByRole('article', { name: label }) })).toHaveAttribute('aria-current', 'true');
  await expect(first.getByText('Selected', { exact: true })).toBeVisible();
  await page.keyboard.press('d');
  await expect(page.getByRole('article', { name: label })).toHaveCount(0);

  const next = (await payments.first().getAttribute('aria-label')) ?? '';
  await page.getByRole('button', { name: 'Close Authorisation queue' }).click();
  await page.keyboard.press('a');
  await openFromList(page, 'Authorisation queue');
  await expect(page.getByRole('article', { name: next })).toBeVisible();
  await page.keyboard.press('A');
  await expect(page.getByRole('article', { name: next })).toHaveCount(0);
  expect(errors).toEqual([]);
});
