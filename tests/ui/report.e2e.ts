// The first-review report in a real browser (R59, R62), on desktop and both phone profiles. The
// page's clock is Playwright's, so the business days to the first review pass in moments. The
// player does each core job once when prompted and hires a payments analyst, as a cold player does;
// the hire's first costly mistake comes within 2 business days and the next sponsor bank review
// raises the report. It covers each figure under its term, stops game time while it shows, links to
// the model notes in a new tab so progress is kept, and Keep playing returns to the same run. The
// figures themselves are checked exactly in report.test.ts and tests/sim/first-review.test.ts.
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

const tutorialCard = (page: Page) => page.getByRole('complementary', { name: /^(Your first day|Review a payment|Respond to a chargeback|Run settlement)$/ });

/** Plays game time on the page's clock, a slice at a time so each frame is drawn. */
async function playFor(page: Page, ms: number): Promise<void> {
  for (let left = ms; left > 0; left -= 5_000) await page.clock.runFor(Math.min(left, 5_000));
}

/** Plays time until the tutorial prompt `name` shows, at most two business days. */
async function waitForPrompt(page: Page, name: string): Promise<void> {
  const card = page.getByRole('complementary', { name });
  // Or, in the compact 3D layout of a phone, offered in the notice slot (R86), where a tap opens it.
  const offered = page.getByRole('button', { name: `Open notice: ${name}`, exact: true });
  // A station's sheet covers the slot; the player closes it to see what waits there.
  const sheetClose = page.locator('.panel > .sheet-close:visible');
  if ((await sheetClose.count()) > 0) await sheetClose.first().click();
  for (let i = 0; i < 50 && !(await card.isVisible()) && !(await offered.isVisible()); i++) await playFor(page, 5_000);
  if (await offered.isVisible()) await offered.click();
}

async function hireAPaymentsAnalyst(page: Page): Promise<void> {
  await showNotice(page, 'Your first day');
  await page.getByRole('button', { name: 'Start the tutorial' }).click();
  await waitForPrompt(page, 'Review a payment');
  await expect(tutorialCard(page)).toHaveAccessibleName('Review a payment');
  await page.getByRole('button', { name: 'Show me' }).click();
  await page.getByRole('region', { name: 'Authorisation queue' }).getByRole('article').first().getByRole('button', { name: 'Approve' }).click();
  await openFromList(page, 'Settlement');
  await page.getByRole('region', { name: 'Settlement' }).getByRole('button', { name: 'Run settlement' }).click();
  // The tutorial's chargeback arrives at the next business day's open.
  await waitForPrompt(page, 'Respond to a chargeback');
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
}

test('after the first review that follows the first staff mistake, the report shows, stops time, links the notes, the record and LinkedIn, shares the result and lets the player keep playing (R59, R62, R63)', async ({ page }) => {
  test.setTimeout(600_000);
  const errors = watchErrors(page);
  // A stand-in clipboard and no share sheet, so the text shared is read back exactly on every engine.
  await page.addInitScript(() => {
    const w = window as unknown as { __copied: string[] };
    w.__copied = [];
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t: string) => (w.__copied.push(t), Promise.resolve()) } });
  });
  await page.clock.install();
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
  await hireAPaymentsAnalyst(page);

  // At most two monitoring periods of 3 business days pass before the report.
  const report = page.getByRole('dialog', { name: /^Your first review: period \d+, days \d+–\d+$/ });
  for (let i = 0; i < 160 && !(await report.isVisible()); i++) await playFor(page, 5_000);
  await expect(report).toBeVisible();
  await expect(report.getByText(/^The sponsor bank has reviewed its first period since a staff mistake cost money\. This is your run at Day \d+ · 17:00\./)).toBeVisible();
  for (const term of ['Volume', 'Margin', 'Losses by cause', 'Chargeback ratio', 'Reserves held', 'Collateral held', 'Costliest staff mistake']) {
    await expect(report.getByRole('term').filter({ hasText: new RegExp(`^${term}$`) })).toBeVisible();
  }
  await expect(report.getByRole('definition').filter({ hasText: /^\d[\d,]* payments? settled, worth £[\d,]+\.\d\d$/ })).toBeVisible();
  await expect(report.getByRole('definition').filter({ hasText: /^Sponsor bank review of period \d+/ })).toBeVisible();
  await expect(report.getByRole('definition').filter({ hasText: /payments analyst\), inc-\d+, a “(your rule|slip|judgement)” mistake: / })).toBeVisible();

  // No game time passes while it shows (R16).
  const time = await hudValue(page, 'Time').textContent();
  await playFor(page, 10_000);
  await expect(hudValue(page, 'Time')).toHaveText(time ?? '');

  // The model notes open beside the game, so the run is kept (R59).
  const notes = report.getByRole('link', { name: /model notes/i });
  await expect(notes).toHaveAttribute('target', '_blank');
  await expect(notes).toHaveAttribute('href', '../notes/');
  const [tab] = await Promise.all([page.context().waitForEvent('page'), notes.click()]);
  await tab.waitForLoadState();
  expect(new URL(tab.url()).pathname).toBe('/off/notes/');
  await tab.close();
  await expect(report).toBeVisible();

  // The record and the maker's LinkedIn profile open beside the game too (R63).
  const record = report.getByRole('link', { name: 'Build record: every decision and test behind the game' });
  await expect(record).toHaveAttribute('href', '../record/');
  await expect(record).toHaveAttribute('target', '_blank');
  const linkedIn = report.getByRole('link', { name: 'The maker on LinkedIn' });
  await expect(linkedIn).toHaveAttribute('href', 'https://www.linkedin.com/in/anoop-vijayan-580362128');
  await expect(linkedIn).toHaveAttribute('target', '_blank');

  // Share my result copies the run with the first review, and nothing personal (R63).
  await report.getByRole('button', { name: 'Share my result' }).click();
  await expect(report.getByRole('status')).toHaveText('Copied your result. Paste it anywhere.');
  const copied = await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied);
  expect(copied).toHaveLength(1);
  expect(copied[0]).toMatch(
    /^My payments company reached day \d+ in Fintech founder with −?£[\d,]+\.\d\d in cash and 1 staff\. First sponsor bank review: (passed|a warning|a fine|terminated|termination deferred), (chargeback ratio \d+\.\d\d%|no payments settled)\. Run your own: https:\/\/anoopvijayan-dev\.github\.io\/float\/$/,
  );

  // Keep playing: the same run goes on, and time runs again.
  const keep = report.getByRole('button', { name: 'Keep playing' });
  const box = await keep.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await keep.click();
  await expect(report).toBeHidden();
  await playFor(page, 10_000);
  await expect(hudValue(page, 'Time')).not.toHaveText(time ?? '');
  expect(errors).toEqual([]);
});
