// A new game opens on the tutorial's welcome, which stops the clock (R16, R61). Tests of other
// systems skip the tutorial straight after Start, by its button, as a player would. In the compact
// 3D layout the welcome waits in the notice slot (R86), so the player first taps the slot to open it
// in full.
import { expect, type Page } from '@playwright/test';
import { openNotice } from './stations.ts';

export async function skipTutorial(page: Page, how: 'click' | 'tap' | 'keyboard' = 'click'): Promise<void> {
  const skip = page.getByRole('button', { name: 'Skip tutorial' });
  // The welcome is on screen, either in full or in the notice slot.
  await expect(skip.or(page.getByRole('button', { name: /^Open notice: / })).first()).toBeVisible();
  if (!(await skip.isVisible())) await openNotice(page, how === 'tap' ? 'tap' : 'click');
  if (how === 'tap') await skip.tap();
  else if (how === 'keyboard') {
    await skip.focus();
    await page.keyboard.press('Enter');
  } else await skip.click();
  await expect(skip).toBeHidden();
}
