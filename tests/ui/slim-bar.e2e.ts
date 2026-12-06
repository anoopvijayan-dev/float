// The layout unit and the slim status bar in a real browser (R17, R84, R87), on desktop, Pixel 7
// and the iPhone profile, in the 3D view and the 2D desk. The viewport alone picks the compact or
// full layout. In the compact layout the bar sits on the top edge, at most 56 CSS px tall, with the
// pause control, Time, Cash and Settlement cutoff, unclipped at 360 px wide for day 999 and
// eight-digit cash either side of zero; a tap on it expands the full status, and a second tap, or
// one outside, folds it away and does nothing else. It starts collapsed and is not saved. A folded
// figure in a warning state marks the bar with its name. Long-value games come in by save code, as
// a player would carry one across; the code is made here with the game's own exporter.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { PARAMS } from '../../src/params/params.ts';
import { exportCode } from '../../src/save/code.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { collapseStatus, expandStatus, hudValue, statusToggle } from '../app/hud-locator.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';
import { setCash } from '../sim/bank.fixtures.ts';

const PREVIEW = '/off/play/';

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

type View = '2d' | '3d';

/** Opens the title screen with nothing saved, in the 2D desk or the 3D view. */
async function open(page: Page, view: View) {
  await page.goto(PREVIEW);
  await page.evaluate((desk2d) => {
    localStorage.clear();
    localStorage.setItem('float.founder.settings', JSON.stringify({ version: 1, desk2d, reducedMotion: false, fov: 75, quality: 'auto', sound: false }));
  }, view === '2d');
  await page.reload();
}

async function startNew(page: Page, view: View) {
  await open(page, view);
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
}

/** A game on `day` with `cash` pence, carried in by save code on the title screen. */
async function startFromCode(page: Page, view: View, day: number, cash: number) {
  const base = createInitialState(40, PARAMS);
  // In two postings: a save holds no single line beyond £100m, and getting to −£99,999,999.99 from £5,000 needs more.
  const state: GameState = setCash(setCash({ ...base, clock: { ...base.clock, day } }, Math.trunc(cash / 2)), cash);
  await open(page, view);
  await page.getByText('Have a save code? Load it').click();
  await page.getByLabel('Paste a save code').fill(await exportCode(state));
  await page.getByRole('button', { name: 'Load save code' }).click();
  await expect(page.getByRole('region', { name: 'Status' })).toBeVisible();
}

const bar = (page: Page) => page.locator('.slim-bar');

async function box(locator: Locator) {
  const b = await locator.boundingBox();
  if (b === null) throw new Error('not drawn');
  return b;
}

/** The bar is on the top edge (no safe area in these profiles), at most 56 px tall, and its three values show in full. */
async function expectSlimBarWhole(page: Page) {
  if (process.env.T40_SHOT) await page.screenshot({ path: `test-results/bar-${Date.now()}.png`, clip: { x: 0, y: 0, width: 360, height: 120 } });
  const b = await box(bar(page));
  expect(b.y).toBe(0);
  expect(b.height).toBeLessThanOrEqual(56);
  const vw = page.viewportSize()?.width ?? 0;
  for (const term of ['Time', 'Cash', 'Settlement cutoff']) {
    const value = hudValue(page, term);
    await expect(value, term).toBeVisible();
    const v = await box(value);
    // Inside the bar and the viewport, on one line, and not cut off.
    expect(v.y, term).toBeGreaterThanOrEqual(b.y);
    expect(v.y + v.height, term).toBeLessThanOrEqual(b.y + b.height);
    expect(v.x, term).toBeGreaterThanOrEqual(0);
    expect(v.x + v.width, term).toBeLessThanOrEqual(vw);
    expect(v.height, term).toBeLessThanOrEqual(24);
    // Its term-and-value group holds it without overflow, and the value is on one line.
    const clipped = await value.evaluate((el) => {
      const group = el.parentElement as HTMLElement;
      const lines = new Set([...el.getClientRects()].map((r) => Math.round(r.top)));
      return group.scrollWidth > group.clientWidth + 0.5 || lines.size !== 1;
    });
    expect(clipped, term).toBe(false);
  }
  // The values are not under the pause control.
  const pause = await box(page.getByRole('region', { name: 'Status' }).getByRole('button', { name: 'Pause' }));
  expect(pause.width).toBeGreaterThanOrEqual(44);
  expect(pause.height).toBeGreaterThanOrEqual(44);
  for (const term of ['Time', 'Cash', 'Settlement cutoff']) expect((await box(hudValue(page, term))).x, term).toBeGreaterThanOrEqual(pause.x + pause.width);
}

for (const view of ['2d', '3d'] as const) {
  test.describe(`in the ${view === '2d' ? '2D desk' : '3D view'}`, () => {
    test('the viewport alone picks the layout: compact under 800 wide or 500 tall (R84)', async ({ page }) => {
      await startNew(page, view);
      const html = page.locator('html');
      for (const [width, height, layout] of [
        [799, 900, 'compact'],
        [800, 900, 'full'],
        [1000, 499, 'compact'],
        [1000, 500, 'full'],
        [360, 640, 'compact'],
      ] as const) {
        await page.setViewportSize({ width, height });
        await expect(html, `${width}×${height}`).toHaveAttribute('data-layout', layout);
        await expect(statusToggle(page), `${width}×${height}`).toBeVisible({ visible: layout === 'compact' });
      }
    });

    test('a switch to the full layout and back keeps the full status as the player left it, and taps in the full layout act at once (R84, R88)', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 664 });
      await startNew(page, view);
      await expandStatus(page);
      await page.setViewportSize({ width: 1000, height: 800 });
      await expect(page.locator('html')).toHaveAttribute('data-layout', 'full');
      await expect(statusToggle(page)).toBeHidden();
      await expect(hudValue(page, 'Collateral')).toBeVisible();
      if (view === '2d') {
        // Nothing is expanded over the full layout, so a tap on a station's Open opens it.
        await page.getByRole('button', { name: 'Open Ledger' }).click();
        await expect(page.getByRole('region', { name: 'Ledger' })).toBeVisible();
        await page.getByRole('button', { name: 'Close Ledger' }).click();
      }
      await page.setViewportSize({ width: 390, height: 664 });
      await expect(statusToggle(page)).toHaveAttribute('aria-expanded', 'true');
      await expect(hudValue(page, 'Collateral')).toBeVisible();
      await collapseStatus(page);
      await expect(hudValue(page, 'Collateral')).toHaveCount(0);
    });

    for (const cash of [-9_999_999_999, 9_999_999_999]) {
      test(`at 360 px the bar shows day 999 and ${cash < 0 ? 'negative' : 'positive'} eight-digit cash unclipped, at most 56 px tall (R84)`, async ({ page }) => {
        const errors = watchErrors(page);
        await page.setViewportSize({ width: 360, height: 640 });
        await startFromCode(page, view, 999, cash);
        await expect(hudValue(page, 'Time')).toHaveText(/^Day 999 · \d\d:\d\d$/);
        await expect(hudValue(page, 'Cash')).toHaveText(cash < 0 ? '−£99,999,999.99' : '£99,999,999.99');
        await expect(hudValue(page, 'Settlement cutoff')).toHaveText(/^17:00 \(in \dh \d\dm\)$/);
        // Collateral is short in this game, so the warning mark is on the bar as well.
        await expect(hudValue(page, 'Warning')).toHaveText('Collateral');
        await expectSlimBarWhole(page);
        // The widest label the mark can carry still fits: the figure with the longest name.
        await page.evaluate(() => {
          const mark = document.getElementById('status-warning');
          if (mark !== null) mark.textContent = 'Chargeback ratio';
        });
        await expectSlimBarWhole(page);
        expect(errors).toEqual([]);
      });
    }

    test('a tap on the bar expands the full status over the view; a second tap folds it (R17, R84)', async ({ page }) => {
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 390, height: 664 });
      await startNew(page, view);
      const toggle = statusToggle(page);
      // Starts collapsed: the slim bar's figures show, the rest are folded away.
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await expect(hudValue(page, 'Time')).toBeVisible();
      await expect(hudValue(page, 'Collateral')).toHaveCount(0);
      // A tap on the values, not only on the chevron, expands it.
      const cash = await box(hudValue(page, 'Cash'));
      await page.mouse.click(cash.x + cash.width / 2, cash.y + cash.height / 2);
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      for (const term of ['Next deadline', 'Reserves held', 'Collateral', 'Chargeback ratio', 'Sponsor bank thresholds']) await expect(hudValue(page, term), term).toBeVisible();
      // The bar's own three stay in view above it, and the bar is no taller.
      await expect(hudValue(page, 'Time')).toBeVisible();
      expect((await box(bar(page))).height).toBeLessThanOrEqual(56);
      // Drawn over what lies beneath: the full status is the topmost thing at its centre.
      const full = page.locator('#full-status');
      const f = await box(full);
      expect(f.y).toBeGreaterThanOrEqual(55);
      const top = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('#full-status') !== null, [f.x + f.width / 2, f.y + Math.min(f.height / 2, 40)]);
      expect(top).toBe(true);
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await expect(hudValue(page, 'Collateral')).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('a tap outside the expanded status folds it away and does nothing else (R84)', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 664 });
      await startNew(page, view);
      if (view === '2d') {
        // On the 2D desk the tap lands on a station's Open button, low in the view below the full
        // status, where a tap would open it were the status folded: the panel stays shut.
        const openSettlement = page.getByRole('button', { name: 'Open Settlement' });
        await openSettlement.evaluate((el) => el.scrollIntoView({ block: 'end' }));
        await expandStatus(page);
        const target = await box(openSettlement);
        const [x, y] = [target.x + target.width / 2, target.y + target.height / 2];
        expect(await page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.closest('button')?.getAttribute('aria-label'), [x, y])).toBe('Open Settlement');
        await page.mouse.click(x, y);
        await expect(statusToggle(page)).toHaveAttribute('aria-expanded', 'false');
        await expect(openSettlement).toHaveAttribute('aria-expanded', 'false');
        await expect(page.getByRole('region', { name: 'Settlement' })).toHaveCount(0);
        // The next tap does what it says.
        await openSettlement.click();
        await expect(page.getByRole('region', { name: 'Settlement' })).toBeVisible();
      } else {
        await expandStatus(page);
        // In 3D the tap lands on the view: the pointer is not captured and no panel opens.
        // A point where the view itself is the topmost thing, so the tap really reaches the canvas.
        const at = await page.evaluate(() => {
          for (let y = innerHeight - 30; y > 60; y -= 20) for (let x = 20; x < innerWidth; x += 20) if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') return [x, y];
          return null;
        });
        expect(at).not.toBeNull();
        await page.mouse.click(at?.[0] ?? 0, at?.[1] ?? 0);
        await expect(statusToggle(page)).toHaveAttribute('aria-expanded', 'false');
        // A click on the view captures the pointer where the browser can (it takes a moment), so wait before checking.
        await page.waitForTimeout(750);
        expect(await page.evaluate(() => document.pointerLockElement ?? null)).toBeNull();
        await expect(page.locator('.panel:not([hidden])')).toHaveCount(0);
      }
    });

    test('the bar stays fixed on the top edge above an open panel and as the page scrolls (R84)', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 664 });
      await startNew(page, view);
      await page.getByRole('button', { name: 'Open Ledger' }).click();
      await expect(page.getByRole('region', { name: 'Ledger' })).toBeVisible();
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
        document.querySelector('main')?.scrollTo(0, 100_000);
      });
      const b = await box(bar(page));
      expect(b.y).toBe(0);
      // Topmost at the middle of the bar's values: nothing is drawn over it.
      const t = await box(hudValue(page, 'Time'));
      const over = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('.slim-bar') !== null, [t.x + t.width / 2, t.y + t.height / 2]);
      expect(over).toBe(true);
      await expect(hudValue(page, 'Cash')).toBeVisible();
    });

    test('the status starts collapsed when a game is continued, and whether it was expanded is not saved (R84)', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 664 });
      await startNew(page, view);
      await expandStatus(page);
      const stored = await page.evaluate(() => Object.keys(localStorage).map((k) => `${k}=${localStorage.getItem(k) ?? ''}`).join('\n'));
      expect(stored).not.toMatch(/expand/i);
      await page.getByRole('region', { name: 'Status' }).getByRole('button', { name: 'Pause' }).click();
      await page.getByRole('dialog', { name: 'Paused' }).getByRole('button', { name: 'Resume' }).click();
      await page.reload();
      await page.getByRole('button', { name: 'Continue' }).click();
      await expect(statusToggle(page)).toHaveAttribute('aria-expanded', 'false');
      await expect(hudValue(page, 'Collateral')).toHaveCount(0);
    });

    test('a folded figure in warning marks the bar with its name, not colour alone, and the mark goes with the warning (R87)', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 664 });
      await startNew(page, view);
      const status = page.getByRole('region', { name: 'Status' });
      const mark = hudValue(page, 'Warning');
      // Collateral required is above collateral held until the first settlement takes it from cash.
      await expect(mark).toHaveText('Collateral');
      await expect(mark).toBeVisible();
      const toggle = statusToggle(page);
      await expect(toggle).toHaveAccessibleDescription('Collateral');
      expect((await box(bar(page))).height).toBeLessThanOrEqual(56);
      // Not colour alone: a drawn sign and a border as well as its words.
      const look = await mark.evaluate((el) => {
        const s = getComputedStyle(el);
        return { sign: getComputedStyle(el, '::before').content, border: s.borderTopStyle };
      });
      expect(look.sign).toContain('⚠');
      expect(look.border).toBe('solid');
      // While the full status is expanded the figure itself shows, so the mark is not drawn.
      await expandStatus(page);
      await expect(mark).toHaveCount(0);
      await expect(hudValue(page, 'Collateral')).toHaveText(/£0\.00 held/);
      await collapseStatus(page);
      await expect(mark).toBeVisible();
      // Settlement takes the collateral, so the warning and its mark go.
      await page.getByRole('button', { name: 'Open Settlement' }).click();
      await page.getByRole('region', { name: 'Settlement' }).getByRole('button', { name: 'Run settlement' }).click();
      await expect(mark).toHaveCount(0);
      await expect(toggle).toHaveAccessibleDescription('');
      await expect(status).toBeVisible();
    });
  });
}

test('in the full layout every figure shows at once, with no expand control or warning mark (R17)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await startNew(page, '2d');
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'full');
  for (const term of ['Time', 'Settlement cutoff', 'Next deadline', 'Cash', 'Reserves held', 'Collateral', 'Chargeback ratio', 'Sponsor bank thresholds']) await expect(hudValue(page, term), term).toBeVisible();
  await expect(statusToggle(page)).toBeHidden();
  await expect(hudValue(page, 'Warning')).toHaveCount(0);
});

test('the company name is in the pause menu, as text, and not on the bar (R84)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await open(page, '2d');
  await page.getByLabel('Company name (optional)').fill('<b>Garage</b> Pay');
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await expect(page.getByRole('region', { name: 'Status' }).getByText('Garage', { exact: false })).toHaveCount(0);
  await page.getByRole('button', { name: 'Pause' }).click();
  const menu = page.getByRole('dialog', { name: 'Paused' });
  await expect(menu.locator('.company')).toHaveText('<b>Garage</b> Pay');
  await expect(menu.locator('.company b')).toHaveCount(0);
});
