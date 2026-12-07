// Incidents in a real browser (R52, R53, R57), on desktop and both phone profiles. The test unlocks
// hiring by doing each core job once (as rules.e2e.ts does), hires a payments analyst and leaves
// everything to their judgement. Their first costly mistake is guaranteed within 2 business days: a
// wrong call, either one that comes by itself or a fraud approved and charged back the next business day. The game raises a notice without stopping play; it opens the
// incidents panel, which traces the cost to the decision, the staff member, the wrong call and the
// postings. Taking the queue back closes the incident, and the feed has the staff mistake.
import { expect, test, type Locator, type Page } from '@playwright/test';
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

const tutorialCard = (page: Page) => page.getByRole('complementary', { name: /^(Your first day|Review a payment|Respond to a chargeback|Run settlement)$/ });

async function expectTouchSized(control: Locator) {
  const box = await control.boundingBox();
  expect(box?.height, await control.evaluate((e) => e.outerHTML.slice(0, 80))).toBeGreaterThanOrEqual(44);
  expect(box?.width).toBeGreaterThanOrEqual(44);
}

async function hireAPaymentsAnalyst(page: Page): Promise<string> {
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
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

test('the first hire’s guaranteed mistake raises an incident that traces its cost, and a response closes it', async ({ page }) => {
  test.setTimeout(480_000);
  const errors = watchErrors(page);
  const name = await hireAPaymentsAnalyst(page);
  const hiredOn = Number(/^Day (\d+)/.exec((await hudValue(page, 'Time').textContent()) ?? '')?.[1]);

  // Within 2 business days the game raises the incident in a notice, and play goes on.
  // In the compact 3D layout of a phone it waits in the notice slot until the player opens it (R86).
  await showNotice(page, 'A staff decision cost money', 'click', 330_000);
  const notice = page.getByRole('complementary', { name: 'A staff decision cost money' });
  await expect(notice).toBeVisible();
  await expect(notice.getByRole('status')).toContainText(`${name} (payments analyst): judgement.`);
  const raisedOn = Number(/^Day (\d+)/.exec((await hudValue(page, 'Time').textContent()) ?? '')?.[1]);
  expect(raisedOn - hiredOn).toBeLessThanOrEqual(2);
  const time = (await hudValue(page, 'Time').textContent()) ?? '';
  await expect(hudValue(page, 'Time')).not.toHaveText(time, { timeout: 10_000 });
  await expectTouchSized(notice.getByRole('button', { name: 'Open incidents' }));

  await notice.getByRole('button', { name: 'Open incidents' }).click();
  await expect(notice).toBeHidden();
  const panel = page.getByRole('region', { name: 'Incidents' });
  await expect(panel).toBeVisible();
  const incident = panel.getByRole('article').first();
  await expect(incident.getByRole('heading')).toHaveText(new RegExp(`^Open · inc-1: judgement at Authorisation queue, ${name} \\(payments analyst\\)`));
  await expect(incident.getByText(new RegExp(`^Decided by ${name} \\(payments analyst\\) at Day \\d+ · \\d\\d:\\d\\d under the fallback: “For any payment no rule matches, use your judgement\\.”$`))).toBeVisible();
  // The first costly mistake is a wrong call: a fraud approved (the guarantee's, charged back) or a genuine payment declined (one that came by itself).
  await expect(incident.getByText(/^Judgement: left to their judgement by the fallback: .*, they (approved|declined) it, a wrong call/)).toBeVisible();
  const chargedBack = incident.getByText(/^pay-\d+ at .+ was charged back \(cb-\d+\): £[\d,]+\.\d\d, the amount and the chargeback fee, left your cash on Day \d+ · 09:00\./);
  const declined = incident.getByText(/^pay-\d+ at .+ was genuine: declining it forwent £[\d,]+\.\d\d of margin, and the merchant lost \d+ satisfaction points\. No money moved\.$/);
  await expect(chargedBack.or(declined).first()).toBeVisible();
  if ((await chargedBack.count()) > 0) await expect(incident.getByText(/^Posting p\d+, Day \d+ · 09:00: Chargeback cb-\d+ on pay-\d+ .*Your cash: −£[\d,]+\.\d\d credit\.$/).first()).toBeVisible();

  // Coaching is offered, unless the hire is already at the top skill level.
  const coach = incident.getByRole('button', { name: new RegExp(`^Coach ${name} \\(£300\\.00, skill \\+1 in 2 business days\\)$`) });
  await expectTouchSized(coach);
  // Taking the queue back closes it, once however often it is pressed, and the analyst stops working.
  const takeBack = incident.getByRole('button', { name: `Take Authorisation queue back from ${name}` });
  await expectTouchSized(takeBack);
  await takeBack.dblclick();
  await expect(panel.getByRole('article').first().getByRole('heading')).toHaveText(/^Closed · inc-1/);
  await expect(panel.getByText(/^Closed on Day \d+ · \d\d:\d\d\. You took their queue back\.$/)).toBeVisible();
  await expect(panel.getByText(`You took back Authorisation queue from ${name}.`)).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Give it back' })).toBeVisible();
  await expect(panel.getByText('No open incidents.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Close Incidents' }).click();

  // The feed has the staff mistake, naming who made it.
  await openFromList(page, 'Event feed');
  const feed = page.getByRole('region', { name: 'Event feed' });
  await expect(feed.getByRole('article', { name: `Staff mistake (judgement): ${name}, inc-1` })).toBeVisible();
  await expect(feed.getByRole('article', { name: new RegExp(`^Approved by ${name}: \\d+ payments?, £`) }).first()).toBeVisible();
  expect(errors).toEqual([]);
});
