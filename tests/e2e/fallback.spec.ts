// The 2D desk fallback (R9): with no WebGL2, after a WebGL context is lost and not restored within
// 3 s, or by the player's choice in settings, the same game carries on at the 2D desk, every
// station's panel is reached there, and the game says why it switched when the player did not choose
// it. A context back within 3 s is rebuilt in 3D instead. Contexts are lost and restored the way a
// browser does it, through WEBGL_lose_context from the test; the page carries no test hooks (R78).
import { existsSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { hudValue } from '../app/hud-locator.ts';
import { FALLBACK_REASONS } from '../../src/app/mode.ts';
import { CONTEXT_RESTORE_GRACE_MS } from '../../src/view3d/context.ts';
import { openFromList } from '../app/stations.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

const PRESET_CHROMIUM = '/opt/pw-browsers/chromium';
// WebGL2 in software for Chromium, as tests/e2e/desktop-3d.spec.ts; WebKit renders it as it is.
const CHROMIUM_LAUNCH = {
  ...(existsSync(PRESET_CHROMIUM) ? { executablePath: PRESET_CHROMIUM } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
};
test.use({
  launchOptions: [async ({ browserName }: { browserName: string }, use: (v: object) => Promise<void>) => use(browserName === 'chromium' ? CHROMIUM_LAUNCH : {}), { scope: 'worker' }] as never,
});

const PREVIEW = '/off/play/';
const STATION_PANELS = ['Authorisation queue', 'Disputes', 'Settlement', 'Merchant applications', 'Merchants'] as const;

// Playwright's WebKit screenshots inject a stylesheet of their own, which the page's CSP refuses
// (R77). That one message is the test tool's, and only while a screenshot is being taken.
const SCREENSHOT_CSP = "Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline' does not appear in the style-src directive of the Content Security Policy.";
const shooting = new WeakMap<Page, boolean>();

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (shooting.get(page) === true && m.text() === SCREENSHOT_CSP) return;
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

const view = (page: Page) => page.getByRole('img', { name: 'The garage, seen in first person' });
const switchNotice = (page: Page) => page.getByRole('status').filter({ has: page.getByRole('heading', { name: 'Playing at the 2D desk' }) });
const scene = (page: Page) => page.locator('html');

async function start(page: Page, isMobile: boolean) {
  await page.goto(PREVIEW);
  const button = page.getByRole('button', { name: 'Start' });
  if (isMobile) await button.tap();
  else await button.click();
  await skipTutorial(page, isMobile ? 'tap' : 'click');
  await expect(page.getByRole('region', { name: 'Status' })).toBeVisible();
}

async function start3d(page: Page, isMobile: boolean) {
  await start(page, isMobile);
  await expect(view(page)).toBeVisible();
  await expect(scene(page)).toHaveAttribute('data-scene', '3d');
}

/** Loses the view's WebGL context, as a browser sending the page to the background does. */
async function loseContext(page: Page) {
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    const ext = canvas?.getContext('webgl2')?.getExtension('WEBGL_lose_context') ?? null;
    if (ext === null) throw new Error('no WEBGL_lose_context');
    (window as unknown as { loseExt: WEBGL_lose_context }).loseExt = ext;
    ext.loseContext();
  });
}

async function restoreContext(page: Page) {
  await page.evaluate(() => (window as unknown as { loseExt: WEBGL_lose_context }).loseExt.restoreContext());
}

const contextLost = (page: Page) => page.evaluate(() => document.querySelector('canvas')?.getContext('webgl2')?.isContextLost() ?? null);

/**
 * The canvas alone: the HUD and panels over it are hidden for the shot (their clock moves on), and
 * it is taken two frames on, so it holds a finished frame.
 */
async function shot(page: Page): Promise<Buffer> {
  const app = page.locator('#app');
  await app.evaluate((el) => {
    el.style.visibility = 'hidden';
  });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  shooting.set(page, true);
  try {
    return await view(page).screenshot();
  } finally {
    // The refusal is reported a moment after the shot.
    await page.waitForTimeout(100);
    shooting.set(page, false);
    await app.evaluate((el) => {
      el.style.visibility = '';
    });
  }
}

/**
 * Declines the first payment in the queue and returns its name, so the same game can be checked
 * later. In the compact 3D layout of a phone the list waits behind the Stations control (R86).
 */
async function declineOne(page: Page): Promise<string> {
  await openFromList(page, 'Authorisation queue');
  const panel = page.getByRole('region', { name: 'Authorisation queue' });
  const first = panel.getByRole('article').first();
  await expect(first).toBeVisible({ timeout: 40_000 });
  const label = (await first.getAttribute('aria-label')) ?? '';
  await first.getByRole('button', { name: 'Decline' }).click();
  await expect(panel.getByRole('article', { name: label })).toHaveCount(0);
  await page.getByRole('button', { name: 'Close Authorisation queue' }).click();
  return label;
}

/** At the 2D desk: every station with work opens its panel from the list, one at a time. */
async function reachEveryPanel(page: Page) {
  for (const name of STATION_PANELS) {
    await page.getByRole('button', { name: `Open ${name}` }).click();
    await expect(page.getByRole('region', { name })).toBeVisible();
    await page.getByRole('button', { name: `Close ${name}` }).click();
    await expect(page.getByRole('region', { name })).toBeHidden();
  }
  // Merchant applications opens too, and says nothing waits before the first application (R42).
  await expect(page.getByRole('listitem').filter({ hasText: 'Merchant applications' })).toContainText('Nothing waiting.');
}

/** "Day 1 · 09:12" → minutes since Day 1 09:00 started counting, to compare game times. */
function minutes(text: string | null): number {
  const m = /^Day (\d+) · (\d{2}):(\d{2})$/.exec(text ?? '');
  if (m === null) throw new Error(`not a game time: ${text}`);
  return Number(m[1]) * 24 * 60 + Number(m[2]) * 60 + Number(m[3]);
}

test('without WebGL2 the game starts at the 2D desk, says why, and reaches every station (R9)', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  // A browser with no WebGL2: asking for it gives null, as an old phone or a blocked GPU does.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (type === 'webgl2') return null;
      return (original as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
  await start(page, isMobile);
  await expect(scene(page)).toHaveAttribute('data-scene', 'none');
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(switchNotice(page)).toBeVisible();
  await expect(switchNotice(page)).toContainText(FALLBACK_REASONS['no-webgl2']);
  await reachEveryPanel(page);
  // Game time runs at the desk.
  const clock = hudValue(page, 'Time');
  const at = minutes(await clock.textContent());
  await expect.poll(async () => minutes(await clock.textContent()), { timeout: 10_000 }).toBeGreaterThan(at);
  // Turning 2D desk mode on and off again cannot bring 3D back here; the reason stays said.
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('2D desk mode').check();
  await expect(switchNotice(page)).toBeHidden();
  await page.getByLabel('2D desk mode').uncheck();
  await expect(scene(page)).toHaveAttribute('data-scene', 'none');
  await expect(switchNotice(page)).toContainText(FALLBACK_REASONS['no-webgl2']);
  // Dismissed, it stays dismissed.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: /Paused|Settings/ })).toBeHidden();
  await switchNotice(page).getByRole('button', { name: 'Got it' }).click();
  await expect(switchNotice(page)).toBeHidden();
  expect(errors).toEqual([]);
});

test('a context lost and restored within 3 s is rebuilt in 3D, with the player where they stood (R9)', async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  await start3d(page, isMobile);
  const before = await shot(page);
  const cash = await hudValue(page, 'Cash').textContent();
  await loseContext(page);
  await expect.poll(() => contextLost(page)).toBe(true);
  await page.waitForTimeout(1000);
  await restoreContext(page);
  await expect.poll(() => contextLost(page)).toBe(false);
  // Rebuilt: the garage is drawn again from the same pose, exactly as before the loss.
  await expect.poll(async () => (await shot(page)).equals(before), { timeout: 10_000 }).toBe(true);
  // Well past the 3 s, it is still the 3D garage and nothing was said about a switch.
  await page.waitForTimeout(CONTEXT_RESTORE_GRACE_MS + 500);
  await expect(scene(page)).toHaveAttribute('data-scene', '3d');
  await expect(view(page)).toBeVisible();
  await expect(switchNotice(page)).toBeHidden();
  await expect(hudValue(page, 'Cash')).toHaveText(cash ?? '');
  // And it still draws what the player does: a station picked from the list moves the view.
  await openFromList(page, 'Disputes');
  await expect(page.getByRole('region', { name: 'Disputes' })).toBeVisible();
  await expect.poll(async () => (await shot(page)).equals(before), { timeout: 10_000 }).toBe(false);
  expect(errors).toEqual([]);
});

test('a context lost and not restored within 3 s switches the same game to the 2D desk and says why (R9)', async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  await start3d(page, isMobile);
  const declined = await declineOne(page);
  const clock = hudValue(page, 'Time');
  await loseContext(page);
  const lostAt = Date.now();
  const timeAtLoss = minutes(await clock.textContent());
  // Within the 3 s it waits, still in 3D, for the context to come back.
  await page.waitForTimeout(CONTEXT_RESTORE_GRACE_MS - 1500);
  await expect(scene(page)).toHaveAttribute('data-scene', '3d');
  await expect(switchNotice(page)).toBeHidden();
  // Then the 2D desk, saying why.
  await expect(scene(page)).toHaveAttribute('data-scene', 'none', { timeout: 5000 });
  expect(Date.now() - lostAt).toBeGreaterThanOrEqual(CONTEXT_RESTORE_GRACE_MS);
  await expect(switchNotice(page)).toBeVisible();
  await expect(switchNotice(page)).toContainText(FALLBACK_REASONS['context-lost']);
  await expect(page.locator('canvas')).toHaveCount(0);
  // The same game: the clock carries on from where it was, not from a new day 1, and the payment
  // declined in 3D is still decided.
  await expect.poll(async () => minutes(await clock.textContent()), { timeout: 10_000 }).toBeGreaterThan(timeAtLoss);
  await page.getByRole('button', { name: 'Open Authorisation queue' }).click();
  await expect(page.getByRole('region', { name: 'Authorisation queue' })).toBeVisible();
  await expect(page.getByRole('article', { name: declined })).toHaveCount(0);
  await page.getByRole('button', { name: 'Close Authorisation queue' }).click();
  await reachEveryPanel(page);
  // A restore after giving up changes nothing: it stays the 2D desk.
  await restoreContext(page);
  await page.waitForTimeout(500);
  await expect(scene(page)).toHaveAttribute('data-scene', 'none');
  await expect(switchNotice(page)).toContainText(FALLBACK_REASONS['context-lost']);
  expect(errors).toEqual([]);
});

test("2D desk mode chosen in settings plays the same game and says nothing about a switch (R9)", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  await start3d(page, isMobile);
  const declined = await declineOne(page);
  const clock = hudValue(page, 'Time');
  const timeBefore = minutes(await clock.textContent());
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('2D desk mode').check();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: /Paused|Settings/ })).toBeHidden();
  await expect(scene(page)).toHaveAttribute('data-scene', 'none');
  await expect(view(page)).toBeHidden();
  await expect(switchNotice(page)).toBeHidden();
  await expect.poll(async () => minutes(await clock.textContent()), { timeout: 10_000 }).toBeGreaterThan(timeBefore);
  await page.getByRole('button', { name: 'Open Authorisation queue' }).click();
  await expect(page.getByRole('article', { name: declined })).toHaveCount(0);
  await page.getByRole('button', { name: 'Close Authorisation queue' }).click();
  await reachEveryPanel(page);
  expect(errors).toEqual([]);
});
