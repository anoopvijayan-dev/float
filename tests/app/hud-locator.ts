// Finds a HUD value by the term it follows in the Status list (<dt> then <dd>), so the tests read
// the HUD the way a screen reader does and production needs no test-only attributes (R78).
import type { Locator, Page } from '@playwright/test';

export function hudValue(page: Page, term: string): Locator {
  return page
    .getByRole('region', { name: 'Status' })
    .getByRole('term')
    .filter({ hasText: new RegExp(`^${term}$`) })
    .locator('xpath=following-sibling::dd[1]');
}
