// The ledger view and the event feed in a real browser (R58, R57): approve a payment and settle it,
// open the ledger from the station list, read cash postings with their running balance, follow the
// payment from a posting to its steps, and open the event feed.
import { expect, test } from '@playwright/test';
import { skipTutorial } from '../app/tutorial-skip.ts';

test('the ledger lists postings by account and follows a payment through settlement', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await page.getByRole('button', { name: 'Open Authorisation queue' }).click();
  const payment = page.getByRole('region', { name: 'Authorisation queue' }).getByRole('article').first();
  await expect(payment).toBeVisible({ timeout: 40_000 });
  await payment.getByRole('button', { name: 'Approve' }).click();
  await page.getByRole('button', { name: 'Close Authorisation queue' }).click();
  await page.getByRole('button', { name: 'Open Settlement' }).click();
  await page.getByRole('region', { name: 'Settlement' }).getByRole('button', { name: 'Run settlement' }).click();
  await page.getByRole('button', { name: 'Close Settlement' }).click();

  await page.getByRole('button', { name: 'Open Ledger' }).click();
  const ledger = page.getByRole('region', { name: 'Ledger' });
  await expect(ledger.getByText(/^\d+ postings\. Every posting balances: its debits \(\+\) and credits \(−\) sum to £0\.00/)).toBeVisible();
  const byAccount = ledger.getByRole('region', { name: 'Postings by account' });
  await expect(byAccount.getByLabel('Account')).toHaveValue('cash');
  await expect(byAccount.getByText(/^Balance £[\d,]+\.\d\d, the sum of its 3 postings\.$/)).toBeVisible();
  const postings = byAccount.getByRole('list', { name: 'Postings on Your cash' }).getByRole('article');
  // The founder's capital, the batch, and the sponsor bank's first collateral, newest first.
  await expect(postings).toHaveCount(3);
  const settled = postings.filter({ hasText: /Settlement batch-1: / });
  await expect(settled).toHaveCount(1);
  await expect(postings.last().getByText('Founder pays in starting capital')).toBeVisible();
  await expect(postings.last().getByText('Your cash: +£5,000.00 debit · balance after £5,000.00')).toBeVisible();

  // Another account: the merchant's unsettled funds.
  await byAccount.getByLabel('Account').selectOption({ value: 'merchant:m1:unsettled' });
  await expect(byAccount.getByText(/^Balance −?£[\d,]+\.\d\d(, the sum of its \d+ postings?\.|\. No postings yet\.)$/)).toBeVisible();
  await byAccount.getByLabel('Account').selectOption({ value: 'cash' });

  // Follow the payment from the settlement posting.
  await settled.getByRole('button', { name: /^Follow pay-\d+$/ }).click();
  const byPayment = ledger.getByRole('region', { name: 'Postings by payment' });
  const steps = byPayment.getByRole('list', { name: /^Steps of pay-\d+$/ }).locator(':scope > li');
  await expect(steps.nth(0).getByRole('heading')).toHaveText(/^Authorisation request · Day 1 · \d\d:\d\d$/);
  await expect(steps.nth(1).getByRole('heading')).toHaveText(/^Approved · /);
  await expect(steps.nth(2).getByRole('heading')).toHaveText(/^Captured · /);
  await expect(steps.nth(3).getByRole('heading')).toHaveText(/^Settled in batch-1 · /);
  await expect(steps.last().getByRole('heading')).toHaveText(/^Payout due · Day 2 · 09:00$/);
  await expect(steps.nth(1).getByText('No posting: no money moved at this step.')).toBeVisible();
  await expect(steps.nth(2).getByText(/^Posting p\d+: Capture pay-\d+ for /)).toBeVisible();

  await page.getByRole('button', { name: 'Open Event feed' }).click();
  const feed = page.getByRole('region', { name: 'Event feed' });
  await expect(feed.getByText('Money that moved for a reason you did not just choose, newest first, with why.')).toBeVisible();
  const topUp = feed.getByRole('article', { name: /^Collateral top-up: £[\d,]+\.\d\d from your cash$/ });
  await expect(topUp.getByText(/^At settlement batch-1, which you ran: Collateral required rose to /)).toBeVisible();
  await expect(topUp.getByRole('list', { name: 'Accounts affected' }).getByText(/^Your cash: −£[\d,]+\.\d\d credit$/)).toBeVisible();
  expect(errors).toEqual([]);
});
