// A build with onboarding switched off (R81: FLOAT_FLAG_ONBOARDING=off), played in a real browser.
// The station list says the applications station is off and offers no Open button; the hiring screen
// offers no underwriter; the first application arrives pre-approved at day 2's open, so a third
// merchant is on the books with its type's starting reserve; on desktop, key 4 walks to the
// applications desk and opens nothing. The build goes to its own folder under .e2e-site per project,
// so parallel projects never share one build.
import { cpSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { buildSite } from '../../scripts/build.ts';
import { DEFAULT_FLAGS } from '../../src/params/flags.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';
import { openFromList, withStationList } from '../app/stations.ts';

const SITE = resolve(import.meta.dirname, '../../.e2e-site');

// eslint-disable-next-line no-empty-pattern -- Playwright reads the fixtures a hook asks for from its first argument.
test.beforeAll(async ({}, info) => {
  test.setTimeout(180_000);
  const docs = join(SITE, `onboarding-off-${info.project.name}`);
  rmSync(docs, { recursive: true, force: true });
  cpSync(resolve(import.meta.dirname, '../../docs'), docs, { recursive: true, filter: (src) => !/[\\/]docs[\\/](play|holding|assets)([\\/]|$)/.test(src) });
  await buildSite({ docsDir: docs, flags: { ...DEFAULT_FLAGS, launch: false, onboarding: false }, logLevel: 'silent' });
});

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

async function playFor(page: Page, ms: number): Promise<void> {
  for (let left = ms; left > 0; left -= 5_000) await page.clock.runFor(Math.min(left, 5_000));
}

const applicationsItem = (page: Page) => page.locator('#station-list ul.stations').getByRole('listitem').filter({ hasText: 'Merchant applications' });

test('with onboarding switched off, applications have no station to open and merchants arrive pre-approved (R81)', async ({ page }, info) => {
  test.setTimeout(240_000);
  const errors = watchErrors(page);
  await page.clock.install();
  await page.goto(`/onboarding-off-${info.project.name}/play/`);
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await withStationList(page, async () => {
    await expect(applicationsItem(page).getByText('Off in this build: merchants arrive pre-approved.')).toBeVisible();
    await expect(applicationsItem(page).getByRole('button', { name: 'Open Merchant applications' })).toBeHidden();
  });
  if (info.project.name === 'desktop') {
    // Key 4 walks to the applications desk; there is nothing to open there.
    await page.keyboard.press('4');
    await expect(page.getByRole('status', { name: 'Garage' })).toHaveText('Merchant applications: no work here yet.');
    await expect(page.getByRole('region', { name: 'Merchant applications' })).toBeHidden();
  }
  // Day 2 opens with the first application, approved as it arrives.
  await playFor(page, 125_000);
  await openFromList(page, 'Merchants');
  const merchants = page.getByRole('region', { name: 'Merchants' });
  await expect(merchants.getByRole('article')).toHaveCount(3);
  await expect(merchants.getByText(/^A day’s work: about \d+ items from 3 merchants; one person clears about 30\.$/)).toBeVisible();
  await page.getByRole('button', { name: 'Close Merchants' }).first().click();
  await withStationList(page, async () => {
    await expect(applicationsItem(page).getByText('Off in this build: merchants arrive pre-approved.')).toBeVisible();
  });
  expect(errors).toEqual([]);
});
