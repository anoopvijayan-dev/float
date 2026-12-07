// The title screen (R2), the pause menu and its rules (R16), the settings record and touch
// targets (R6), driven through accessible roles and labels as the UI test contract says.
import { expect, test, type Page } from '@playwright/test';
import { expectCompanyName, hudValue } from './hud-locator.ts';
import { skipTutorial } from './tutorial-skip.ts';

const PREVIEW = '/off/play/';
const LAUNCHED = '/on/';

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

// The HUD is read through its terms, as the UI test contract says, never by a test-only attribute.
const clock = (page: Page) => hudValue(page, 'Time');

async function start(page: Page, name = '') {
  if (name !== '') await page.getByLabel('Company name (optional)').fill(name);
  // After a reload the game played before is saved, and the title offers a new game beside Continue (R65).
  await page.getByRole('button', { name: /^(Start|New game)$/ }).click();
  await skipTutorial(page);
  await expect(page.getByRole('region', { name: 'Status' })).toBeVisible();
}

async function expectFrozen(page: Page, ms = 1500) {
  const frozen = await clock(page).textContent();
  await page.waitForTimeout(ms);
  await expect(clock(page)).toHaveText(frozen ?? '');
}

async function expectRunning(page: Page) {
  const before = await clock(page).textContent();
  await expect(clock(page)).not.toHaveText(before ?? '', { timeout: 5000 });
}

test.describe('title screen (R2)', () => {
  for (const path of [PREVIEW, LAUNCHED]) {
    test(`says what the game is, is labelled simplified and credits its maker at ${path}`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(path);
      const title = page.getByRole('region', { name: 'Fintech founder' });
      await expect(title.getByRole('heading', { level: 1 })).toHaveText('Fintech founder');
      await expect(title.getByText('Start a payments company in a garage, then hire staff who run your rules.')).toBeVisible();
      await expect(title.getByText("Simplified: not any real processor's, card network's or bank's rules")).toBeVisible();
      await expect(title.getByText('A personal project by its maker. No employer or vendor is behind it.')).toBeVisible();
      await expect(title.getByText('Preview build. Not launched yet.')).toHaveCount(path === PREVIEW ? 1 : 0);
      // With no save yet there is nothing to continue.
      await expect(page.getByRole('button', { name: 'Continue' })).toHaveCount(0);
      // Nothing runs behind the title screen.
      await expect(page.getByRole('region', { name: 'Status' })).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  test('starts play with one tap, and game time starts only then', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(PREVIEW);
    await page.waitForTimeout(1000);
    await start(page);
    // A second of title screen counted no time: the clock starts at 09:00.
    await expect(clock(page)).toHaveText('Day 1 · 09:00');
    await expectRunning(page);
    await expect(page.getByRole('region', { name: 'Fintech founder' })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('keeps the optional company name, shown as text only', async ({ page }) => {
    await page.goto(PREVIEW);
    const input = page.getByLabel('Company name (optional)');
    await expect(input).toHaveAttribute('maxlength', '40');
    await start(page, '  <img src=x onerror=alert(1)> Ltd ');
    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.locator('.company img')).toHaveCount(0);
    await expectCompanyName(page, '<img src=x onerror=alert(1)> Ltd');
  });

  // Verify finding: a refused name was dropped in silence and the once guard stopped a retry.
  test('says why a company name is refused, keeps the title screen, and lets the player fix it', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(PREVIEW);
    await page.waitForTimeout(500);
    const input = page.getByLabel('Company name (optional)');
    await input.fill('Acme\tPay');
    await expect(input).toHaveValue('Acme\tPay');
    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.getByRole('alert')).toHaveText('Choose another company name: the name must not contain control characters.');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toBeFocused();
    // Still on the title screen, with game time not started.
    await expect(page.getByRole('region', { name: 'Status' })).toHaveCount(0);
    await input.fill('Acme Pay');
    await page.getByRole('button', { name: 'Start' }).click();
    await skipTutorial(page);
    await expect(clock(page)).toHaveText('Day 1 · 09:00');
    await expectCompanyName(page, 'Acme Pay');
    await expectRunning(page);
    expect(errors).toEqual([]);
  });

  test('starts with Enter in the name field, keyboard only (R12)', async ({ page }) => {
    await page.goto(PREVIEW);
    await page.getByLabel('Company name (optional)').fill('Garage Pay');
    await page.keyboard.press('Enter');
    await skipTutorial(page, 'keyboard');
    await page.keyboard.press('Escape');
    await expectCompanyName(page, 'Garage Pay');
    await expectRunning(page);
  });
});

test.describe('pause menu (R16)', () => {
  test('Esc pauses and opens the menu; time stops until Resume', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(PREVIEW);
    await start(page);
    await expectRunning(page);
    await page.keyboard.press('Escape');
    const menu = page.getByRole('dialog', { name: 'Paused' });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Resume' })).toBeFocused();
    await expectFrozen(page);
    await menu.getByRole('button', { name: 'Resume' }).click();
    await expect(menu).toHaveCount(0);
    await expectRunning(page);
    expect(errors).toEqual([]);
  });

  test('the Pause button opens it, and Esc closes it again', async ({ page }) => {
    await page.goto(PREVIEW);
    await start(page);
    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
    await expectFrozen(page, 800);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expectRunning(page);
  });

  test('time stays stopped while the menu is open, even when the page is shown again', async ({ page }) => {
    await page.goto(PREVIEW);
    await start(page);
    await page.keyboard.press('Escape');
    const setHidden = (hidden: boolean) =>
      page.evaluate((h) => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    await setHidden(true);
    await setHidden(false);
    await expectFrozen(page);
    await page.getByRole('button', { name: 'Resume' }).click();
    await expectRunning(page);
    // And a hidden page stops time with no menu open.
    await setHidden(true);
    await expectFrozen(page);
    await setHidden(false);
    await expectRunning(page);
  });
});

// Verify finding: on WebKit before 15.4 <dialog> has no showModal, and the menu once held the
// 'menu' reason before showModal threw, so time stopped for good with nothing on screen.
test.describe('pause menu without a native modal dialog (R16)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
      delete proto.showModal;
      delete proto.close;
    });
  });

  test('pauses, resumes and runs again, and is never stuck', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(PREVIEW);
    await start(page);
    await expectRunning(page);
    for (const open of [() => page.keyboard.press('Escape'), () => page.getByRole('button', { name: 'Pause' }).click()]) {
      await open();
      const menu = page.getByRole('dialog', { name: 'Paused' });
      await expect(menu).toBeVisible();
      await expect(menu.getByRole('button', { name: 'Resume' })).toBeFocused();
      await expectFrozen(page, 800);
      await menu.getByRole('button', { name: 'Resume' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expectRunning(page);
    }
    // Esc closes it too.
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expectRunning(page);
    expect(errors).toEqual([]);
  });
});

test.describe('settings record', () => {
  test('changes 2D mode, reduced motion, field of view and quality, and keeps them on this device', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(PREVIEW);
    await start(page);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Settings' }).click();
    const panel = page.getByRole('form', { name: 'Settings' });
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
    // Defaults.
    await expect(panel.getByLabel('2D desk mode')).not.toBeChecked();
    await expect(panel.getByLabel('Reduced motion')).not.toBeChecked();
    await expect(panel.getByRole('slider', { name: /Field of view/ })).toHaveValue('75');
    await expect(panel.getByLabel('Render quality')).toHaveValue('auto');
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
    await expect(page.locator('html')).toHaveAttribute('data-view', '3d');

    await panel.getByLabel('2D desk mode').check();
    await panel.getByLabel('Reduced motion').check();
    await panel.getByRole('slider', { name: /Field of view/ }).fill('90');
    await expect(panel.locator('output')).toHaveText('90°');
    await panel.getByLabel('Render quality').selectOption('low');
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
    await expect(page.locator('html')).toHaveAttribute('data-view', '2d');
    // Still paused while settings are open.
    await expectFrozen(page, 800);

    const stored = await page.evaluate(() => localStorage.getItem('float.founder.settings'));
    expect(JSON.parse(stored ?? 'null')).toEqual({ version: 1, desk2d: true, reducedMotion: true, fov: 90, quality: 'low', sound: false });

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-view', '2d');
    await start(page);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(panel.getByLabel('2D desk mode')).toBeChecked();
    await expect(panel.getByLabel('Reduced motion')).toBeChecked();
    await expect(panel.getByRole('slider', { name: /Field of view/ })).toHaveValue('90');
    await expect(panel.getByLabel('Render quality')).toHaveValue('low');
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('turns reduced motion on when the device asks for it (R11)', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto(PREVIEW);
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
    await start(page);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Settings' }).click();
    const box = page.getByLabel('Reduced motion');
    await expect(box).toBeChecked();
    await expect(box).toBeDisabled();
    await expect(page.getByText('On, because your device asks for less motion.')).toBeVisible();
    await context.close();
  });

  test('ignores a tampered stored record and plays on the defaults', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(PREVIEW);
    await page.evaluate(() =>
      localStorage.setItem('float.founder.settings', '{"version":1,"desk2d":"<b>x</b>","fov":9999,"quality":"<script>","__proto__":{"x":1}}'),
    );
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-view', '3d');
    await start(page);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(page.getByRole('slider', { name: /Field of view/ })).toHaveValue('75');
    await expect(page.getByLabel('Render quality')).toHaveValue('auto');
    expect(errors).toEqual([]);
  });
});

test.describe('two tabs share one settings record', () => {
  // Hardener two-writers run: tab A turned 2D mode on, then tab B (opened earlier) moved the field
  // of view, and B's whole-record write put 2D mode back off.
  test("a change in one tab keeps the other tab's change, and the other tab follows it", async ({ context }) => {
    const [a, b] = [await context.newPage(), await context.newPage()];
    for (const p of [a, b]) {
      await p.goto(PREVIEW);
      await start(p);
      await p.keyboard.press('Escape');
      await p.getByRole('button', { name: 'Settings' }).click();
    }
    await a.getByLabel('2D desk mode').check();
    // Tab B sees tab A's change without reloading.
    await expect(b.locator('html')).toHaveAttribute('data-view', '2d');
    await b.getByRole('slider', { name: /Field of view/ }).fill('90');
    // WebKit hands one page's localStorage write to another page a moment later under load, so tab A
    // must see B's change before it makes its own, as a person switching tabs would.
    await expect
      .poll(async () => JSON.parse((await a.evaluate(() => localStorage.getItem('float.founder.settings'))) ?? 'null')?.fov)
      .toBe(90);
    await a.getByLabel('Render quality').selectOption('high');
    // Polled: under load the select's change event can land a moment after selectOption returns.
    await expect
      .poll(async () => JSON.parse((await a.evaluate(() => localStorage.getItem('float.founder.settings'))) ?? 'null'))
      .toEqual({ version: 1, desk2d: true, reducedMotion: false, fov: 90, quality: 'high', sound: false });
    for (const p of [a, b]) await expect(p.locator('html')).toHaveAttribute('data-view', '2d');
  });
});

test('Esc opens and closes the menu again and again, and time runs after (R16)', async ({ page }) => {
  await page.goto(PREVIEW);
  await start(page);
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Paused' }), `open ${i}`).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog'), `close ${i}`).toHaveCount(0);
  }
  await expectRunning(page);
});

test('a double tap on Start starts one game', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(PREVIEW);
  await page.getByLabel('Company name (optional)').fill('Garage Pay');
  await page.getByRole('button', { name: 'Start' }).dblclick();
  await expect(page.getByRole('region', { name: 'Status' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(page.getByRole('dialog', { name: 'Paused' }).locator('.company')).toHaveText('Garage Pay');
  expect(errors).toEqual([]);
});

test('every control on the title screen, menu and settings is at least 44 × 44 CSS px (R6)', async ({ page }, info) => {
  // Phones in portrait and landscape (Pixel 7 and iPhone 13 sizes); desktop as it is.
  const vp = info.project.use.viewport;
  const views = info.project.use.isMobile && vp ? [vp, { width: vp.height, height: vp.width }] : [null];
  for (const [round, viewport] of views.entries()) {
    if (viewport !== null) await page.setViewportSize(viewport);
    await page.goto(PREVIEW);
    // The second time round the first game is saved, so the title offers Continue and New game (R65).
    const targets = [page.getByRole('button', { name: /^(Start|New game)$/ }), page.getByLabel('Company name (optional)')];
    if (round > 0) targets.push(page.getByRole('button', { name: 'Continue' }));
    for (const t of targets) await expectTarget(t);
    await start(page);
    await expectTarget(page.getByRole('button', { name: 'Pause' }));
    await page.getByRole('button', { name: 'Pause' }).click();
    await expectTarget(page.getByRole('button', { name: 'Resume' }));
    await expectTarget(page.getByRole('button', { name: 'Settings' }));
    await page.getByRole('button', { name: 'Settings' }).click();
    // A checkbox's target is its whole label row.
    await expectTarget(page.locator('label.check').filter({ hasText: '2D desk mode' }));
    await expectTarget(page.locator('label.check').filter({ hasText: 'Reduced motion' }));
    await expectTarget(page.getByRole('slider', { name: /Field of view/ }));
    await expectTarget(page.getByLabel('Render quality'));
    await expectTarget(page.getByRole('button', { name: 'Back' }));
    // No horizontal scroll at this width.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

async function expectTarget(locator: ReturnType<Page['locator']>) {
  const box = await locator.boundingBox();
  expect(box, String(locator)).not.toBeNull();
  expect(box!.width, String(locator)).toBeGreaterThanOrEqual(44);
  expect(box!.height, String(locator)).toBeGreaterThanOrEqual(44);
}
