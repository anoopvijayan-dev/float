// Motion and render quality in the 3D garage (R10, R11), in Chromium with WebGL2 on SwiftShader.
// Reduced motion, from the device or from settings, turns the glide to a station into a cut; the
// field of view setting changes the view; the render quality setting sets the canvas resolution,
// and on a device too slow for full quality the automatic setting lowers it while game time keeps
// its rate. On the reference phone profile (Lighthouse mobile: 412 × 823 at 1.75, 4x CPU slowdown)
// the median frame rate over a minute of walking is measured and held at 30 fps or more. Read the
// way a player reads it: the canvas, its size, the settings panel and the HUD
// clock, with no test hooks in the page (R78).
import { existsSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { hudValue } from '../app/hud-locator.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

const PRESET_CHROMIUM = '/opt/pw-browsers/chromium';
const PREVIEW = '/off/play/';
const FREE = 'Click the view to look around. Walk with WASD or the arrow keys, or press 1 to 5 to go to a station.';
/** Real milliseconds per game minute: a business day of 09:00 to 17:00 is 2 real minutes (R15). */
const REAL_MS_PER_GAME_MINUTE = (2 * 60 * 1000) / (8 * 60);

test.use({
  launchOptions: {
    ...(existsSync(PRESET_CHROMIUM) ? { executablePath: PRESET_CHROMIUM } : {}),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  },
});

// The keyboard drives these; the phone profiles' touch controls are covered in touch.spec.ts.
test.skip(({ isMobile }) => isMobile, 'desktop: keyboard and mouse');

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

const view = (page: Page) => page.getByRole('img', { name: 'The garage, seen in first person' });
const prompt = (page: Page) => page.getByRole('status', { name: 'Garage' });
const clock = (page: Page) => hudValue(page, 'Time');

async function start(page: Page) {
  await page.goto(PREVIEW);
  // After a reload the game played before is saved, and the title offers a new game beside Continue (R65).
  await page.getByRole('button', { name: /^(Start|New game)$/ }).click();
  await skipTutorial(page);
  await expect(view(page)).toBeVisible();
  await expect(prompt(page)).toHaveText(FREE);
}

const frames = (page: Page, n = 2) =>
  page.evaluate((count) => new Promise<void>((resolve) => {
    let left = count;
    const next = () => (--left <= 0 ? resolve() : requestAnimationFrame(next));
    requestAnimationFrame(next);
  }), n);

/** The canvas alone: everything over it (HUD, panels, prompts) is masked, so only the 3D view counts. */
async function shot(page: Page): Promise<Buffer> {
  await frames(page);
  return view(page).screenshot({ mask: [page.locator('#app > *')], animations: 'disabled' });
}

async function openSettings(page: Page) {
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
  await page.getByRole('button', { name: 'Settings' }).click();
  return page.getByRole('form', { name: 'Settings' });
}

async function resume(page: Page) {
  await page.getByRole('button', { name: 'Back' }).click();
  const paused = await clock(page).textContent();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // The dialog shuts at once, but the game lets go of the pause on the dialog's close event, which
  // comes later (on a loaded machine, after the next keys or frames the test sends). Game time and
  // the 3D view are let go together, so the clock moving again means the view runs and takes keys.
  await expect(clock(page)).not.toHaveText(paused ?? '', { timeout: 10_000 });
}

/**
 * Starts counting the distinct views the canvas shows, one sample per animation frame: each is the
 * canvas scaled to 320 × 180 and hashed. A uniform sample (a buffer not drawn this frame) is skipped.
 * Test code only, run through Playwright; the page has no hook for it.
 */
async function startCounting(page: Page) {
  await page.evaluate(() => {
    const source = document.querySelector('canvas.view3d') as HTMLCanvasElement;
    const small = document.createElement('canvas');
    small.width = 320;
    small.height = 180;
    const g = small.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
    const seen = new Set<number>();
    const w = window as unknown as { __views: { seen: Set<number>; stop: boolean } };
    w.__views = { seen, stop: false };
    const tick = () => {
      g.drawImage(source, 0, 0, 320, 180);
      const d = g.getImageData(0, 0, 320, 180).data;
      let h = 2166136261;
      let uniform = true;
      for (let i = 0; i < d.length; i++) {
        h = Math.imul(h ^ d[i], 16777619);
        if (d[i] !== d[i & 3]) uniform = false;
      }
      if (!uniform) seen.add(h >>> 0);
      if (!w.__views.stop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

async function stopCounting(page: Page): Promise<number> {
  return page.evaluate(() => {
    const w = window as unknown as { __views: { seen: Set<number>; stop: boolean } };
    w.__views.stop = true;
    return w.__views.seen.size;
  });
}

/** Presses 1 and counts the views shown on the way to the station: a cut shows the start and the end only. */
async function travel(page: Page) {
  const before = await shot(page);
  await startCounting(page);
  await page.keyboard.press('1');
  await page.waitForTimeout(1200);
  const views = await stopCounting(page);
  const after = await shot(page);
  return { moved: !after.equals(before), views };
}

/**
 * Walks forward a moment and counts the views from the last walking view on: that view, and every
 * view shown in the half second after the key comes up. Counting starts before the key goes down and
 * keeps the samples in order, noting the index the key came up at, so how many walking frames happen
 * to be drawn (more or fewer on a loaded machine) does not change the count. The walk is 200 ms,
 * about 0.36 m: well short of the desk the player starts facing, so walking never stops at it before
 * the key comes up, and near the deepest dip of the first step, so the bob is plain to see. On a
 * loaded machine 200 ms can pass with no walking frame drawn (the renderer busy), so the key is held
 * until at least one view drawn after it went down has been sampled: the count then always starts on
 * a walking view.
 */
async function afterWalking(page: Page) {
  await page.evaluate(() => {
    const source = document.querySelector('canvas.view3d') as HTMLCanvasElement;
    const small = document.createElement('canvas');
    small.width = 320;
    small.height = 180;
    const g = small.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
    const w = window as unknown as { __settle: { samples: number[]; downAt: number; upAt: number; stop: boolean } };
    const state = { samples: [] as number[], downAt: -1, upAt: -1, stop: false };
    w.__settle = state;
    window.addEventListener('keydown', () => { state.downAt = state.samples.length; }, { capture: true, once: true });
    window.addEventListener('keyup', () => { state.upAt = state.samples.length; }, { capture: true, once: true });
    const tick = () => {
      g.drawImage(source, 0, 0, 320, 180);
      const d = g.getImageData(0, 0, 320, 180).data;
      let h = 2166136261;
      let uniform = true;
      for (let i = 0; i < d.length; i++) {
        h = Math.imul(h ^ d[i], 16777619);
        if (d[i] !== d[i & 3]) uniform = false;
      }
      if (!uniform) state.samples.push(h >>> 0);
      if (!state.stop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.keyboard.down('w');
  await page.waitForTimeout(200);
  await page.waitForFunction(() => {
    const { __settle: state } = window as unknown as { __settle: { samples: number[]; downAt: number } };
    return state.downAt >= 0 && state.samples.length > state.downAt;
  }, undefined, { polling: 'raf', timeout: 5_000 });
  await page.keyboard.up('w');
  await page.waitForTimeout(500);
  return page.evaluate(() => {
    const { __settle: state } = window as unknown as { __settle: { samples: number[]; downAt: number; upAt: number; stop: boolean } };
    state.stop = true;
    if (state.upAt <= state.downAt) throw new Error(`no walking view was sampled before the key came up (upAt ${state.upAt})`);
    return new Set(state.samples.slice(state.upAt - 1)).size;
  });
}

test.describe('glide or cut to a station, and head bob (R7, R11)', () => {
  // A small view draws quickly in software, so a 600 ms glide spans many frames. Counting starts on
  // the last walking view. With full motion the eye was bobbing, so the frame the key comes up draws
  // the same pose with the eye level: two views, then none. With reduced motion there is no bob, so
  // nothing is drawn again: one view. Either way the view then holds still (as touch.spec.ts expects).
  test.use({ viewport: { width: 640, height: 360 } });

  test('glides with full motion, and the bobbing eye comes level when walking stops', async ({ page }) => {
    const errors = watchErrors(page);
    await start(page);
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
    // The last bobbing view, then the same pose with the eye level, then nothing more.
    const settling = await afterWalking(page);
    const { moved, views } = await travel(page);
    expect(settling).toBe(2);
    expect(moved).toBe(true);
    expect(views).toBeGreaterThan(4);
    expect(errors).toEqual([]);
  });

  test('cuts when the device asks for reduced motion, with no head bob', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors = watchErrors(page);
    await start(page);
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
    const settling = await afterWalking(page);
    const { moved, views } = await travel(page);
    expect(settling).toBe(1);
    expect(moved).toBe(true);
    expect(views).toBeLessThanOrEqual(2);
    expect(views).toBeGreaterThanOrEqual(1);
    expect(errors).toEqual([]);
    await context.close();
  });

  test('cuts when the player turns reduced motion on in settings, with no head bob', async ({ page }) => {
    const errors = watchErrors(page);
    await start(page);
    const panel = await openSettings(page);
    await panel.getByLabel('Reduced motion').check();
    await resume(page);
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
    const settling = await afterWalking(page);
    const { moved, views } = await travel(page);
    expect(settling).toBe(1);
    expect(moved).toBe(true);
    expect(views).toBeLessThanOrEqual(2);
    expect(views).toBeGreaterThanOrEqual(1);
    expect(errors).toEqual([]);
  });
});

test('the field of view setting widens and narrows the 3D view, and is kept (R11)', async ({ page }) => {
  const errors = watchErrors(page);
  await start(page);
  const normal = await shot(page);
  let panel = await openSettings(page);
  const slider = panel.getByRole('slider', { name: /Field of view/ });
  await expect(slider).toHaveValue('75');
  await slider.fill('100');
  await expect(panel.locator('output')).toHaveText('100°');
  await resume(page);
  const wide = await shot(page);
  expect(wide.equals(normal)).toBe(false);

  panel = await openSettings(page);
  await panel.getByRole('slider', { name: /Field of view/ }).fill('50');
  await resume(page);
  const narrow = await shot(page);
  expect(narrow.equals(wide)).toBe(false);
  expect(narrow.equals(normal)).toBe(false);

  panel = await openSettings(page);
  await panel.getByRole('slider', { name: /Field of view/ }).fill('75');
  await resume(page);
  expect((await shot(page)).equals(normal)).toBe(true);

  // Kept on this device: a reload starts the view at the chosen field of view.
  panel = await openSettings(page);
  await panel.getByRole('slider', { name: /Field of view/ }).fill('100');
  await resume(page);
  await page.reload();
  await start(page);
  expect((await shot(page)).equals(wide)).toBe(true);
  expect(errors).toEqual([]);
});

const canvasSize = (page: Page) =>
  view(page).evaluate((c: HTMLCanvasElement) => ({ width: c.width, height: c.height, cssWidth: c.clientWidth, cssHeight: c.clientHeight, dpr: window.devicePixelRatio }));

test('the render quality setting sets the resolution, and the settings say what is drawn (R10)', async ({ page }) => {
  const errors = watchErrors(page);
  await start(page);
  let size = await canvasSize(page);
  // Automatic starts at the top: full resolution.
  expect(size.width).toBe(Math.floor(size.cssWidth * size.dpr));

  let panel = await openSettings(page);
  await panel.getByLabel('Render quality').selectOption('low');
  await resume(page);
  await frames(page);
  size = await canvasSize(page);
  expect(size.width).toBe(Math.floor(size.cssWidth * size.dpr * 0.5));
  expect(size.height).toBe(Math.floor(size.cssHeight * size.dpr * 0.5));
  panel = await openSettings(page);
  await expect(panel).toContainText('Now drawing at 50% resolution, no shadows, no effects.');

  await panel.getByLabel('Render quality').selectOption('high');
  await resume(page);
  await frames(page);
  size = await canvasSize(page);
  expect(size.width).toBe(Math.floor(size.cssWidth * size.dpr));
  panel = await openSettings(page);
  await expect(panel).toContainText('Now drawing at full resolution, shadows and effects.');
  expect(errors).toEqual([]);
});

test.describe('on a device too slow for full quality (R10)', () => {
  // Four times the pixels of a laptop screen, drawn in software: far slower than 30 fps at the top.
  test.use({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });

  test('automatic lowers the quality while walking, and game time keeps its rate', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await start(page);
    const top = await canvasSize(page);
    expect(top.width).toBe(Math.floor(top.cssWidth * top.dpr));

    const minutes = async () => {
      const text = (await clock(page).textContent()) ?? '';
      const m = /^Day (\d+) · (\d\d):(\d\d)$/.exec(text);
      if (m === null) throw new Error(`clock reads ${text}`);
      return (Number(m[1]) - 1) * 24 * 60 + Number(m[2]) * 60 + Number(m[3]);
    };
    const startedAt = Date.now();
    const startMinutes = await minutes();

    // Walk to and fro, so every frame is drawn, until the governor has lowered the resolution.
    let lowered = false;
    for (let i = 0; i < 60 && !lowered; i++) {
      await page.keyboard.down(i % 2 === 0 ? 'w' : 's');
      await page.waitForTimeout(1200);
      await page.keyboard.up(i % 2 === 0 ? 'w' : 's');
      const now = await canvasSize(page);
      lowered = now.width < top.width;
    }
    expect(lowered).toBe(true);
    const realMs = Date.now() - startedAt;
    const gameMinutes = (await minutes()) - startMinutes;
    // The HUD shows whole minutes and is drawn once a frame, so allow two minutes either way.
    const expected = realMs / REAL_MS_PER_GAME_MINUTE;
    expect(Math.abs(gameMinutes - expected)).toBeLessThanOrEqual(2 + expected * 0.05);

    const panel = await openSettings(page);
    await expect(panel).toContainText(/Now drawing at (75|50)% resolution, no shadows, no effects\./);
    expect(errors).toEqual([]);
  });
});

// Lighthouse's mobile profile: a 412 × 823 screen at 1.75 device pixels per CSS pixel, touch, and
// the CPU slowed four times (R3, R10).
const REFERENCE_PHONE = { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true };
const CPU_SLOWDOWN = 4;

/**
 * Notes, from outside the page, the animation-frame time of every frame in which the 3D view was
 * drawn: each WebGL draw call is tagged with the frame it ran in. Test code only, installed through
 * Playwright before the page loads; the page has no hook for it.
 */
function recordDrawnFrames() {
  const w = window as unknown as { __drawn: number[]; __frameAt: number };
  w.__drawn = [];
  w.__frameAt = Number.NaN;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => {
    w.__frameAt = t;
    cb(t);
  });
  for (const name of ['drawElements', 'drawArrays'] as const) {
    const original = WebGL2RenderingContext.prototype[name] as (...a: unknown[]) => void;
    (WebGL2RenderingContext.prototype as unknown as Record<string, unknown>)[name] = function (this: WebGL2RenderingContext, ...args: unknown[]) {
      const at = w.__frameAt;
      if (w.__drawn[w.__drawn.length - 1] !== at) w.__drawn.push(at);
      return original.apply(this, args);
    };
  }
}

test.describe('on the reference phone (R10)', () => {
  // A software renderer with the CPU slowed four times: slower than the reference phone's GPU, so a
  // median held here is held there. Every animation frame while walking is a drawn frame.
  test('holds the median frame rate at or above 30 fps over a minute of walking, from the first frame', async ({ browser }) => {
    test.setTimeout(240_000);
    const context = await browser.newContext(REFERENCE_PHONE);
    await context.addInitScript(recordDrawnFrames);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
    const errors = watchErrors(page);
    await page.goto(PREVIEW);
    await page.getByRole('button', { name: 'Start' }).click();
    await skipTutorial(page);
    await expect(view(page)).toBeVisible();
    const top = await canvasSize(page);
    expect(top.dpr).toBe(1.75);

    // A keyboard on a touch device walks too; a minute of walking to and fro, drawing every frame.
    const from = await page.evaluate(() => (window as unknown as { __drawn: number[] }).__drawn.length);
    const end = Date.now() + 60_000;
    for (let i = 0; Date.now() < end; i++) {
      const key = i % 2 === 0 ? 'w' : 's';
      await page.keyboard.down(key);
      await page.waitForTimeout(1500);
      await page.keyboard.up(key);
    }
    const drawn = await page.evaluate((n) => (window as unknown as { __drawn: number[] }).__drawn.slice(n), from);

    // The frame rate each second: frames drawn in it. The median second is the median frame rate.
    const first = drawn[0];
    const seconds = Math.floor((drawn[drawn.length - 1] - first) / 1000);
    const perSecond = Array.from({ length: seconds }, () => 0);
    for (const t of drawn) {
      const s = Math.floor((t - first) / 1000);
      if (s < seconds) perSecond[s]++;
    }
    const medianOf = (v: number[]) => {
      const s = [...v].sort((a, b) => a - b);
      return s.length % 2 === 1 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
    };
    const medianFps = medianOf(perSecond);
    const laterFps = medianOf(perSecond.slice(seconds >> 1));
    const after = await canvasSize(page);
    // The figures go into the run's log: the verify evidence for R10.
    console.log(`reference phone: ${seconds} s walked, median ${medianFps} fps (second half ${laterFps}); per second ${perSecond.join(' ')}; canvas ${top.width}x${top.height} -> ${after.width}x${after.height}`);
    expect(seconds).toBeGreaterThanOrEqual(55);
    expect(medianFps).toBeGreaterThanOrEqual(30);
    // Tries at the rung above (R10's passing-slowdown recovery) cost a second or two; the second half
    // of the minute still holds a median of 30 or more.
    expect(laterFps).toBeGreaterThanOrEqual(30);
    expect(errors).toEqual([]);
    await context.close();
  });
});
