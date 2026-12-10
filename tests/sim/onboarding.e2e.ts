// Merchant applications in a real browser (R42, R44, R8), on desktop and both phone profiles. The
// page's clock is Playwright's, so the first business day passes in moments and the first
// application arrives at day 2's open. The station list shows it waiting and a day's work against
// one person's; the panel shows its signals in words. On the phones the player picks a reserve and
// approves it (a double press applies once), and the new merchant is on the books with that reserve.
// On desktop the player declines it with the D key while the panel is open (R8), and no merchant joins.
import { expect, test, type Page } from '@playwright/test';
import { skipTutorial } from '../app/tutorial-skip.ts';
import { openFromList, withStationList } from '../app/stations.ts';

const stationList = (page: Page) => page.locator('#station-list ul.stations');

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

/** Plays game time on the page's clock, a slice at a time so each frame is drawn. */
async function playFor(page: Page, ms: number): Promise<void> {
  for (let left = ms; left > 0; left -= 5_000) await page.clock.runFor(Math.min(left, 5_000));
}

test('an application arrives on day 2, shows its signals, and is approved with the reserve picked or declined by key (R42, R44, R8)', async ({ page }, info) => {
  test.setTimeout(240_000);
  const errors = watchErrors(page);
  await page.clock.install();
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await withStationList(page, async () => {
    await expect(stationList(page).getByRole('listitem').filter({ hasText: 'Merchant applications' })).toContainText('Nothing waiting.');
  });
  await openFromList(page, 'Merchants');
  await expect(page.getByRole('region', { name: 'Merchants' }).getByText('A day’s work: about 11 items from 2 merchants; one person clears about 30.')).toBeVisible();
  await page.getByRole('button', { name: 'Close Merchants' }).first().click();
  // The first business day passes; day 2 opens with the first application.
  await playFor(page, 125_000);
  await withStationList(page, async () => {
    await expect(stationList(page).getByRole('listitem').filter({ hasText: 'Merchant applications' })).toContainText(/1 waiting; first withdrawn Day 5 · 17:00\./);
  });

  await openFromList(page, 'Merchant applications');
  const panel = page.getByRole('region', { name: 'Merchant applications' });
  const card = panel.getByRole('article').first();
  await expect(card).toBeVisible();
  for (const term of ['Business type', 'Months trading', 'Website and stock check', 'Director check', 'Expected monthly volume', 'Average ticket']) {
    await expect(card.getByRole('term').filter({ hasText: new RegExp(`^${term}$`) })).toBeVisible();
  }
  await expect(card.getByText(/^(Café, low|Online electronics shop, high|Subscription box, medium) risk$/)).toBeVisible();
  await expect(card.getByText(/^Trading for \d+ months?$/)).toBeVisible();
  await expect(card.getByText(/^Withdrawn at Day 5 · 17:00 unless you decide it first\.$/)).toBeVisible();
  const title = ((await card.getByRole('heading').textContent()) ?? '').trim();
  const name = title.split(',')[0];

  if (info.project.name === 'desktop') {
    await page.keyboard.press('d');
    await expect(panel.getByText('No applications waiting.')).toBeVisible();
    await openFromList(page, 'Merchants');
    await expect(page.getByRole('region', { name: 'Merchants' }).getByRole('article')).toHaveCount(2);
  } else {
    await card.getByLabel('Reserve if approved').selectOption({ label: 'Rolling 5.00%' });
    await expect(card.getByText('Rolling: holds 5.00% of each payout for 9 business days, then releases it.')).toBeVisible();
    await card.getByRole('button', { name: `Approve ${title} with the reserve picked` }).dblclick();
    await expect(panel.getByText('No applications waiting.')).toBeVisible();
    // On the books with the reserve picked; it starts sending payments tomorrow.
    await openFromList(page, 'Merchants');
    const merchants = page.getByRole('region', { name: 'Merchants' });
    await expect(merchants.getByRole('article')).toHaveCount(3);
    const merchant = merchants.getByRole('article', { name: `Merchant ${name}` });
    await expect(merchant.getByText(/^Reserve$/).locator('xpath=following-sibling::dd[1]')).toHaveText('Rolling: holds 5.00% of each payout for 9 business days, then releases it.');
    await expect(merchants.getByText(/^A day’s work: about \d+ items from 3 merchants; one person clears about 30\.$/)).toBeVisible();
  }
  expect(errors).toEqual([]);
});
