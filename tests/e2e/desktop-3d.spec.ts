// The 3D garage on a desktop (R4, R5, R7, R8), in Chromium with WebGL2 on SwiftShader. Driven by
// keys, the mouse and accessible roles: the canvas is an image named for the garage, and one status
// line over it ("Garage") says what the player can do from where they stand, so walking, looking
// and travelling are read the way a player reads them, with no test hooks in the page (R78).
import { existsSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { hudValue } from '../app/hud-locator.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

// As playwright.config.ts: the cloud container's preinstalled Chromium, when it is there.
const PRESET_CHROMIUM = '/opt/pw-browsers/chromium';

const PREVIEW = '/off/play/';
const FREE = 'Click the view to look around. Walk with WASD or the arrow keys, or press 1 to 5 to go to a station.';
const LOCKED = 'Walk with WASD or the arrow keys and look with the mouse. Esc pauses.';
const inView = (name: string) => `${name}: press E or click to open it.`;
const isOpen = (name: string) => `${name} is open: keys are its shortcuts. Close it, or click the view, to walk again.`;

test.use({
  launchOptions: {
    ...(existsSync(PRESET_CHROMIUM) ? { executablePath: PRESET_CHROMIUM } : {}),
    // WebGL2 in software, as marketing/mock-post/shot.cjs renders the mock garage.
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  },
});

// Keyboard and mouse controls are the desktop profile's; the phone profiles get touch (R6).
test.skip(({ isMobile }) => isMobile, 'desktop controls: keyboard and mouse (R5)');

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

const prompt = (page: Page) => page.getByRole('status', { name: 'Garage' });
const view = (page: Page) => page.getByRole('img', { name: 'The garage, seen in first person' });
const pointerLocked = (page: Page) => page.evaluate(() => document.pointerLockElement?.tagName ?? null);

/** Starts a new game; with `tutorial: 'waiting'` its first prompt is left waiting, unopened, in the notice slot. */
async function start(page: Page, tutorial: 'skipped' | 'waiting' = 'skipped') {
  await page.goto(PREVIEW);
  await page.getByRole('button', { name: 'Start' }).click();
  if (tutorial === 'skipped') await skipTutorial(page);
  await expect(page.getByRole('region', { name: 'Status' })).toBeVisible();
  await expect(view(page)).toBeVisible();
  if (tutorial === 'skipped') await expect(prompt(page)).toHaveText(FREE);
}

async function hold(page: Page, key: string, ms: number) {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
}

/** Holds a key until the prompt says `text`, so a slow software renderer does not fail the walk. */
async function walkUntil(page: Page, key: string, text: string) {
  await page.keyboard.down(key);
  try {
    await expect(prompt(page)).toHaveText(text, { timeout: 15_000 });
  } finally {
    await page.keyboard.up(key);
  }
}

async function shot(target: Locator): Promise<Buffer> {
  // Two frames apart, so the screenshot holds a finished frame.
  await target.page().evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  return target.screenshot();
}

/** A point on the canvas showing the ceiling: no station there. */
async function ceiling(page: Page) {
  const box = await view(page).boundingBox();
  if (box === null) throw new Error('no canvas');
  return { x: box.x + box.width / 2, y: box.y + 40 };
}

test('renders the garage as a 3D space in first person, behind the HUD (R4)', async ({ page }) => {
  const errors = watchErrors(page);
  await start(page);
  await expect(page.locator('html')).toHaveAttribute('data-scene', '3d');
  // The view is drawn: a screenshot of the canvas is not one flat colour, and it changes as the
  // player walks, so it is a 3D space seen from where they stand, not a picture.
  const before = await shot(view(page));
  await hold(page, 'w', 600);
  const after = await shot(view(page));
  expect(after.equals(before)).toBe(false);
  // The HUD and the station list stay readable over it.
  await expect(hudValue(page, 'Cash')).toHaveText('£5,000.00');
  await expect(page.getByRole('button', { name: 'Open Authorisation queue' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('walks with WASD and the arrow keys (R5)', async ({ page }) => {
  const errors = watchErrors(page);
  await start(page);
  // The player starts by the roller door, out of reach of the authorisation queue ahead.
  await walkUntil(page, 'w', inView('Authorisation queue'));
  await walkUntil(page, 's', FREE);
  await walkUntil(page, 'ArrowUp', inView('Authorisation queue'));
  await walkUntil(page, 'ArrowDown', FREE);
  // Sideways: from in front of the queue, strafing right along the back wall brings Disputes, the
  // next desk to the right, into view, and strafing left brings the queue back.
  await walkUntil(page, 'w', inView('Authorisation queue'));
  await walkUntil(page, 'd', inView('Disputes'));
  await walkUntil(page, 'a', inView('Authorisation queue'));
  await walkUntil(page, 'ArrowRight', inView('Disputes'));
  await walkUntil(page, 'ArrowLeft', inView('Authorisation queue'));
  expect(errors).toEqual([]);
});

test('a click captures the pointer, the mouse looks, and Esc releases it and pauses (R5)', async ({ page }) => {
  const errors = watchErrors(page);
  await start(page);
  const at = await ceiling(page);
  await page.mouse.click(at.x, at.y);
  await expect.poll(() => pointerLocked(page)).toBe('CANVAS');
  await expect(prompt(page)).toHaveText(LOCKED);
  // Looking: the mouse turns the view, and turning away from a station takes it out of view.
  await walkUntil(page, 'w', inView('Authorisation queue'));
  const before = await shot(view(page));
  for (let i = 0; i < 10; i++) await page.mouse.move(at.x + 40 * (i + 1), at.y);
  await expect(prompt(page)).toHaveText(LOCKED);
  expect((await shot(view(page))).equals(before)).toBe(false);
  // Esc: the pointer is let go and the game pauses.
  const clock = hudValue(page, 'Time');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
  await expect.poll(() => pointerLocked(page)).toBeNull();
  const frozen = await clock.textContent();
  await page.waitForTimeout(1200);
  await expect(clock).toHaveText(frozen ?? '');
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(prompt(page)).toHaveText(FREE);
  expect(errors).toEqual([]);
});

test('E opens the station in view, and keys are then its shortcuts, not walking (R5, R8)', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  await start(page);
  await walkUntil(page, 'w', inView('Authorisation queue'));
  await page.keyboard.press('e');
  const panel = page.getByRole('region', { name: 'Authorisation queue' });
  await expect(panel).toBeVisible();
  await expect(prompt(page)).toHaveText(isOpen('Authorisation queue'));
  await expect(page.getByRole('button', { name: 'Close Authorisation queue' })).toHaveAttribute('aria-expanded', 'true');
  // D declines the selected payment rather than strafing.
  const payments = panel.getByRole('article');
  await expect(payments.first()).toBeVisible({ timeout: 40_000 });
  const label = await payments.first().getAttribute('aria-label');
  await page.keyboard.press('d');
  await expect(panel.getByRole('article', { name: label ?? '' })).toHaveCount(0);
  // Holding S while the panel is open does not walk: closing it finds the player where they were.
  await hold(page, 's', 1500);
  await hold(page, 'ArrowDown', 1000);
  await page.getByRole('button', { name: 'Close Authorisation queue' }).click();
  await expect(panel).toBeHidden();
  await expect(prompt(page)).toHaveText(inView('Authorisation queue'));
  // Walking works again once it is closed.
  await walkUntil(page, 's', FREE);
  expect(errors).toEqual([]);
});

test('a click on the station in view opens it, with the pointer captured or free (R5, R7)', async ({ page }) => {
  const errors = watchErrors(page);
  await start(page);
  // Free pointer: clicking the queue's desk, ahead in the middle of the view, goes there and opens it.
  const box = await view(page).boundingBox();
  if (box === null) throw new Error('no canvas');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  const panel = page.getByRole('region', { name: 'Authorisation queue' });
  await expect(panel).toBeVisible();
  await expect(prompt(page)).toHaveText(isOpen('Authorisation queue'));
  // A click on the view away from any station closes the panel and captures the pointer.
  const at = await ceiling(page);
  await page.mouse.click(at.x, at.y);
  await expect(panel).toBeHidden();
  await expect.poll(() => pointerLocked(page)).toBe('CANVAS');
  // Captured: after the glide the player stands at the queue, which is in view; a click opens it
  // and lets the pointer go, so the panel's buttons can be clicked.
  await expect(prompt(page)).toHaveText(inView('Authorisation queue'));
  await page.mouse.click(at.x, at.y);
  await expect(panel).toBeVisible();
  await expect.poll(() => pointerLocked(page)).toBeNull();
  expect(errors).toEqual([]);
});

test('number keys and the station list move the player to a station and open its panel (R7)', async ({ page }) => {
  const errors = watchErrors(page);
  await start(page);
  const region = (name: string) => page.getByRole('region', { name });
  await page.keyboard.press('2');
  await expect(region('Disputes')).toBeVisible();
  await expect(prompt(page)).toHaveText(isOpen('Disputes'));
  // Another number key: the player moves on, and only the new station's panel is open.
  await page.keyboard.press('3');
  await expect(region('Settlement')).toBeVisible();
  await expect(region('Disputes')).toBeHidden();
  await page.getByRole('button', { name: 'Close Settlement' }).click();
  // The player is standing at settlement, looking at its screen.
  await expect(prompt(page)).toHaveText(inView('Settlement'));
  // Merchant applications: the player goes there, and its panel opens (R42).
  await page.keyboard.press('4');
  await expect(region('Merchant applications')).toBeVisible();
  await expect(region('Settlement')).toBeHidden();
  await page.getByRole('button', { name: 'Close Merchant applications' }).click();
  await expect(prompt(page)).toHaveText(inView('Merchant applications'));
  // The station list: opening a station there also takes the player to it.
  await page.getByRole('button', { name: 'Open Disputes' }).click();
  await expect(region('Disputes')).toBeVisible();
  await page.getByRole('button', { name: 'Close Disputes' }).click();
  await expect(prompt(page)).toHaveText(inView('Disputes'));
  await page.keyboard.press('1');
  await expect(region('Authorisation queue')).toBeVisible();
  await page.getByRole('button', { name: 'Close Authorisation queue' }).click();
  await expect(prompt(page)).toHaveText(inView('Authorisation queue'));
  expect(errors).toEqual([]);
});

test('the ledger is a station in the garage: key 5, E at its desk, or the list open the ledger (R58)', async ({ page }) => {
  const errors = watchErrors(page);
  await start(page);
  const ledger = page.getByRole('region', { name: 'Ledger' });
  await page.keyboard.press('5');
  await expect(ledger).toBeVisible();
  await expect(ledger.getByRole('region', { name: 'Postings by account' })).toBeVisible();
  await expect(prompt(page)).toHaveText(isOpen('Ledger'));
  await page.getByRole('button', { name: 'Close Ledger' }).click();
  // The player stands at the ledger's desk, looking at its screen, and E opens it there.
  await expect(prompt(page)).toHaveText(inView('Ledger'));
  await page.keyboard.press('e');
  await expect(ledger).toBeVisible();
  await page.getByRole('button', { name: 'Close Ledger' }).click();
  // From another station, the list's Open Ledger takes the player back to the ledger's desk.
  await page.keyboard.press('1');
  await page.getByRole('button', { name: 'Close Authorisation queue' }).click();
  await expect(prompt(page)).toHaveText(inView('Authorisation queue'));
  await page.getByRole('button', { name: 'Open Ledger' }).click();
  await expect(ledger).toBeVisible();
  await page.getByRole('button', { name: 'Close Ledger' }).click();
  await expect(prompt(page)).toHaveText(inView('Ledger'));
  expect(errors).toEqual([]);
});

test('2D desk mode turns the 3D view off, and turning it off again brings it back (R4)', async ({ page }) => {
  const errors = watchErrors(page);
  await start(page);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('2D desk mode').check();
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'none');
  await expect(view(page)).toBeHidden();
  await page.getByLabel('2D desk mode').uncheck();
  await expect(page.locator('html')).toHaveAttribute('data-scene', '3d');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: /Paused|Settings/ })).toBeHidden();
  await expect(view(page)).toBeVisible();
  await expect(prompt(page)).toHaveText(FREE);
  expect(errors).toEqual([]);
});

for (const tutorial of ['skipped', 'waiting'] as const) {
test(`in a narrow window (the compact layout) a click in the clear area captures the pointer, and the mouse looks, with the tutorial ${tutorial} (R5, R85)`, async ({ page }) => {
  test.setTimeout(60_000);
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 700, height: 820 });
  await start(page, tutorial);
  if (tutorial === 'waiting') await expect(page.getByRole('button', { name: 'Open notice: Your first day' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'compact');
  // Points in the clear area, the centred half-viewport rectangle, from its top row down: the first
  // that is not a station captures the pointer.
  const vp = page.viewportSize()!;
  let captured = false;
  for (let y = vp.height / 4 + 10; y < (3 * vp.height) / 4 && !captured; y += 40) {
    const x = vp.width / 2 - 60;
    expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y) === document.querySelector('canvas'), { x, y })).toBe(true);
    await page.mouse.click(x, y);
    await page.waitForTimeout(300);
    captured = (await pointerLocked(page)) === 'CANVAS';
    // A click that landed on a station opened it instead: close it and try lower.
    const close = page.getByRole('button', { name: /^Close (Authorisation queue|Disputes|Settlement|Ledger)$/ });
    if (!captured && (await close.count()) > 0) await close.first().click();
  }
  expect(captured).toBe(true);
  // The walking prompt shows in the notice slot only while nothing waits there.
  if (tutorial === 'skipped') await expect(prompt(page)).toHaveText(LOCKED);
  const before = await shot(view(page));
  await page.mouse.move(vp.width / 2 + 200, vp.height / 2, { steps: 5 });
  await expect.poll(async () => (await shot(view(page))).equals(before)).toBe(false);
  if (tutorial === 'waiting') {
    // The waiting prompt still holds game time (R16), and nothing opened itself.
    await expect(hudValue(page, 'Time')).toHaveText('Day 1 · 09:00');
    await expect(page.getByRole('button', { name: 'Skip tutorial' })).toBeHidden();
  }
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
  expect(errors).toEqual([]);
});
}

// The same in the full layout, on purpose: a tutorial prompt waiting holds game time (R16), not the
// view, in either layout, so a resize across the limit (R88) never freezes or frees the world.
test('in the full layout, with the first tutorial prompt showing, a click on the view still captures the pointer, and game time stays held (R5, R16, R88)', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await start(page, 'waiting');
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'full');
  await expect(page.getByRole('heading', { name: 'Your first day' })).toBeVisible();
  const box = (await view(page).boundingBox())!;
  let captured = false;
  for (let y = box.y + box.height / 4; y < box.y + (3 * box.height) / 4 && !captured; y += 40) {
    for (let x = box.x + box.width / 2; x < box.x + box.width - 20 && !captured; x += 80) {
      if (!(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y) === document.querySelector('canvas'), { x, y }))) continue;
      await page.mouse.click(x, y);
      await page.waitForTimeout(300);
      captured = (await pointerLocked(page)) === 'CANVAS';
      const close = page.getByRole('button', { name: /^Close (Authorisation queue|Disputes|Settlement|Ledger)$/ });
      if (!captured && (await close.count()) > 0) await close.first().click();
    }
  }
  expect(captured).toBe(true);
  await page.waitForTimeout(500);
  await expect(hudValue(page, 'Time')).toHaveText('Day 1 · 09:00');
  await expect(page.getByRole('heading', { name: 'Your first day' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
  expect(errors).toEqual([]);
});
