// The glossary in the game itself (R60), on desktop, Pixel 7 and the iPhone profile: in the
// authorisation queue a payments term offers its one-line definition on hover (with a mouse) or tap,
// beside the term and over the panel, which stays open; the clock runs on while it shows, nothing
// pauses and no menu opens; and no definition shows that the player did not ask for, however many
// payments arrive. Driven through roles and names, with no test hooks (R78).
import { expect, test } from '@playwright/test';
import { GLOSSARY } from '../../src/params/glossary.ts';
import { expandStatus, hudValue, statusToggle } from '../app/hud-locator.ts';
import { openFromList } from '../app/stations.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

test('a term in a panel shows its definition on hover or tap without leaving the panel or stopping play (R60)', async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const how = isMobile ? ('tap' as const) : ('click' as const);
  await page.goto('/off/play/');
  const start = page.getByRole('button', { name: 'Start' });
  if (isMobile) await start.tap();
  else await start.click();
  await skipTutorial(page, how);
  await openFromList(page, 'Authorisation queue', how);
  const panel = page.getByRole('region', { name: 'Authorisation queue' });
  await expect(panel.getByRole('article').first()).toBeVisible({ timeout: 40_000 });
  const tip = page.getByRole('tooltip');
  // Payments arriving draw the queue again; no definition shows on its own.
  await expect(panel.getByRole('article').nth(1)).toBeVisible({ timeout: 60_000 });
  await expect(tip).toBeHidden();

  // The first card's 3-D Secure label is the marked term (once per panel).
  const term = panel.getByRole('term').filter({ hasText: /^3-D Secure$/ }).first();
  await expect(term).toHaveAttribute('data-term', 'three-d-secure');
  await expect(panel.locator('[data-term="three-d-secure"]')).toHaveCount(1);
  await term.scrollIntoViewIfNeeded();
  const entry = GLOSSARY.find((e) => e.id === 'three-d-secure')!;
  if (isMobile) await term.tap();
  else await term.hover();
  await expect(tip).toHaveText(`${entry.term}: ${entry.definition}`);
  // In the viewport, readable, and over the open panel: the player has not left it.
  const box = (await tip.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(vp.width + 0.5);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(vp.height + 0.5);
  expect(await tip.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  await expect(panel).toBeVisible();
  // Play goes on: the clock moves while the definition shows, and no menu or pause opens.
  const time = hudValue(page, 'Time');
  const before = await time.textContent();
  await expect(time).not.toHaveText(before ?? '', { timeout: 5000 });
  await expect(tip).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(panel.getByRole('button', { name: 'Approve' }).first()).toBeVisible();

  // A tap or click on a control acts as before and puts the definition away.
  const label = (await panel.getByRole('article').first().getAttribute('aria-label')) as string;
  const approve = panel.getByRole('article', { name: label, exact: true }).getByRole('button', { name: 'Approve' });
  if (isMobile) await approve.tap();
  else await approve.click();
  await expect(tip).toBeHidden();
  await expect(panel.getByRole('article', { name: label, exact: true })).toHaveCount(0);
  await expect(panel).toBeVisible();
  expect(errors).toEqual([]);
});

test('the full status offers the same definitions, and the slim bar stays one control (R60, R17, R84)', async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const how = isMobile ? ('tap' as const) : ('click' as const);
  await page.goto('/off/play/');
  const start = page.getByRole('button', { name: 'Start' });
  if (isMobile) await start.tap();
  else await start.click();
  await skipTutorial(page, how);
  const status = page.getByRole('region', { name: 'Status' });
  const tip = page.getByRole('tooltip');
  // The slim bar is the one control that expands the status (R84): nothing on it is a term.
  await expect(status.locator('.slim-bar .term')).toHaveCount(0);
  await expandStatus(page);
  // The labels of the hidden figures are marked, each once, with the value still following its term.
  const label = (name: string) => status.getByRole('term').filter({ hasText: new RegExp(`^${name}$`) });
  await expect(label('Chargeback ratio')).toHaveAttribute('data-term', 'chargeback-ratio');
  await expect(label('Collateral')).toHaveAttribute('data-term', 'collateral');
  await expect(status.locator('[data-term="chargeback-ratio"]')).toHaveCount(1);
  await expect(status.locator('[data-term="collateral"]')).toHaveCount(1);
  await expect(hudValue(page, 'Collateral')).toContainText('required');
  await expect(tip).toBeHidden();

  const ratio = label('Chargeback ratio');
  const entry = GLOSSARY.find((e) => e.id === 'chargeback-ratio')!;
  if (isMobile) await ratio.tap();
  else await ratio.hover();
  await expect(tip).toHaveText(`${entry.term}: ${entry.definition}`);
  // The full status stays as it was, and play goes on.
  const toggle = statusToggle(page);
  if (await toggle.isVisible()) await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(hudValue(page, 'Chargeback ratio')).toBeVisible();
  const time = hudValue(page, 'Time');
  const before = await time.textContent();
  await expect(time).not.toHaveText(before ?? '', { timeout: 5000 });
  await expect(tip).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // Folding the status away puts the definition away with it.
  if (await toggle.isVisible()) {
    await toggle.tap();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(tip).toBeHidden();
  }
  expect(errors).toEqual([]);
});
