// Viewport changes during play (R88, P16), on desktop, Pixel 7 and the iPhone profile, in the 3D view
// and the 2D desk. A rotation, a window resize across the compact limits (R84), and the browser's
// toolbar or on-screen keyboard taking part of the visual viewport each switch the layout (or keep
// it) without pausing or changing the game: no pause menu, the clock runs on, cash and the queue are
// as they were. A station panel that was open stays open, scrolled to the same payment, with keyboard
// focus on the same control. The game comes in by save code, with payments already waiting, as a
// player would carry one across; nothing in the game is driven by a test hook (R78).
import { expect, test, type Page } from '@playwright/test';
import { PARAMS } from '../../src/params/params.ts';
import { exportCode } from '../../src/save/code.ts';
import { tick } from '../../src/sim/core.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { createInitialState } from '../../src/sim/state.ts';
import { hudValue } from '../app/hud-locator.ts';
import { openFromList } from '../app/stations.ts';
import { CHROMIUM_3D_LAUNCH } from '../ui/sheets-check.ts';

test.use({
  launchOptions: [async ({ browserName }: { browserName: string }, use: (v: object) => Promise<void>) => use(browserName === 'chromium' ? CHROMIUM_3D_LAUNCH : {}), { scope: 'worker' }] as never,
});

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
type Size = { width: number; height: number };

/** Day 1 at about 10:00, with several payments waiting in the authorisation queue. */
async function busyCode(): Promise<{ code: string; waiting: number }> {
  const state = tick(createInitialState(4288, PARAMS), 60_000, PARAMS).state;
  return { code: await exportCode(state), waiting: authorisationQueue(state).length };
}

async function startFromCode(page: Page, view: View, code: string) {
  await page.goto(PREVIEW);
  await page.evaluate((desk2d) => {
    localStorage.clear();
    localStorage.setItem('float.founder.settings', JSON.stringify({ version: 1, desk2d, reducedMotion: false, fov: 75, quality: 'auto', sound: false }));
  }, view === '2d');
  await page.reload();
  await page.getByText('Have a save code? Load it').click();
  await page.getByLabel('Paste a save code').fill(code);
  await page.getByRole('button', { name: 'Load save code' }).click();
  await expect(page.getByRole('region', { name: 'Status' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-view', view);
}

/**
 * The sizes a player passes through: on a phone, its own portrait and landscape, a width across the
 * full limit (a tablet or a desktop window) and back; on desktop, a narrow window, a full one, a
 * short one and full again.
 */
function journey(own: Size, mobile: boolean): Size[] {
  if (!mobile) return [{ width: 700, height: 820 }, { width: 1280, height: 800 }, { width: 960, height: 460 }, { width: 1280, height: 800 }, { width: 700, height: 820 }];
  const long = Math.max(own.width, own.height);
  const short = Math.min(own.width, own.height);
  return [{ width: short, height: long }, { width: long, height: short }, { width: short, height: long }, { width: 1024, height: 768 }, { width: long, height: short }, { width: short, height: long }];
}

const layoutOf = (s: Size) => (s.width < 800 || s.height < 500 ? 'compact' : 'full');

/**
 * Where the open panel is scrolled to: the payment whose card is at the top of what the player
 * sees of the panel, the visible part of the panel (below the slim bar, inside its scroll container
 * and the viewport), and the panel's or page's scroll offset.
 */
function readScroll(page: Page) {
  return page.evaluate(() => {
    const panel = document.querySelector('.panel:not([hidden])') as HTMLElement | null;
    if (panel === null) return null;
    const scroller = (() => {
      for (let el: HTMLElement | null = panel; el !== null; el = el.parentElement) {
        const s = getComputedStyle(el);
        if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight) return el;
      }
      return document.scrollingElement as HTMLElement;
    })();
    const p = panel.getBoundingClientRect();
    const c = scroller === document.scrollingElement ? { top: 0, bottom: innerHeight } : scroller.getBoundingClientRect();
    const bar = document.querySelector('.slim-bar')?.getBoundingClientRect();
    const barBottom = bar !== undefined && bar.height > 0 && document.documentElement.dataset.layout === 'compact' ? bar.bottom : 0;
    const top = Math.max(p.top, c.top, barBottom, 0);
    const bottom = Math.min(p.bottom, c.bottom, innerHeight);
    const cards = [...panel.querySelectorAll('article')];
    const atTop = cards.find((a) => a.getBoundingClientRect().bottom > top + 1);
    const inView = (el: Element) => {
      const r = el.getBoundingClientRect();
      return r.bottom > top + 1 && r.top < bottom - 1;
    };
    const focused = document.activeElement;
    return {
      panel: panel.getAttribute('aria-label') ?? panel.querySelector('h2')?.textContent ?? '',
      atTop: atTop?.getAttribute('aria-label') ?? '',
      atTopIndex: atTop === undefined ? -1 : cards.indexOf(atTop),
      scrollTop: Math.round(scroller.scrollTop),
      focusedIn: focused !== null && panel.contains(focused),
      focusedDrawn: focused !== null && focused.getClientRects().length > 0,
      focusedInView: focused !== null && inView(focused),
      sameFocus: focused === (window as unknown as { __r88Focus?: Element }).__r88Focus,
    };
  });
}

for (const view of ['3d', '2d'] as const) {
  test(`in the ${view === '3d' ? '3D view' : '2D desk'}, rotating and resizing across the limits keeps the game running and the open panel open, scrolled and focused where it was (R84, R88, P16)`, async ({ page, isMobile }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    const own = page.viewportSize()!;
    const sizes = journey(own, isMobile);
    await page.setViewportSize(sizes[0]);
    const { code, waiting } = await busyCode();
    expect(waiting).toBeGreaterThanOrEqual(4);
    await startFromCode(page, view, code);
    await expect(page.locator('html')).toHaveAttribute('data-layout', layoutOf(sizes[0]));
    await openFromList(page, 'Authorisation queue');
    const queue = page.getByRole('region', { name: 'Authorisation queue' });
    const cards = queue.getByRole('article');
    await expect(cards).toHaveCount(waiting);
    // The player scrolls the third payment's Approve to the middle and puts keyboard focus on it.
    const approve = cards.nth(2).getByRole('button', { name: 'Approve' });
    const focusedCard = await cards.nth(2).getAttribute('aria-label');
    await approve.evaluate((el) => {
      el.scrollIntoView({ block: 'center' });
      (el as HTMLElement).focus({ preventScroll: true });
      (window as unknown as { __r88Focus?: Element }).__r88Focus = el;
    });
    const before = await readScroll(page);
    expect(before).toMatchObject({ panel: 'Authorisation queue', focusedIn: true, focusedInView: true, sameFocus: true });
    expect(before!.atTopIndex).toBeGreaterThanOrEqual(1);
    expect(before!.scrollTop).toBeGreaterThan(0);
    const anchor = before!.atTop;
    const cash = await hudValue(page, 'Cash').textContent();
    const failures: string[] = [];
    for (const size of sizes.slice(1)) {
      const time = await hudValue(page, 'Time').textContent();
      await page.setViewportSize(size);
      const html = page.locator('html');
      await expect(html).toHaveAttribute('data-layout', layoutOf(size));
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const where = `${size.width}×${size.height}`;
      const now = await readScroll(page);
      if (now === null) {
        failures.push(`${where}: the panel closed`);
        continue;
      }
      // The same payment at the top, unless keeping the focused control in view needed its own card there.
      if (now.atTop !== anchor && now.atTop !== focusedCard) failures.push(`${where}: scrolled to "${now.atTop}" (index ${now.atTopIndex}), was "${anchor}"`);
      if (!now.sameFocus) failures.push(`${where}: focus moved`);
      if (!now.focusedInView) failures.push(`${where}: the focused Approve is out of view`);
      // Not paused: no pause menu, and the clock runs on.
      if (await page.getByRole('dialog', { name: 'Paused' }).isVisible()) failures.push(`${where}: paused`);
      await expect(hudValue(page, 'Time'), where).not.toHaveText(time ?? '', { timeout: 5000 });
      // Not changed: cash is as it was and nothing waiting was decided.
      if ((await hudValue(page, 'Cash').textContent()) !== cash) failures.push(`${where}: cash changed`);
      if ((await cards.count()) < waiting) failures.push(`${where}: payments were decided`);
    }
    expect(failures).toEqual([]);
    // The focused control still works as the player left it: Enter approves that payment.
    await page.keyboard.press('Enter');
    await expect(queue.getByRole('article', { name: focusedCard! })).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('the toolbar or on-screen keyboard taking part of the visual viewport moves the bottom strip clear, keeps the layout, the open panel and its focus, and does not pause (R85, R88)', async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  const own = isMobile ? page.viewportSize()! : { width: 700, height: 820 };
  await page.setViewportSize(own);
  const { code } = await busyCode();
  await startFromCode(page, '3d', code);
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'compact');
  const stationsBottom = () => page.evaluate(() => document.querySelector('.stations-control')!.getBoundingClientRect().bottom);
  const restBottom = await stationsBottom();
  // The visual viewport shrinks from the bottom by 300 px and grows back, as the keyboard or a
  // toolbar does; the layout viewport stays the same, as it does on iOS.
  const keyboard = (covered: number) =>
    page.evaluate((covered) => {
      const vv = window.visualViewport!;
      const height = innerHeight - covered;
      Object.defineProperty(vv, 'height', { configurable: true, get: () => height });
      vv.dispatchEvent(new Event('resize'));
    }, covered);
  await keyboard(300);
  await expect.poll(stationsBottom).toBeCloseTo(restBottom - 300, 0);
  await keyboard(0);
  await expect.poll(stationsBottom).toBeCloseTo(restBottom, 0);
  // With a panel open and a control in it focused, the keyboard comes and goes: nothing else moves.
  await openFromList(page, 'Authorisation queue');
  const queue = page.getByRole('region', { name: 'Authorisation queue' });
  const approve = queue.getByRole('article').first().getByRole('button', { name: 'Approve' });
  await approve.focus();
  const time = await hudValue(page, 'Time').textContent();
  await keyboard(300);
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'compact');
  await expect(queue).toBeVisible();
  await expect(approve).toBeFocused();
  await expect(page.getByRole('dialog', { name: 'Paused' })).toHaveCount(0);
  await expect(hudValue(page, 'Time')).not.toHaveText(time ?? '', { timeout: 5000 });
  await keyboard(0);
  await expect(queue).toBeVisible();
  await expect(approve).toBeFocused();
  expect(errors).toEqual([]);
});
