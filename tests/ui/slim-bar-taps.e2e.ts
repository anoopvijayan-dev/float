// Taps after the tap that folds the full status away (R84): that one tap does nothing else, and the
// next one, however soon it comes, does what it says. On the phone profiles, with real touches.
import { expect, test, type Page } from '@playwright/test';
import { expandStatus, statusToggle } from '../app/hud-locator.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

test.skip(({ isMobile }) => !isMobile, 'touch taps: phones');

async function start2d(page: Page) {
  await page.goto('/off/play/');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('float.founder.settings', JSON.stringify({ version: 1, desk2d: true, reducedMotion: false, fov: 75, quality: 'auto', sound: false }));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Start' }).tap();
  await skipTutorial(page, 'tap');
}

test('a tap straight after the one that folds the status away acts at once (R84)', async ({ page }) => {
  await start2d(page);
  const openLedger = page.getByRole('button', { name: 'Open Ledger' });
  await openLedger.evaluate((el) => el.scrollIntoView({ block: 'end' }));
  await expandStatus(page);
  const b = await openLedger.boundingBox();
  if (b === null) throw new Error('not drawn');
  const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
  // The first tap only folds the status away.
  await page.touchscreen.tap(x, y);
  await expect(statusToggle(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('region', { name: 'Ledger' })).toHaveCount(0);
  // The second, well inside half a second of the first, opens the ledger.
  await page.touchscreen.tap(x, y);
  await expect(page.getByRole('region', { name: 'Ledger' })).toBeVisible();
});

// In 3D a finger that lifts unseen leaves the view thinking it is still held, and no later drag
// looks around. Real touches through CDP, each a new finger with its own pointer id as on a real
// screen, so Chromium (Pixel 7) only. The garage prompt says whether the queue is in view, which is
// how the look is read (the scene animates, so screenshots of it differ anyway).
test('in 3D, a tap straight after the folding one leaves dragging to look working (R6, R84)', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'CDP touches');
  test.setTimeout(90_000);
  await page.goto('/off/play/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'Start' }).tap();
  await skipTutorial(page, 'tap');
  await expect(page.locator('html')).toHaveAttribute('data-scene', '3d');
  const cdp = await page.context().newCDPSession(page);
  let finger = 0;
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) => {
    if (type === 'touchStart') finger += 1;
    return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ id: finger, x, y }] });
  };
  const drag = async (x: number, y: number, dx: number) => {
    await touch('touchStart', x, y);
    for (let i = 1; i <= 5; i++) await touch('touchMove', x + (dx * i) / 5, y);
    await touch('touchEnd', x + dx, y);
  };
  const prompt = page.getByRole('status', { name: 'Garage' });
  const FREE = 'Drag to look around and walk with the stick, or tap a station to go to it.';
  const QUEUE = 'Authorisation queue: tap it to open it.';
  // Walk up to the queue with the stick, as touch.spec.ts does, and let go as soon as it comes into
  // reach. The walk is about 1.8 m a second, and when the prompt first reads the queue the floor at
  // the foot of the view is only about 0.4 m short of its desk: wait on every frame, not on
  // expect's back-off (up to a second), or the walk carries the player on until the low point
  // picked below lands on the desk, and the tap that should go nowhere opens the queue.
  const s = await page.getByRole('group', { name: 'Walk stick' }).boundingBox();
  const [sx, sy] = [s!.x + s!.width / 2, s!.y + s!.height / 2];
  await touch('touchStart', sx, sy);
  await touch('touchMove', sx, sy - 30);
  await touch('touchMove', sx, sy - 60);
  await page.waitForFunction(
    (text) => [...document.querySelectorAll('[role="status"][aria-label="Garage"]')].some((el) => el.textContent?.trim() === text),
    QUEUE,
    { polling: 'raf', timeout: 15_000 },
  );
  await touch('touchEnd', sx, sy - 60);
  await expect(prompt).toHaveText(QUEUE);
  await expandStatus(page);
  // The lowest point on the view below the expanded status, on the stick's far side: the floor
  // nearest the player's feet, short of the desk.
  const at = await page.evaluate(() => {
    for (let y = innerHeight - 10; y > 60; y -= 4) for (let x = 20; x < innerWidth / 2; x += 20) if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') return [x, y];
    return null;
  });
  expect(at).not.toBeNull();
  const [x, y] = at as number[];
  await touch('touchStart', x, y);
  await touch('touchEnd', x, y);
  await expect(statusToggle(page)).toHaveAttribute('aria-expanded', 'false');
  // At once, a second tap on the view (a double tap, say); it lands on the floor, so it goes nowhere.
  await touch('touchStart', x, y);
  await touch('touchEnd', x, y);
  await expect(page.locator('.panel:not([hidden])')).toHaveCount(0);
  // Later drags still look: one turns away from the queue, the next turns back to it.
  await page.waitForTimeout(800);
  await drag(x, y, 120);
  await expect(prompt).toHaveText(FREE);
  await drag(x + 120, y, -120);
  await expect(prompt).toHaveText(QUEUE);
});

test('a tap straight after the one that folds the status away is not lost, on the bar either (R84)', async ({ page }) => {
  await start2d(page);
  await expandStatus(page);
  const b = await page.locator('main').boundingBox();
  if (b === null) throw new Error('not drawn');
  // Outside the status, low on the page, where there is nothing to press.
  await page.touchscreen.tap(b.x + 8, page.viewportSize()!.height - 8);
  await expect(statusToggle(page)).toHaveAttribute('aria-expanded', 'false');
  // At once, a tap on the bar expands the status again.
  const t = await statusToggle(page).boundingBox();
  await page.touchscreen.tap(t!.x + t!.width - 20, t!.y + 20);
  await expect(statusToggle(page)).toHaveAttribute('aria-expanded', 'true');
});
