// Hiring in a real browser (R45, R47, R16): the station list says hiring is not open yet; doing
// each core job once (approve the first payment, run settlement, accept the chargeback the tutorial
// brings to day 2's open) unlocks it and raises the first-hire prompt; "Choose a hire" opens the
// hiring screen, which stops the clock while it is open, with each role's candidates and their
// skill, salary and capacity; hiring one puts them on staff and draws their role a new slate.
// The chargeback arrives a business day after approval, so this test plays about 2 real minutes.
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

const clock = (page: Page) => hudValue(page, 'Time');
const tutorialCard = (page: Page) => page.getByRole('complementary', { name: /^(Your first day|Review a payment|Respond to a chargeback|Run settlement)$/ });

async function expectFrozen(page: Page, ms = 1500) {
  const frozen = (await clock(page).textContent()) ?? '';
  await page.waitForTimeout(ms);
  await expect(clock(page)).toHaveText(frozen);
}

test('doing each core job unlocks hiring and prompts the first hire; the hiring screen stops the clock and hires', async ({ page }) => {
  test.setTimeout(300_000);
  const errors = watchErrors(page);
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
  // Read whether or not the list is drawn: in the compact 3D layout of a phone it waits behind the
  // Stations control (R86).
  const hiringItem = page.getByRole('listitem', { includeHidden: true }).filter({ hasText: 'Staff to work a station’s queue.' });
  await expect(hiringItem).toContainText('Not open yet.');
  await showNotice(page, 'Your first day');
  await page.getByRole('button', { name: 'Start the tutorial' }).click();

  // Review a payment.
  await showNotice(page, 'Review a payment', 'click', 40_000);
  await expect(tutorialCard(page)).toHaveAccessibleName('Review a payment');
  await page.getByRole('button', { name: 'Show me' }).click();
  const auth = page.getByRole('region', { name: 'Authorisation queue' });
  await auth.getByRole('article').first().getByRole('button', { name: 'Approve' }).click();

  // Run a settlement.
  await openFromList(page, 'Settlement');
  await page.getByRole('region', { name: 'Settlement' }).getByRole('button', { name: 'Run settlement' }).click();

  // Before the last job, the screen says what unlocks it.
  await openFromList(page, 'Hiring');
  const screen = page.getByRole('region', { name: 'Hiring' });
  await expect(screen.getByText('Hiring opens once you respond to a chargeback, or at the end of Day 3 at the latest. Done so far: review a payment, run a settlement.')).toBeVisible();
  // The clock stops while the hiring screen is open (R16).
  await expectFrozen(page);
  await page.getByRole('button', { name: 'Close Hiring' }).click();

  // Respond to the chargeback the tutorial brings to day 2's open.
  await showNotice(page, 'Respond to a chargeback', 'click', 180_000);
  await expect(tutorialCard(page)).toHaveAccessibleName('Respond to a chargeback');
  await page.getByRole('button', { name: 'Show me' }).click();
  await page.getByRole('region', { name: 'Disputes' }).getByRole('button', { name: 'Accept' }).first().click();

  // Hiring unlocks, and the game prompts the first hire.
  await showNotice(page, 'Make your first hire', 'click', 30_000);
  const prompt = page.getByRole('complementary', { name: 'Make your first hire' });
  await expect(prompt).toBeVisible();
  await expect(prompt.getByText('You have done each job once: reviewed a payment, answered a chargeback and run settlement.', { exact: false })).toBeVisible();
  await expect(hiringItem).toContainText('Open: nobody on staff yet.');
  for (const name of ['Choose a hire', 'Later']) {
    const box = await prompt.getByRole('button', { name }).boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);
  }
  await prompt.getByRole('button', { name: 'Choose a hire' }).click();
  await expect(prompt).toBeHidden();
  await expect(screen).toBeVisible();
  await expectFrozen(page);

  // Each role offers 2 or 3 candidates, each with skill, salary and capacity.
  const analysts = screen.getByRole('region', { name: 'Payments analyst' });
  const candidates = analysts.getByRole('article');
  const n = await candidates.count();
  expect(n).toBeGreaterThanOrEqual(2);
  expect(n).toBeLessThanOrEqual(3);
  const first = candidates.first();
  await expect(first.getByRole('definition').nth(0)).toHaveText(/^Skill [1-5] of 5$/);
  await expect(first.getByRole('definition').nth(1)).toHaveText(/^£[\d,]+\.\d\d a pay period \(every 3 business days\)$/);
  await expect(first.getByRole('definition').nth(2)).toHaveText(/^\d+ items a business day$/);
  // The underwriter, for merchant applications, has candidates too (R47).
  const underwriters = await screen.getByRole('region', { name: 'Underwriter' }).getByRole('article').count();
  expect(underwriters).toBeGreaterThanOrEqual(2);
  expect(underwriters).toBeLessThanOrEqual(3);
  const name = (await first.getByRole('heading').textContent()) ?? '';
  const hire = first.getByRole('button', { name: `Hire ${name} as payments analyst` });
  const box = await hire.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  // A double click hires once (R21).
  await hire.dblclick();
  await expect(screen.getByRole('listitem').filter({ hasText: `${name}, payments analyst at the Authorisation queue desk since Day 2` })).toHaveCount(1);
  await expect(screen.getByText('1 person on staff. Hire more to take on more queues.')).toBeVisible();
  await expect(screen.getByText(/^Next payday: Day 3 · 17:00, £[\d,]+\.\d\d in salaries from your cash\.$/)).toBeVisible();
  await expect(hiringItem).toContainText('1 person on staff.');
  // The role's slate is drawn afresh, without the hire.
  await expect(analysts.getByRole('heading', { name, exact: true })).toHaveCount(0);
  await expect(analysts.getByRole('article').first()).toBeVisible();

  // Closing the screen lets time run again.
  await page.getByRole('button', { name: 'Close Hiring' }).click();
  const before = (await clock(page).textContent()) ?? '';
  await expect(clock(page)).not.toHaveText(before, { timeout: 5_000 });
  expect(errors).toEqual([]);
});
