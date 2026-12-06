// Finds a HUD value by the term it follows in the Status list (<dt> then <dd>), so the tests read
// the HUD the way a screen reader does and production needs no test-only attributes (R78).
// In the compact layout (R84) only Time, Cash and Settlement cutoff are on the slim bar; a test
// expands the status with expandStatus before it reads any other figure, and folds it away with
// collapseStatus before it taps anything else, because a tap outside the expanded status only
// folds it.
import { expect, type Locator, type Page } from '@playwright/test';

export function hudValue(page: Page, term: string): Locator {
  return page
    .getByRole('region', { name: 'Status' })
    .getByRole('term')
    .filter({ hasText: new RegExp(`^${term}$`) })
    .locator('xpath=following-sibling::dd[1]');
}

/** The control that expands and folds the full status; drawn only in the compact layout. */
export function statusToggle(page: Page): Locator {
  return page.getByRole('region', { name: 'Status' }).getByRole('button', { name: 'Full status', exact: true });
}

/** Expands the full status in the compact layout; in the full layout every figure already shows. */
export async function expandStatus(page: Page): Promise<void> {
  const toggle = statusToggle(page);
  if (!(await toggle.isVisible())) return;
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
}

/** Folds the full status away again, if it is expanded. */
export async function collapseStatus(page: Page): Promise<void> {
  const toggle = statusToggle(page);
  if (!(await toggle.isVisible())) return;
  if ((await toggle.getAttribute('aria-expanded')) === 'true') await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
}

/**
 * Checks the company name the player typed, which the pause menu shows as text (R84 moved it off
 * the status bar): opens the menu if it is not open, reads the name, and resumes play.
 */
export async function expectCompanyName(page: Page, name: string): Promise<void> {
  const menu = page.getByRole('dialog', { name: 'Paused' });
  if (!(await menu.isVisible())) await page.getByRole('region', { name: 'Status' }).getByRole('button', { name: 'Pause' }).click();
  await expect(menu.locator('.company')).toHaveText(name);
  await expect(menu.locator('.company *')).toHaveCount(0);
  await menu.getByRole('button', { name: 'Resume' }).click();
  await expect(menu).toHaveCount(0);
}
