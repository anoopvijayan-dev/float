// The compact layout over the 3D view (R85, R86), on desktop (a narrow or short window), Pixel 7 and
// the iPhone profile, in 3D: Chromium draws WebGL2 in software, WebKit as it is. With nothing the
// player opened showing, nothing but the crosshair is drawn over the clear area, and only the slim
// bar, the Stations control, the notice slot and, on a touch device, the uncovered stick outside it,
// at each project's viewport in both orientations and at the corners of P16's ranges, with two, one
// or no game-raised items waiting. The station list, a station's panel and the books open only on the
// player's tap or click, as sheets below the slim bar, each with a one-tap Close; picking a station
// in the list travels there and swaps the list for its panel. The Stations control shows the total
// of the backlogs the list shows. Driven through roles and names, with no test hooks (R78).
import { expect, test, type Page } from '@playwright/test';
import { collapseStatus, expandStatus, statusToggle } from '../app/hud-locator.ts';
import { openNotice, openStationList, stationsControl } from '../app/stations.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';
import { CHROMIUM_3D_LAUNCH, compactViewports, frames, overViewProblems } from './sheets-check.ts';

test.use({
  launchOptions: [async ({ browserName }: { browserName: string }, use: (v: object) => Promise<void>) => use(browserName === 'chromium' ? CHROMIUM_3D_LAUNCH : {}), { scope: 'worker' }] as never,
});

const PREVIEW = '/off/play/';
const prompt = (page: Page) => page.getByRole('status', { name: 'Garage' });

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

/** A new game in the 3D view at a compact viewport, with the tutorial's welcome still showing. */
async function start(page: Page, isMobile: boolean) {
  if (!isMobile) await page.setViewportSize({ width: 700, height: 820 });
  await page.goto(PREVIEW);
  const startButton = page.getByRole('button', { name: 'Start' });
  if (isMobile) await startButton.tap();
  else await startButton.click();
  await expect(page.locator('html')).toHaveAttribute('data-scene', '3d');
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'compact');
}

/** The authorisation queue's backlog as the station list shows it: "3 waiting." or "Nothing waiting.". */
async function queueBacklog(page: Page): Promise<number> {
  const text = (await page.locator('.stations li').filter({ hasText: 'Authorisation queue' }).textContent()) ?? '';
  if (text.includes('Nothing waiting.')) return 0;
  const m = /(\d+) waiting\./.exec(text);
  if (m === null) throw new Error(`no backlog in "${text}"`);
  return Number(m[1]);
}

/** Reconciliation breaks open, as the Settlement line shows them: " 2 reconciliation breaks open." (R34). */
async function breaksOpen(page: Page): Promise<number> {
  const text = (await page.locator('.stations li').filter({ hasText: 'Settlement' }).textContent()) ?? '';
  const m = /(\d+) reconciliation breaks? open\./.exec(text);
  return m === null ? 0 : Number(m[1]);
}

const how = (isMobile: boolean) => (isMobile ? ('tap' as const) : ('click' as const));

test('with nothing opened, nothing but the crosshair is drawn over the clear area, at every compact size and with any number of items waiting (R85, R86)', async ({ page, isMobile, hasTouch }) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  // Each project's own compact viewport: the phone's, or a narrow desktop window.
  const home = isMobile ? page.viewportSize()! : { width: 700, height: 820 };
  await start(page, isMobile);
  const sizes = compactViewports(home, hasTouch);
  const sweep = async (state: string) => {
    const failures: string[] = [];
    for (const size of sizes) {
      await page.setViewportSize(size);
      await frames(page);
      const problems = await overViewProblems(page, hasTouch);
      if (problems.length > 0) failures.push(`${size.width}×${size.height}, ${state}: ${problems.join('; ')}`);
    }
    expect(failures).toEqual([]);
  };
  // The tutorial's welcome and the time notice both wait in the slot: one shows, with a count.
  await expect(page.getByRole('status', { name: 'Notices' })).toContainText('1 more waiting');
  // The welcome holds game time (R16), but not the view: the stick stays drawn and uncovered (R85).
  await sweep('two items waiting');
  await page.setViewportSize(home);
  await skipTutorial(page, how(isMobile));
  await expect(page.getByRole('status', { name: 'Notices' })).not.toContainText('more waiting');
  await sweep('one item waiting');
  await page.setViewportSize(home);
  await openNotice(page, how(isMobile));
  await page.getByRole('button', { name: 'Got it' }).click();
  // Nothing waits: the slot shows the walking prompt.
  await expect(page.getByRole('status', { name: 'Notices' })).toBeHidden();
  await expect(prompt(page)).toBeVisible();
  await sweep('nothing waiting');
  expect(errors).toEqual([]);
});

test('the station list opens only from the Stations control, as a sheet below the bar with its own Close, and picking a station travels there and swaps the list for its panel (R7, R86)', async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  await start(page, isMobile);
  await skipTutorial(page, how(isMobile));
  const press = async (name: string | RegExp) => {
    const b = page.getByRole('button', { name, exact: typeof name === 'string' });
    if (isMobile) await b.tap();
    else await b.click();
  };
  // The station list: the list the Stations control controls.
  const list = page.locator(`#${await stationsControl(page).getAttribute('aria-controls')}`).getByRole('list');
  // The list waits behind the control; none of its buttons is reachable.
  await expect(list).toBeHidden();
  await expect(page.getByRole('button', { name: 'Open Disputes' })).toHaveCount(0);
  const control = stationsControl(page);
  await expect(control).toHaveAttribute('aria-expanded', 'false');
  await openStationList(page, how(isMobile));
  await expect(list).toBeVisible();
  const bar = await page.locator('.slim-bar').boundingBox();
  const sheet = await page.locator('#station-list').boundingBox();
  expect(sheet!.y).toBeGreaterThanOrEqual(bar!.y + bar!.height - 0.5);
  // The sheet covers the clear area while it is open, and the bar stays in view above it.
  const vp = page.viewportSize()!;
  expect(sheet!.y).toBeLessThan(vp.height / 4);
  expect(sheet!.y + sheet!.height).toBeGreaterThan((3 * vp.height) / 4);
  await expect(page.getByRole('region', { name: 'Status' }).getByRole('button', { name: 'Pause' })).toBeVisible();
  // One tap on its Close puts it away, and the control is in reach again.
  await press('Close Stations');
  await expect(list).toBeHidden();
  await expect(control).toBeVisible();
  await expect(control).toHaveAttribute('aria-expanded', 'false');
  expect(await overViewProblems(page, isMobile)).toEqual([]);

  // Picking Disputes travels there and swaps the list for its panel, which is a sheet with a Close.
  await openStationList(page, how(isMobile));
  await press('Open Disputes');
  const disputes = page.getByRole('region', { name: 'Disputes', exact: true });
  await expect(disputes).toBeVisible();
  await expect(list).toBeHidden();
  await expect(disputes).toBeFocused();
  const panel = await disputes.boundingBox();
  expect(panel!.y).toBeGreaterThanOrEqual(bar!.y + bar!.height - 0.5);
  await expect(page.getByRole('region', { name: 'Status' }).getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(prompt(page)).toHaveText(/^Disputes is open/);
  await press('Close Disputes');
  await expect(disputes).toBeHidden();
  // The player stands at Disputes, looking at it.
  await expect(prompt(page)).toHaveText(/^Disputes: (tap it|press E or click) to open it\.$/);
  await expect(control).toBeFocused();
  expect(await overViewProblems(page, isMobile)).toEqual([]);

  // The books open as sheets the same way, and close with one tap.
  for (const name of ['Merchants', 'Event feed', 'Ledger']) {
    await openStationList(page, how(isMobile));
    await press(`Open ${name}`);
    const region = page.getByRole('region', { name, exact: true });
    await expect(region).toBeVisible();
    await expect(list).toBeHidden();
    await press(`Close ${name}`);
    await expect(region).toBeHidden();
  }
  // The full status opens only from the bar, and a tap on it folds it away again.
  await expect(statusToggle(page)).toHaveAttribute('aria-expanded', 'false');
  await expandStatus(page);
  await collapseStatus(page);
  expect(await overViewProblems(page, isMobile)).toEqual([]);
  expect(errors).toEqual([]);
});

test('the Stations control shows the total of the backlogs the list shows (R86)', async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  await start(page, isMobile);
  await skipTutorial(page, how(isMobile));
  const control = stationsControl(page);
  await expect(control).toHaveText(/^Stations \d+ waiting$/);
  // Payments arrive over the first minutes of the day; approve one, so a settlement batch is due too.
  await openStationList(page, how(isMobile));
  await page.getByRole('button', { name: 'Open Authorisation queue' }).click();
  const queue = page.getByRole('region', { name: 'Authorisation queue' });
  await expect(queue.getByRole('article').first()).toBeVisible({ timeout: 40_000 });
  await queue.getByRole('article').first().getByRole('button', { name: 'Approve' }).click();
  await page.getByRole('button', { name: 'Close Authorisation queue' }).click();
  // Paused, so nothing arrives while the two are read: the payments waiting, plus the batch due.
  await page.getByRole('region', { name: 'Status' }).getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
  const waiting = await queueBacklog(page);
  await expect(control).toHaveText(`Stations ${waiting + 1} waiting`);
  await page.getByRole('dialog', { name: 'Paused' }).getByRole('button', { name: 'Resume' }).click();
  // Run the batch: no longer due, so the total is the payments plus any reconciliation break the run
  // found (R34; the seed is random, so a break may or may not turn up).
  await openStationList(page, how(isMobile));
  await page.getByRole('button', { name: 'Open Settlement' }).click();
  await page.getByRole('region', { name: 'Settlement' }).getByRole('button', { name: 'Run settlement' }).click();
  await page.getByRole('button', { name: 'Close Settlement' }).click();
  await page.getByRole('region', { name: 'Status' }).getByRole('button', { name: 'Pause' }).click();
  const after = await queueBacklog(page);
  const breaks = await breaksOpen(page);
  await expect(control).toHaveText(`Stations ${after + breaks} waiting`);
  expect(errors).toEqual([]);
});
