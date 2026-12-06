// The build record page and the pause menu's next step in a real browser (R63, R64): /record/ loads
// cleanly under the CSP with each published file and nothing left out; the pause menu links the
// notes, the record and the maker's LinkedIn profile in new tabs so the run is kept; and Share my
// result opens the share sheet where there is one, copies the text otherwise, and offers a box to
// copy from when neither works. The share sheet and clipboard are stand-ins installed in the page,
// so the text shared is read back exactly on every engine.
import { expect, test, type Page } from '@playwright/test';
import { skipTutorial } from '../app/tutorial-skip.ts';

function watch(page: Page): string[] {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('console', (m) => {
    // Software GL in the test container reports driver performance notes as warnings; they are not the game's.
    if (m.type() === 'warning' && m.text().includes('GL Driver Message')) return;
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`console ${m.type()}: ${m.text()}`);
  });
  page.on('request', (r) => {
    if (new URL(r.url()).origin !== 'http://127.0.0.1:4173') problems.push(`other origin: ${r.url()}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  return problems;
}

/** Replaces the share sheet and clipboard with stand-ins that record what they were given. */
async function standIns(page: Page, has: { share: boolean; clipboard: boolean }): Promise<void> {
  await page.addInitScript((h) => {
    const w = window as unknown as { __shared: unknown[]; __copied: string[] };
    w.__shared = [];
    w.__copied = [];
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: h.share ? (data: unknown) => (w.__shared.push(data), Promise.resolve()) : undefined,
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: h.clipboard ? { writeText: (t: string) => (w.__copied.push(t), Promise.resolve()) } : undefined,
    });
  }, has);
}

const RESULT = /^Kept Ltd reached day 1 in Fintech founder with £[\d,]+\.\d\d in cash and 0 staff\. Run your own: https:\/\/anoopvijayan-dev\.github\.io\/float\/$/;

async function pauseKeptLtd(page: Page) {
  await page.goto('/off/play/');
  await page.getByLabel('Company name (optional)').fill('Kept Ltd');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await page.getByRole('button', { name: 'Pause' }).click();
  return page.getByRole('dialog', { name: 'Paused' });
}

for (const [site, game, robots] of [
  ['/off/', '/off/play/', 'noindex, nofollow'],
  ['/on/', '/on/', null],
] as const) {
  test(`launch ${site === '/off/' ? 'off' : 'on'}: the record loads cleanly under the CSP with each published file, and links back to the game (R64)`, async ({ page }) => {
    const problems = watch(page);
    await page.goto(`${site}record/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Build record');
    const contents = page.getByRole('navigation', { name: 'Contents' });
    for (const title of ['The bet', 'Decision log', 'Requirements', 'Design', 'Test results', 'Acceptance']) {
      await expect(page.getByRole('heading', { level: 2, name: title, exact: true })).toBeVisible();
      await expect(contents.getByRole('link', { name: title, exact: true })).toHaveAttribute('href', `#${title.toLowerCase().replace(/ /g, '-')}`);
    }
    await expect(page.getByText('Left out: decisions D14 and D21, and any section marked LinkedIn analytics.')).toBeVisible();
    await expect(page.getByText(/employer OK with this/)).toHaveCount(0);
    await expect(page.getByText(/I have read the text/)).toHaveCount(0);
    const meta = page.locator('meta[name="robots"]');
    if (robots === null) await expect(meta).toHaveCount(0);
    else await expect(meta).toHaveAttribute('content', robots);
    const back = page.getByRole('link', { name: 'Back to the game' });
    expect((await back.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await back.click();
    await expect(page).toHaveURL(new RegExp(`${game.replace(/\//g, '\\/')}$`));
    expect(problems).toEqual([]);
  });
}

test('the pause menu links the notes, the record and the maker’s LinkedIn profile in new tabs, and the run is kept (R63)', async ({ page, context }) => {
  const problems = watch(page);
  const menu = await pauseKeptLtd(page);
  const notes = menu.getByRole('link', { name: 'Model notes: what the game simplifies' });
  const record = menu.getByRole('link', { name: 'Build record: every decision and test behind the game' });
  const linkedIn = menu.getByRole('link', { name: 'The maker on LinkedIn' });
  await expect(notes).toHaveAttribute('href', '../notes/');
  await expect(record).toHaveAttribute('href', '../record/');
  await expect(linkedIn).toHaveAttribute('href', 'https://www.linkedin.com/in/anoop-vijayan-580362128');
  await expect(linkedIn).toHaveAttribute('rel', 'noopener noreferrer');
  for (const link of [notes, record, linkedIn]) {
    await expect(link).toHaveAttribute('target', '_blank');
    expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
  // Following the record opens it beside the game; the paused run is still there.
  const [tab] = await Promise.all([context.waitForEvent('page'), record.click()]);
  await tab.waitForLoadState();
  expect(new URL(tab.url()).pathname).toBe('/off/record/');
  await expect(tab.getByRole('heading', { level: 1 })).toHaveText('Build record');
  await tab.close();
  await expect(menu).toBeVisible();
  await expect(page.locator('.company')).toHaveText('Kept Ltd');
  expect(problems).toEqual([]);
});

test('launch on: the pause menu’s record link is beside the game at the root (R63, R80)', async ({ page }) => {
  await page.goto('/on/');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await page.getByRole('button', { name: 'Pause' }).click();
  const menu = page.getByRole('dialog', { name: 'Paused' });
  await expect(menu.getByRole('link', { name: 'Build record: every decision and test behind the game' })).toHaveAttribute('href', 'record/');
});

test('Share my result copies the short text with the game’s link, holding only the company name typed (R63)', async ({ page }) => {
  await standIns(page, { share: false, clipboard: true });
  const menu = await pauseKeptLtd(page);
  const button = menu.getByRole('button', { name: 'Share my result' });
  expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await button.click();
  await expect(menu.getByRole('status')).toHaveText('Copied your result. Paste it anywhere.');
  const copied = await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied);
  expect(copied).toHaveLength(1);
  expect(copied[0]).toMatch(RESULT);
  await expect(menu.getByLabel('Your result')).toBeHidden();
});

test('Share my result opens the share sheet where the device has one (R63)', async ({ page }) => {
  await standIns(page, { share: true, clipboard: true });
  const menu = await pauseKeptLtd(page);
  await menu.getByRole('button', { name: 'Share my result' }).click();
  await expect(menu.getByRole('status')).toHaveText('Shared.');
  const [shared, copied] = await page.evaluate(() => {
    const w = window as unknown as { __shared: { text: string }[]; __copied: string[] };
    return [w.__shared, w.__copied] as const;
  });
  expect(shared).toHaveLength(1);
  expect(Object.keys(shared[0])).toEqual(['text']);
  expect(shared[0].text).toMatch(RESULT);
  expect(copied).toEqual([]);
});

test('with no share sheet or clipboard, Share my result shows the text to copy by hand (R63)', async ({ page }) => {
  await standIns(page, { share: false, clipboard: false });
  const menu = await pauseKeptLtd(page);
  await menu.getByRole('button', { name: 'Share my result' }).click();
  await expect(menu.getByRole('status')).toHaveText('Copy your result from the box below.');
  const box = menu.getByLabel('Your result');
  await expect(box).toBeVisible();
  await expect(box).toBeFocused();
  expect(await box.inputValue()).toMatch(RESULT);
});
