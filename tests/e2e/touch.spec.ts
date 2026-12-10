// Touch controls for the 3D garage on phones (R6, R7), in portrait and in landscape: an on-screen
// stick walks, a drag anywhere else on the view looks, and a tap on a station goes there and opens
// its panel. Phones get the compact layout (R85, R86): the station list waits behind the Stations
// control, so the tests open it first; a drag in the clear area looks, and the stick there is
// uncovered and topmost at its centre. Every touch target is at least 44 × 44 CSS px and nothing asks the player to rotate
// the device. Driven as a player drives it, through accessible roles and labels and real touches:
// CDP touch events in Chromium (Pixel 7), and touch pointer events in WebKit (iPhone 13), whose
// Playwright build has no API for a touch that moves. No test hooks in the page (R78).
import { existsSync } from 'node:fs';
import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test';
import { hudValue } from '../app/hud-locator.ts';
import { WALK_SPEED } from '../../src/view3d/camera.ts';
import { GLIDE_MS } from '../../src/view3d/travel.ts';
import { openFromList, stationsControl } from '../app/stations.ts';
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

// Touch controls are the phone profiles'; the desktop's keyboard and mouse are in desktop-3d.spec.ts.
test.skip(({ isMobile }) => !isMobile, 'touch controls: phones (R6)');

const PREVIEW = '/off/play/';
const FREE = 'Drag to look around and walk with the stick, or tap a station to go to it.';
const inView = (name: string) => `${name}: tap it to open it.`;
const isOpen = (name: string) => `${name} is open. Close it, or tap the view, to walk again.`;

type Orientation = 'portrait' | 'landscape';
const ORIENTATIONS: readonly Orientation[] = ['portrait', 'landscape'];

// Playwright's WebKit screenshots inject a stylesheet of their own, which the page's CSP refuses
// (R77). That one message is the test tool's, and only while a screenshot is being taken.
const SCREENSHOT_CSP = "Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline' does not appear in the style-src directive of the Content Security Policy.";
const shooting = new WeakMap<Page, boolean>();

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    if (shooting.get(page) === true && m.text() === SCREENSHOT_CSP) return;
    errors.push(m.text());
  });
  return errors;
}

async function screenshot(page: Page, take: () => Promise<Buffer>): Promise<Buffer> {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  shooting.set(page, true);
  try {
    const image = await take();
    // A round trip, so the screenshot's console messages have arrived before the flag drops.
    await page.evaluate(() => new Promise((r) => setTimeout(r, 50)));
    return image;
  } finally {
    shooting.set(page, false);
  }
}

const prompt = (page: Page) => page.getByRole('status', { name: 'Garage' });
const view = (page: Page) => page.getByRole('img', { name: 'The garage, seen in first person' });
const stick = (page: Page) => page.getByRole('group', { name: 'Walk stick' });

async function orient(page: Page, o: Orientation) {
  const vp = page.viewportSize();
  if (vp === null) throw new Error('no viewport');
  const long = Math.max(vp.width, vp.height);
  const short = Math.min(vp.width, vp.height);
  await page.setViewportSize(o === 'portrait' ? { width: short, height: long } : { width: long, height: short });
}

/** Starts a new game; with `tutorial: 'waiting'` its first prompt is left waiting, unopened, in the notice slot. */
async function start(page: Page, o: Orientation, tutorial: 'skipped' | 'waiting' = 'skipped') {
  await orient(page, o);
  await page.goto(PREVIEW);
  await page.getByRole('button', { name: 'Start' }).tap();
  if (tutorial === 'skipped') await skipTutorial(page, 'tap');
  else await expect(page.getByRole('button', { name: 'Open notice: Your first day' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Status' })).toBeVisible();
  await expect(view(page)).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-scene', '3d');
  if (tutorial === 'skipped') await expect(prompt(page)).toHaveText(FREE);
  await expect(stick(page)).toBeVisible();
}

/** Fingers on the screen: real touch events through CDP in Chromium, touch pointer events in WebKit. */
interface Fingers {
  down(id: number, x: number, y: number): Promise<void>;
  move(id: number, x: number, y: number): Promise<void>;
  up(id: number): Promise<void>;
}

async function fingers(page: Page, browserName: string): Promise<Fingers> {
  if (browserName === 'chromium') {
    const cdp: CDPSession = await page.context().newCDPSession(page);
    const points = new Map<number, { x: number; y: number }>();
    const send = (type: string) =>
      cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: [...points].map(([id, p]) => ({ id, x: p.x, y: p.y })) });
    return {
      async down(id, x, y) {
        points.set(id, { x, y });
        await send('touchStart');
      },
      async move(id, x, y) {
        points.set(id, { x, y });
        await send('touchMove');
      },
      async up(id) {
        points.delete(id);
        await send('touchEnd');
      },
    };
  }
  const at = new Map<number, { x: number; y: number }>();
  const fire = (type: string, id: number, x: number, y: number) =>
    page.evaluate(
      ({ type, id, x, y }) => {
        const w = window as unknown as { __fingerTargets?: Map<number, Element> };
        const targets = (w.__fingerTargets ??= new Map());
        const target = type === 'pointerdown' ? document.elementFromPoint(x, y) : targets.get(id);
        if (target === null || target === undefined) return;
        if (type === 'pointerdown') targets.set(id, target);
        if (type === 'pointerup') targets.delete(id);
        target.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: x, clientY: y, bubbles: true, cancelable: true, buttons: type === 'pointerup' ? 0 : 1 }));
      },
      { type, id, x, y },
    );
  return {
    async down(id, x, y) {
      at.set(id, { x, y });
      await fire('pointerdown', id, x, y);
    },
    async move(id, x, y) {
      at.set(id, { x, y });
      await fire('pointermove', id, x, y);
    },
    async up(id) {
      const p = at.get(id) ?? { x: 0, y: 0 };
      at.delete(id);
      await fire('pointerup', id, p.x, p.y);
    },
  };
}

async function centre(locator: Locator) {
  const box = await locator.boundingBox();
  if (box === null) throw new Error(`no box for ${String(locator)}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/**
 * More pushes than any walk in the garage needs: one push walks at least one frame, about 3 cm at
 * 60 fps, and the longest walk here is under 3 m.
 */
const MAX_PUSHES = 400;

/**
 * Pushes the stick `dx, dy` px from its centre in short pushes until the prompt says `text`. The
 * prompt is read between pushes, with the stick let go and the player standing still.
 *
 * A push is measured in frames, not wall time: the stick is held across the next animation frame
 * (the game's frame runs before the test's in it, so it sees the stick held) and let go. The game
 * walks each frame by its length, capped at 100 ms, so one push walks at most 0.18 m (0.36 m if a
 * second frame slips in before the stick is let go), at any frame rate. A push timed in wall time
 * walked half a metre or more on a loaded machine (frames there are slow, software-rendered), far
 * enough to cross a narrow stretch where a station is in view between two reads and walk on into
 * the wall, where the prompt never changes. For the same reason the budget is a count of pushes,
 * not a wall-clock limit that a slow machine uses up first.
 */
async function walkUntil(page: Page, f: Fingers, dx: number, dy: number, text: string) {
  const c = await centre(stick(page));
  const frame = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(r)));
  for (let push = 0; push < MAX_PUSHES && (await prompt(page).textContent()) !== text; push++) {
    // Down on the centre, in the dead zone, so nothing walks until the thumb is pushed out.
    await f.down(9, c.x, c.y);
    try {
      await f.move(9, c.x + dx, c.y + dy);
      await frame();
    } finally {
      await f.up(9);
    }
    // A frame with the stick let go, so the player stands still when the prompt is read.
    await frame();
  }
  await expect(prompt(page)).toHaveText(text, { timeout: 1 });
}

/**
 * Holds the stick fully pushed `dx, dy` px until the player has walked at least `metres`, counted
 * from the page's own frame times as the game counts them: each frame walks its length, which the
 * game caps at 100 ms. Counting each at no more than 50 ms means the player walked at least this far
 * at any frame rate, even if the game's cap is lowered. The first frame of the push is not
 * counted either, for its length began before the thumb went down.
 */
async function walkFor(page: Page, f: Fingers, dx: number, dy: number, metres: number) {
  const c = await centre(stick(page));
  const ms = (metres / WALK_SPEED) * 1000;
  await f.down(9, c.x, c.y);
  try {
    await f.move(9, c.x + dx, c.y + dy);
    await page.evaluate(
      (ms) =>
        new Promise<void>((resolve) => {
          let last: number | null = null;
          let walked = 0;
          const tick = (now: number) => {
            if (last !== null) walked += Math.min(50, now - last);
            last = now;
            if (walked >= ms) resolve();
            else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
      ms,
    );
  } finally {
    await f.up(9);
  }
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(r)));
}

/** Points on the view that a finger reaches: the canvas is what is under them, not the HUD or the stick. */
async function openViewPoints(page: Page): Promise<{ x: number; y: number }[]> {
  return page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    const out: { x: number; y: number }[] = [];
    const step = 24;
    for (let y = step / 2; y < window.innerHeight; y += step) {
      for (let x = step / 2; x < window.innerWidth; x += step) {
        if (document.elementFromPoint(x, y) === canvas) out.push({ x, y });
      }
    }
    // Nearest the middle of the screen first: where a player looks.
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    return out.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
  });
}

async function tap(f: Fingers, x: number, y: number) {
  await f.down(1, x, y);
  await f.up(1);
}

/** A drag on the view from (x, y) by (dx, dy), in a few moves. */
async function drag(f: Fingers, x: number, y: number, dx: number, dy: number) {
  await f.down(1, x, y);
  for (let i = 1; i <= 5; i++) await f.move(1, x + (dx * i) / 5, y + (dy * i) / 5);
  await f.up(1);
}

async function shot(target: Locator): Promise<Buffer> {
  return screenshot(target.page(), () => target.screenshot());
}

/** The view around one open point only, so the ticking HUD clock is not in the picture. */
async function viewShot(page: Page, p: { x: number; y: number }): Promise<Buffer> {
  return screenshot(page, () => page.screenshot({ clip: { x: p.x - 12, y: p.y - 12, width: 24, height: 24 } }));
}

const PANELS = ['Authorisation queue', 'Disputes', 'Settlement'];
const lockedElement = (page: Page) => page.evaluate(() => document.pointerLockElement ?? null);

/** Taps the view, nearest the middle first, until a tap lands on the station named and opens it. */
async function tapStation(page: Page, f: Fingers, name: string): Promise<{ x: number; y: number }> {
  const panel = page.getByRole('region', { name, exact: true });
  for (const p of await openViewPoints(page)) {
    await tap(f, p.x, p.y);
    if (await panel.isVisible()) return p;
    // A tap that landed on another station's desk opened that one: close it and tap on.
    for (const other of PANELS) {
      const close = page.getByRole('button', { name: `Close ${other}` });
      if (await close.isVisible()) await close.tap();
    }
  }
  throw new Error(`no tap on the view opened ${name}`);
}

for (const o of ORIENTATIONS) {
  test.describe(`${o} (R6)`, () => {
    test(`shows a stick that walks, with no keys and no prompt to rotate`, async ({ page, browserName }) => {
      test.setTimeout(90_000);
      const errors = watchErrors(page);
      await start(page, o);
      const f = await fingers(page, browserName);
      // The player starts by the roller door, out of reach of the queue ahead: push the stick up.
      await walkUntil(page, f, 0, -60, inView('Authorisation queue'));
      // Pulled back, they walk back out of reach.
      await walkUntil(page, f, 0, 60, FREE);
      await walkUntil(page, f, 0, -60, inView('Authorisation queue'));
      // Further in, nearer the back wall, the queue still in view. Just inside its reach, the stretch
      // of the back wall it is in view from can be a few centimetres wide, too narrow for a fair walk
      // back to it; half a metre further in, it is metres wide.
      await walkFor(page, f, 0, -60, 0.5);
      await expect(prompt(page)).toHaveText(inView('Authorisation queue'));
      // Pushed right along the back wall, Disputes comes into view; pushed left, the queue again.
      await walkUntil(page, f, 60, 0, inView('Disputes'));
      await walkUntil(page, f, -60, 0, inView('Authorisation queue'));
      // Let go, the player stands still; pushed again and let go, they had walked.
      const [p] = await openViewPoints(page);
      const still = await viewShot(page, p);
      await page.waitForTimeout(500);
      expect((await viewShot(page, p)).equals(still)).toBe(true);
      await walkUntil(page, f, 0, 60, FREE);
      expect((await viewShot(page, p)).equals(still)).toBe(false);
      await expect(page.locator('body')).not.toContainText(/rotate|turn your (phone|device)/i);
      expect(errors).toEqual([]);
    });

    test(`looks around by dragging anywhere off the stick, while the stick walks`, async ({ page, browserName }) => {
      test.setTimeout(90_000);
      const errors = watchErrors(page);
      await start(page, o);
      const f = await fingers(page, browserName);
      await walkUntil(page, f, 0, -60, inView('Authorisation queue'));
      const points = await openViewPoints(page);
      expect(points.length).toBeGreaterThan(0);
      const from = points[0];
      // A drag sideways turns the view away from the queue, and a drag back brings it into view again.
      const before = await shot(view(page));
      await drag(f, from.x, from.y, 120, 0);
      await expect(prompt(page)).toHaveText(FREE);
      expect((await shot(view(page))).equals(before)).toBe(false);
      await drag(f, from.x + 120, from.y, -120, 0);
      await expect(prompt(page)).toHaveText(inView('Authorisation queue'));
      // A drag does not open the station it ends on, and does not capture a pointer.
      await expect(page.getByRole('region', { name: 'Authorisation queue' })).toBeHidden();
      expect(await lockedElement(page)).toBeNull();
      // Two thumbs: one holds the stick back while the other drags; the player both walks and turns.
      const c = await centre(stick(page));
      const turned = await shot(view(page));
      await f.down(9, c.x, c.y);
      await f.move(9, c.x, c.y + 60);
      await drag(f, from.x, from.y, 60, 0);
      await expect(prompt(page)).toHaveText(FREE, { timeout: 15_000 });
      await f.up(9);
      expect((await shot(view(page))).equals(turned)).toBe(false);
      expect(errors).toEqual([]);
    });

    test(`a tap on a station goes there and opens it; the stick is put away until it closes (R7)`, async ({ page, browserName }) => {
      const errors = watchErrors(page);
      await start(page, o);
      const f = await fingers(page, browserName);
      // From the roller door, out of reach: a tap on the queue's desk goes there and opens it.
      await tapStation(page, f, 'Authorisation queue');
      await expect(prompt(page)).toHaveText(isOpen('Authorisation queue'));
      await expect(stick(page)).toBeHidden();
      expect(await lockedElement(page)).toBeNull();
      await page.getByRole('button', { name: 'Close Authorisation queue' }).tap();
      await expect(stick(page)).toBeVisible();
      // The player stands at the queue, looking at it.
      await expect(prompt(page)).toHaveText(inView('Authorisation queue'));
      // The station list still works by tap, and takes the player there too.
      await openFromList(page, 'Disputes', 'tap');
      await expect(page.getByRole('region', { name: 'Disputes' })).toBeVisible();
      await expect(stick(page)).toBeHidden();
      await page.getByRole('button', { name: 'Close Disputes' }).tap();
      await expect(prompt(page)).toHaveText(inView('Disputes'));
      // Looking up at the roof, a tap on bare garage opens nothing and captures no pointer. Looking
      // waits for the glide to the station to end, as it does with the mouse.
      await page.waitForTimeout(GLIDE_MS + 200);
      const [p] = await openViewPoints(page);
      await drag(f, p.x, p.y, 0, -150);
      await expect(prompt(page)).toHaveText(FREE);
      for (const q of (await openViewPoints(page)).slice(0, 5)) await tap(f, q.x, q.y);
      for (const name of PANELS) await expect(page.getByRole('region', { name, exact: true })).toHaveCount(0);
      await expect(prompt(page)).toHaveText(FREE);
      expect(await lockedElement(page)).toBeNull();
      expect(errors).toEqual([]);
    });

    for (const tutorial of ['skipped', 'waiting'] as const) {
    test(`a drag in the clear area looks around, and the stick beside it is uncovered and walks, with the tutorial ${tutorial} (R85)`, async ({ page, browserName }) => {
      test.setTimeout(90_000);
      const errors = watchErrors(page);
      await start(page, o, tutorial);
      const f = await fingers(page, browserName);
      const vp = page.viewportSize()!;
      // A point in the clear area, off the crosshair: the view is what a finger there touches.
      const p = { x: Math.round(vp.width * 0.4), y: Math.round(vp.height * 0.4) };
      expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y) === document.querySelector('canvas'), p)).toBe(true);
      const before = await shot(view(page));
      await drag(f, p.x, p.y, 100, 0);
      expect((await shot(view(page))).equals(before)).toBe(false);
      // A drag opens nothing and captures no pointer.
      for (const name of PANELS) await expect(page.getByRole('region', { name, exact: true })).toHaveCount(0);
      expect(await lockedElement(page)).toBeNull();
      // The stick is the topmost element at its centre, outside the clear area, and walks.
      const c = await centre(stick(page));
      expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('.stick') !== null, c)).toBe(true);
      const box = (await stick(page).boundingBox())!;
      const outside = box.y >= (3 * vp.height) / 4 || box.x >= (3 * vp.width) / 4;
      expect(outside, `stick at ${box.x},${box.y} ${box.width}×${box.height} in ${vp.width}×${vp.height}`).toBe(true);
      // Turned back the way they faced, the stick walks them up to the queue.
      await drag(f, p.x + 100, p.y, -100, 0);
      if (tutorial === 'skipped') await walkUntil(page, f, 0, -60, inView('Authorisation queue'));
      else {
        // The prompt waits with the walking prompt put away, so the walk shows in the view itself.
        const still = await shot(view(page));
        const b = await centre(stick(page));
        await f.down(2, b.x, b.y);
        await f.move(2, b.x, b.y - 60);
        await page.waitForTimeout(600);
        await f.up(2);
        expect((await shot(view(page))).equals(still)).toBe(false);
        // The waiting prompt still holds game time (R16), and nothing opened itself.
        await expect(hudValue(page, 'Time')).toHaveText('Day 1 · 09:00');
        await expect(page.getByRole('button', { name: 'Open notice: Your first day' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Skip tutorial' })).toBeHidden();
      }
      expect(errors).toEqual([]);
    });
    }

    test(`every touch target is at least 44 × 44 CSS px, with each panel open or none`, async ({ page }) => {
      test.setTimeout(90_000);
      const errors = watchErrors(page);
      await start(page, o);
      await expectTargets(page, 'no panel');
      // The queue's payments arrive over the first minutes of the day.
      await openFromList(page, 'Authorisation queue', 'tap');
      await expect(page.getByRole('region', { name: 'Authorisation queue' }).getByRole('article').first()).toBeVisible({ timeout: 40_000 });
      await expectTargets(page, 'Authorisation queue');
      for (const [previous, name] of [['Authorisation queue', 'Disputes'], ['Disputes', 'Settlement'], ['Settlement', 'Merchants']]) {
        // Each sheet closes with one tap on its own Close, and the Stations control is in reach again.
        await page.getByRole('button', { name: `Close ${previous}`, exact: true }).tap();
        await openFromList(page, name, 'tap');
        await expectTargets(page, name);
      }
      await page.getByRole('button', { name: 'Pause' }).tap();
      await expectTargets(page, 'pause menu');
      await page.getByRole('button', { name: 'Settings' }).tap();
      await expectTargets(page, 'settings');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      expect(errors).toEqual([]);
    });
  });
}

test('turning the phone mid-game keeps playing in both orientations, with no prompt to rotate (R6)', async ({ page, browserName }) => {
  test.setTimeout(90_000);
  const errors = watchErrors(page);
  await start(page, 'portrait');
  const f = await fingers(page, browserName);
  await walkUntil(page, f, 0, -60, inView('Authorisation queue'));
  const clock = hudValue(page, 'Time');
  for (const o of ['landscape', 'portrait', 'landscape'] as const) {
    const before = await clock.textContent();
    await orient(page, o);
    // Same game, same place: the clock runs on from where it was and the queue is still in view.
    await expect(clock).not.toHaveText(before ?? '', { timeout: 5000 });
    await expect(clock).not.toHaveText('Day 1 · 09:00');
    await expect(prompt(page)).toHaveText(inView('Authorisation queue'));
    await expect(stick(page)).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/rotate|turn your (phone|device)/i);
    // The stick and the Stations control do not overlap, so neither covers the other's controls.
    await expectApart(stick(page), stationsControl(page));
    await expectApart(stick(page), page.getByRole('button', { name: 'Pause' }));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  expect(errors).toEqual([]);
});

async function expectApart(a: Locator, b: Locator) {
  // Where the player would reach it: a control scrolled out of the column is clipped, not drawn.
  await b.scrollIntoViewIfNeeded();
  const p = await a.boundingBox();
  const q = await b.boundingBox();
  expect(p).not.toBeNull();
  expect(q).not.toBeNull();
  const overlap = p!.x < q!.x + q!.width && q!.x < p!.x + p!.width && p!.y < q!.y + q!.height && q!.y < p!.y + p!.height;
  expect(overlap, `${String(a)} overlaps ${String(b)}`).toBe(false);
}

/** Every visible control: its box (a checkbox's or radio's is its label) is at least 44 × 44. */
async function expectTargets(page: Page, where: string) {
  const small = await page.evaluate(() => {
    const out: string[] = [];
    const controls = document.querySelectorAll('button, a[href], input, select, textarea, summary, [role="button"], [role="group"][aria-label="Walk stick"]');
    for (const el of controls) {
      const input = el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio');
      const target = input ? (el.closest('label') ?? el) : el;
      const box = target.getBoundingClientRect();
      const style = getComputedStyle(target);
      if (box.width === 0 || box.height === 0 || style.visibility === 'hidden') continue;
      if (box.width < 44 || box.height < 44) out.push(`${target.tagName} "${(target.textContent ?? '').trim().slice(0, 40)}" ${box.width.toFixed(1)}×${box.height.toFixed(1)}`);
    }
    return out;
  });
  expect(small, `targets under 44 × 44 with ${where}`).toEqual([]);
}
