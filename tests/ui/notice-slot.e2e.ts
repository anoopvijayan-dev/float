// The notice slot in the compact 3D layout (R86), on desktop (a narrow window), Pixel 7 and the iPhone
// profile. Content the game raises itself waits in the slot, outside the clear area and off the
// stick, one item at a time with a count of the others, in kind-then-newest order (prompts, incidents,
// the sponsor bank, everything else), as a live status region; a tap opens the item in full, where its
// own buttons act on it and Close folds it back. Nothing the game raises opens itself over the view.
// When nothing waits the slot shows the walking prompt. In the full layout the same items show in
// full, as they always have. Driven through roles and names, with no test hooks (R78).
import { expect, test, type Page } from '@playwright/test';
import { FEED_NOTICE_OPEN, NOTICE_HEADING } from '../../src/ui/notice.ts';
import { BANK_NOTICE_HEADINGS } from '../../src/ui/hud.ts';
import { PROMPTS } from '../../src/sim/tutorial.ts';
import { noticeSlot, openNotice, openStationList } from '../app/stations.ts';
import { CHROMIUM_3D_LAUNCH, overViewProblems } from './sheets-check.ts';

test.use({
  launchOptions: [async ({ browserName }: { browserName: string }, use: (v: object) => Promise<void>) => use(browserName === 'chromium' ? CHROMIUM_3D_LAUNCH : {}), { scope: 'worker' }] as never,
});

const PREVIEW = '/off/play/';
const WELCOME = PROMPTS.welcome.heading;

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

async function start(page: Page, isMobile: boolean, size = { width: 700, height: 820 }) {
  if (!isMobile) await page.setViewportSize(size);
  await page.goto(PREVIEW);
  const startButton = page.getByRole('button', { name: 'Start' });
  if (isMobile) await startButton.tap();
  else await startButton.click();
  await expect(page.locator('html')).toHaveAttribute('data-scene', '3d');
}

const openButton = (page: Page) => page.getByRole('button', { name: /^Open notice: / });
const more = (page: Page) => noticeSlot(page).locator('.notice-more');

test('game-raised items wait in the slot one at a time, kind first and then newest, with a count, and open in full on tap (R86)', async ({ page, isMobile, hasTouch }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  await start(page, isMobile);
  const press = async (name: string) => {
    const b = page.getByRole('button', { name, exact: true });
    if (isMobile) await b.tap();
    else await b.click();
  };
  const how = isMobile ? ('tap' as const) : ('click' as const);
  // The welcome (a prompt) and the time notice (other) both wait; the prompt shows, with a count.
  const slot = noticeSlot(page);
  await expect(slot).toBeVisible();
  await expect(openButton(page)).toHaveAccessibleName(`Open notice: ${WELCOME}`);
  await expect(more(page)).toHaveText('1 more waiting');
  // Nothing raised opens itself: the welcome's buttons are not drawn until the player opens it.
  await expect(page.getByRole('button', { name: 'Skip tutorial' })).toBeHidden();
  await expect(page.getByRole('heading', { name: NOTICE_HEADING })).toBeHidden();
  // The welcome holds game time (R16), but not the view: the stick is drawn from the view's first
  // frames and stays uncovered while it waits (R85).
  if (hasTouch) await expect(page.locator('.stick')).toBeVisible();
  expect(await overViewProblems(page, hasTouch)).toEqual([]);

  // A collateral top-up from the bank arrives after both, with the first settlement.
  await openStationList(page, how);
  await press('Open Settlement');
  await page.getByRole('region', { name: 'Settlement' }).getByRole('button', { name: 'Run settlement' }).click();
  await press('Close Settlement');
  // The prompt still comes first, though the bank's word and the feed's new entry are newer: kind
  // before age.
  await expect(openButton(page)).toHaveAccessibleName(`Open notice: ${WELCOME}`);
  await expect(more(page)).toHaveText('3 more waiting');
  // The stick comes back on the view's next frame after the sheet closes.
  if (hasTouch) await expect(page.locator('.stick')).toBeVisible();
  expect(await overViewProblems(page, hasTouch)).toEqual([]);

  // A tap opens it in full, as a sheet below the bar; Close folds it back, still waiting.
  await openNotice(page, how);
  const welcome = page.getByRole('heading', { name: WELCOME });
  await expect(welcome).toBeVisible();
  await expect(page.getByRole('button', { name: 'Skip tutorial' })).toBeVisible();
  const bar = await page.locator('.slim-bar').boundingBox();
  const sheet = await page.locator('.tutorial').boundingBox();
  expect(sheet!.y).toBeGreaterThanOrEqual(bar!.y + bar!.height - 0.5);
  await press('Close notice');
  await expect(welcome).toBeHidden();
  await expect(more(page)).toHaveText('3 more waiting');

  // Skipped, it leaves; the bank's top-up is next, before the older time notice.
  await openNotice(page, how);
  await press('Skip tutorial');
  await expect(openButton(page)).toHaveAccessibleName(`Open notice: ${BANK_NOTICE_HEADINGS.topUp}`);
  await expect(more(page)).toHaveText('2 more waiting');
  await openNotice(page, how);
  await expect(page.getByRole('heading', { name: BANK_NOTICE_HEADINGS.topUp })).toBeVisible();
  await expect(page.locator('.bank-notice:not([hidden]) p')).toHaveText(/^Collateral required rose to £500\.00 .*so £500\.00 was taken from cash\./);
  await press('Got it');

  // Then the event feed's new entry (R57): the newer of the two left in 'everything else'.
  const topUpEntry = 'Collateral top-up: £500.00 from your cash';
  await expect(openButton(page)).toHaveAccessibleName(`Open notice: ${topUpEntry}`);
  await expect(more(page)).toHaveText('1 more waiting');
  await openNotice(page, how);
  await expect(page.getByRole('heading', { name: topUpEntry })).toBeVisible();
  // It opens the feed itself, as a sheet, and leaves the slot.
  await press(FEED_NOTICE_OPEN);
  const feed = page.getByRole('region', { name: 'Event feed' });
  await expect(feed).toBeVisible();
  await expect(feed.getByRole('article', { name: topUpEntry })).toBeVisible();
  await press('Close Event feed');
  await expect(feed).toBeHidden();

  // Last, the time notice, with nothing behind it.
  await expect(openButton(page)).toHaveAccessibleName(`Open notice: ${NOTICE_HEADING}`);
  await expect(more(page)).toHaveText('');
  await openNotice(page, how);
  await expect(page.getByRole('heading', { name: NOTICE_HEADING })).toBeVisible();
  // Opened in full it is a sheet over everything below the bar, the stick included.
  const covered = await page.evaluate(() => {
    const sheet = document.querySelector('.notice[data-open]');
    const out: string[] = [];
    for (const el of [document.querySelector('.stick'), document.querySelector('.stations-control')]) {
      if (el === null || el.getClientRects().length === 0) continue;
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (top === null || sheet === null || !sheet.contains(top)) out.push(`${el.className} over the open notice`);
    }
    return out;
  });
  expect(covered).toEqual([]);
  await press('Got it');

  // Nothing waits: the slot shows the walking prompt, in the strip, outside the clear area.
  await expect(slot).toBeHidden();
  const walk = page.getByRole('status', { name: 'Garage' });
  await expect(walk).toBeVisible();
  const box = await walk.boundingBox();
  const vp = page.viewportSize()!;
  expect(box!.y).toBeGreaterThanOrEqual((3 * vp.height) / 4);
  expect(await overViewProblems(page, hasTouch)).toEqual([]);
  expect(errors).toEqual([]);
});

test('the slot is a live status region that says how many more wait (R86)', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await start(page, isMobile);
  const slot = noticeSlot(page);
  await expect(slot).toHaveAttribute('role', 'status');
  await expect(slot).toContainText(WELCOME);
  await expect(slot).toContainText('1 more waiting');
  expect(errors).toEqual([]);
});

test('in the full layout the same items show in full, where they always have, and the slot draws nothing of its own', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a full-layout window is the desktop profile’s');
  const errors = watchErrors(page);
  await start(page, false, { width: 1280, height: 720 });
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'full');
  await expect(page.getByRole('button', { name: 'Skip tutorial' })).toBeVisible();
  await expect(page.getByRole('heading', { name: NOTICE_HEADING })).toBeVisible();
  await expect(openButton(page)).toBeHidden();
  await expect(page.getByRole('button', { name: /^Stations \d/ })).toBeHidden();
  // The list is in the page, as before.
  await expect(page.getByRole('button', { name: 'Open Disputes' })).toBeVisible();
  // Narrowed to the compact layout, the same items wait in the slot instead.
  await page.setViewportSize({ width: 700, height: 720 });
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'compact');
  await expect(page.getByRole('button', { name: 'Skip tutorial' })).toBeHidden();
  await expect(openButton(page)).toHaveAccessibleName(`Open notice: ${WELCOME}`);
  expect(errors).toEqual([]);
});
