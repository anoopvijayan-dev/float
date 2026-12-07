// The rules builder and escalations in a real browser (R48, R54, R16), on desktop and both phone
// profiles. The test unlocks hiring by doing each core job once (as hiring.e2e.ts does: about 2
// real minutes for the tutorial's chargeback), hires a payments analyst, then builds their rules
// with the pickers: a rule reads as a sentence while it is built, the clock stops while the builder
// is open, a double-pressed Save saves once, and every control is at least 44 px. With an “escalate
// to me” rule in force, the analyst's escalations land in the player's own queue with their deadline.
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

const clock = (page: Page) => hudValue(page, 'Time');
const tutorialCard = (page: Page) => page.getByRole('complementary', { name: /^(Your first day|Review a payment|Respond to a chargeback|Run settlement)$/ });

async function expectFrozen(page: Page, ms = 1500) {
  const frozen = (await clock(page).textContent()) ?? '';
  await page.waitForTimeout(ms);
  await expect(clock(page)).toHaveText(frozen);
}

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

test('the rules builder builds rules as sentences on any screen, and escalations reach the player’s queue', async ({ page }) => {
  test.setTimeout(300_000);
  const errors = watchErrors(page);
  const name = await hireAPaymentsAnalyst(page);

  await openFromList(page, 'Staff rules');
  const builder = page.getByRole('region', { name: 'Staff rules' });
  await expect(builder).toBeVisible();
  await expect(builder.getByRole('combobox', { name: 'Staff member' })).toHaveValue(/^staff-\d+$/);
  await expect(builder.getByRole('combobox', { name: 'Staff member' }).locator('option:checked')).toHaveText(`${name}, payments analyst at the Authorisation queue`);
  // Until rules are set, the hire uses their judgement on everything.
  await expect(builder.getByRole('list').getByRole('listitem')).toHaveText(['For every payment, use your judgement.']);
  // The clock stops while the builder is open (R16).
  await expectFrozen(page);

  // A rule, built with the pickers: if the amount is at least £0.00, escalate it to me.
  await builder.getByRole('button', { name: 'Add a rule' }).click();
  const rule = builder.getByRole('group', { name: 'Rule 1' });
  const condition = builder.getByRole('group', { name: 'Rule 1, condition 1' });
  await expect(rule.getByText('Rule 1 needs a value for the amount.')).toBeVisible();
  await condition.getByRole('textbox', { name: 'Value (£)' }).fill('0');
  await expect(rule.getByText('If the amount is at least £0.00, approve it.')).toBeVisible();
  // Typing keeps the field focused.
  await expect(condition.getByRole('textbox', { name: 'Value (£)' })).toBeFocused();
  await rule.getByRole('combobox', { name: 'Then' }).selectOption('escalate');
  await expect(rule.getByText('If the amount is at least £0.00, escalate it to me.')).toBeVisible();
  // A second condition, joined by AND.
  await rule.getByRole('button', { name: 'Add a condition to rule 1' }).click();
  const second = builder.getByRole('group', { name: 'Rule 1, condition 2' });
  await second.getByRole('combobox', { name: 'And' }).selectOption('threeDs');
  await second.getByRole('combobox', { name: 'Comparison' }).selectOption('ne');
  await second.getByRole('combobox', { name: 'Value' }).selectOption('authenticated');
  await expect(rule.getByText('If the amount is at least £0.00 and the 3-D Secure result is not authenticated, escalate it to me.')).toBeVisible();
  // Every control is big enough for a thumb (R6).
  for (const control of [
    builder.getByRole('button', { name: 'Add a rule' }),
    rule.getByRole('button', { name: 'Delete rule 1' }),
    second.getByRole('button', { name: 'Remove condition 2 of rule 1' }),
    second.getByRole('combobox', { name: 'And' }),
    condition.getByRole('textbox', { name: 'Value (£)' }),
    builder.getByRole('button', { name: 'Save rules' }),
  ])
    await expectTouchSized(control);
  // The page does not scroll sideways on a phone.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await second.getByRole('button', { name: 'Remove condition 2 of rule 1' }).click();
  await builder.getByRole('combobox', { name: 'Anything no rule matches' }).selectOption('escalate');
  await expect(builder.getByText('For any payment no rule matches, escalate it to me.')).toBeVisible();

  // A double-pressed Save saves once (R21), and the rules in force read as sentences.
  await builder.getByRole('button', { name: 'Save rules' }).dblclick();
  await expect(builder.getByRole('list').getByRole('listitem')).toHaveText(['1. If the amount is at least £0.00, escalate it to me.', 'For any payment no rule matches, escalate it to me.']);
  await expect(builder.getByText('Saved. These rules apply from the next item.')).toBeVisible();
  await page.getByRole('button', { name: 'Close Staff rules' }).click();

  // The analyst hands every payment back: it waits in the player's own queue with its deadline (R54).
  await openFromList(page, 'Escalated to you');
  const queue = page.getByRole('region', { name: 'Escalated to you' });
  const item = queue.getByRole('article').first();
  await expect(item).toBeVisible({ timeout: 60_000 });
  await expect(item.getByText(new RegExp(`^Escalated to you by ${name} \\(payments analyst\\) at Day \\d+ · \\d\\d:\\d\\d by rule 1: “If the amount is at least £0\\.00, escalate it to me\\.”$`))).toBeVisible();
  await expect(item.getByText(/^Deadline: Day \d+ · 17:00; left, it is declined as abandoned\.$/)).toBeVisible();
  await expect(page.getByRole('listitem', { includeHidden: true }).filter({ hasText: 'What your staff handed back' })).toContainText(/\d+ waiting; first deadline Day \d+ · 17:00\./);
  // Its button opens the station where it is decided.
  await item.getByRole('button', { name: /^Open Authorisation queue for pay-\d+$/ }).click();
  await expect(page.getByRole('region', { name: 'Authorisation queue' })).toBeVisible();
  expect(errors).toEqual([]);
});
