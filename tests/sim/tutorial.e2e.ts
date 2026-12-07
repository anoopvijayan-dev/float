// The tutorial in a real browser (R61, R16): a new game opens on the welcome with the clock
// stopped; the first payment raises the review prompt and the clock stops again; "Show me" opens
// the Authorisation queue; deciding the payment closes it; "Skip tutorial" ends it and time runs.
// In the compact 3D layout of a phone each prompt waits in the notice slot until the player opens
// it (R86); the clock is stopped all the same.
import { expect, test, type Page } from '@playwright/test';
import { hudValue } from '../app/hud-locator.ts';
import { openFromList, showNotice } from '../app/stations.ts';

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

const card = (page: Page) => page.getByRole('complementary', { name: /^(Your first day|Review a payment|Respond to a chargeback|Run settlement)$/ });
const clock = (page: Page) => hudValue(page, 'Time');

async function expectFrozen(page: Page, ms = 1500) {
  const frozen = (await clock(page).textContent()) ?? '';
  await page.waitForTimeout(ms);
  await expect(clock(page)).toHaveText(frozen);
}

test('a new game guides the player to review a payment, with the clock stopped while each prompt shows', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
  await showNotice(page, 'Your first day');
  await expect(card(page)).toHaveAccessibleName('Your first day');
  await expect(card(page).getByText('Tutorial', { exact: true })).toBeVisible();
  await expect(clock(page)).toHaveText('Day 1 · 09:00');
  await expectFrozen(page);
  await page.getByRole('button', { name: 'Start the tutorial' }).click();
  // The first payment arrives early in day 1 and raises the review prompt.
  await showNotice(page, 'Review a payment', 'click', 40_000);
  await expect(card(page)).toHaveAccessibleName('Review a payment');
  await expect(card(page).getByText('Tutorial · step 1 of 3')).toBeVisible();
  await expectFrozen(page);
  for (const name of ['Show me', 'Skip tutorial']) {
    const box = await page.getByRole('button', { name }).boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);
  }
  await page.getByRole('button', { name: 'Show me' }).click();
  const panel = page.getByRole('region', { name: 'Authorisation queue' });
  await expect(panel).toBeVisible();
  await expect(card(page)).toBeHidden();
  const payment = panel.getByRole('article').first();
  await expect(payment).toBeVisible();
  // Time runs again once the prompt is closed.
  const before = (await clock(page).textContent()) ?? '';
  await expect(clock(page)).not.toHaveText(before, { timeout: 5_000 });
  await payment.getByRole('button', { name: 'Approve' }).click();
  await expect(card(page)).toBeHidden();
  expect(errors).toEqual([]);
});

test('skipping the tutorial from the welcome closes it for good and starts the clock', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
  await showNotice(page, 'Your first day');
  await page.getByRole('button', { name: 'Skip tutorial' }).click();
  await expect(card(page)).toBeHidden();
  const before = (await clock(page).textContent()) ?? '';
  await expect(clock(page)).not.toHaveText(before, { timeout: 5_000 });
  // No prompt comes when the first payment arrives.
  await openFromList(page, 'Authorisation queue');
  await expect(page.getByRole('region', { name: 'Authorisation queue' }).getByRole('article').first()).toBeVisible({ timeout: 40_000 });
  await expect(card(page)).toBeHidden();
  expect(errors).toEqual([]);
});
