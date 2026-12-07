// A new game opens on the tutorial's welcome, which stops the clock (R16, R61). Tests of other
// systems skip the tutorial straight after Start, by its button, as a player would.
import { expect, type Page } from '@playwright/test';

export async function skipTutorial(page: Page, how: 'click' | 'tap' | 'keyboard' = 'click'): Promise<void> {
  const skip = page.getByRole('button', { name: 'Skip tutorial' });
  if (how === 'tap') await skip.tap();
  else if (how === 'keyboard') {
    await skip.focus();
    await page.keyboard.press('Enter');
  } else await skip.click();
  await expect(skip).toBeHidden();
}
