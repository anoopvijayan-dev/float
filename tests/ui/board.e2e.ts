// The staff board in a real browser (R55), on desktop and both phone profiles, in the 2D desk. The
// station list offers no board while nobody is on staff. The test unlocks hiring by doing each core
// job once (as incidents.e2e.ts does) and hires a payments analyst; the list then offers the staff
// board, whose panel shows the authorisation queue's backlog, items worked today, decisions by
// rule, money lost by mistake kind and open incidents, and closes with one tap or click. The
// figures themselves are checked exactly in board.test.ts; the wall board in 3D in
// tests/e2e/board-3d.spec.ts.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { openFromList, openStationList, showNotice } from '../app/stations.ts';

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

const tutorialCard = (page: Page) => page.getByRole('complementary', { name: /^(Your first day|Review a payment|Respond to a chargeback|Run settlement)$/ });

async function expectTouchSized(control: Locator) {
  const box = await control.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  expect(box?.width).toBeGreaterThanOrEqual(44);
}

async function hireAPaymentsAnalyst(page: Page): Promise<string> {
  await showNotice(page, 'Your first day');
  await page.getByRole('button', { name: 'Start the tutorial' }).click();
  await showNotice(page, 'Review a payment', 'click', 40_000);
  await expect(tutorialCard(page)).toHaveAccessibleName('Review a payment');
  await page.getByRole('button', { name: 'Show me' }).click();
  await page.getByRole('region', { name: 'Authorisation queue' }).getByRole('article').first().getByRole('button', { name: 'Approve' }).click();
  await openFromList(page, 'Settlement');
  await page.getByRole('region', { name: 'Settlement' }).getByRole('button', { name: 'Run settlement' }).click();
  await showNotice(page, 'Respond to a chargeback', 'click', 180_000);
  await expect(tutorialCard(page)).toHaveAccessibleName('Respond to a chargeback');
  await page.getByRole('button', { name: 'Show me' }).click();
  await page.getByRole('region', { name: 'Disputes' }).getByRole('button', { name: 'Accept' }).first().click();
  await showNotice(page, 'Make your first hire', 'click', 30_000);
  const prompt = page.getByRole('complementary', { name: 'Make your first hire' });
  await prompt.getByRole('button', { name: 'Choose a hire' }).click();
  const first = page.getByRole('region', { name: 'Hiring' }).getByRole('region', { name: 'Payments analyst' }).getByRole('article').first();
  const name = (await first.getByRole('heading').textContent()) ?? '';
  await first.getByRole('button', { name: `Hire ${name} as payments analyst` }).click();
  await page.getByRole('button', { name: 'Close Hiring' }).click();
  return name;
}

test('once a station is staffed the staff board is offered, with each figure for that station (R55)', async ({ page }) => {
  test.setTimeout(300_000);
  const errors = watchErrors(page);
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
  // Nobody on staff: no board is offered.
  await expect(page.getByRole('button', { name: 'Open Staff board' })).toHaveCount(0);

  const name = await hireAPaymentsAnalyst(page);
  // In the compact 3D layout of a phone the list waits behind the Stations control (R86).
  await openStationList(page);
  const open = page.getByRole('button', { name: 'Open Staff board' });
  await expect(open).toBeVisible();
  await expectTouchSized(open);
  await open.click();
  const board = page.getByRole('region', { name: 'Staff board' });
  await expect(board).toBeVisible();
  await expect(board.getByText(/^1 staffed station\./)).toBeVisible();
  const row = board.getByRole('article', { name: 'Authorisation queue' });
  await expect(row).toBeVisible();
  // Only the staffed station has a row.
  await expect(board.getByRole('article')).toHaveCount(1);
  await expect(row.getByText(`Staffed by ${name} (payments analyst).`)).toBeVisible();
  await expect(row.getByText(/^Backlog: (nothing waiting|\d+ waiting)\.$/)).toBeVisible();
  await expect(row.getByText(/^Money lost by mistake kind: your rule £[\d,]+\.\d\d.*; slip £[\d,]+\.\d\d.*; judgement £[\d,]+\.\d\d.*\.$/)).toBeVisible();
  await expect(row.getByText(/^Open incidents: (none|\d+ \(inc-\d+(, inc-\d+)*\))\.$/)).toBeVisible();
  // The hire works the queue while the board is open, and the board keeps up.
  await expect(row.getByText(/^Worked today: [1-9]\d* items?\.$/)).toBeVisible({ timeout: 60_000 });
  await expect(row.getByText(new RegExp(`^Decisions by rule: ${name}, the fallback: “For any payment no rule matches, use your judgement\\.”: \\d+ decisions?, \\d+ mistakes?\\.$`))).toBeVisible();

  // One tap or click closes it.
  await page.getByRole('button', { name: 'Close Staff board' }).click();
  await expect(board).toBeHidden();
  expect(errors).toEqual([]);
});
