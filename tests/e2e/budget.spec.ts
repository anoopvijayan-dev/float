// Load budgets (R3) on the reference phone profile: Lighthouse's mobile throttling, applied through
// the Chrome DevTools Protocol in the Pixel 7 profile on Chromium. That is simulated slow 4G with
// Lighthouse's own applied figures (562.5 ms request latency, 1,474.56 kbps down, 675 kbps up)
// and a 4x CPU slowdown. From opening the preview link:
// - the title screen is on screen within 3 s;
// - the playable garage (the 3D view drawn and in play, the Stations control in reach) is on screen
//   within 8 s, with the player tapping Start as soon as it shows;
// - everything transferred to get there, as compressed on the wire, is at most 1 MB.
// The static server compresses text as GitHub Pages does, so the bytes counted are the bytes a phone
// would fetch. The 3D world (three.js) is split from the title screen's code, so the title screen
// does not wait for it; the split chunk is fetched while the title screen is up.
// Measured as a player meets it, through roles and labels; no test hook in the page (R78).
import { existsSync } from 'node:fs';
import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { stationsControl } from '../app/stations.ts';
import { hudValue } from '../app/hud-locator.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

const PRESET_CHROMIUM = '/opt/pw-browsers/chromium';
// On Chromium, WebGL2 in software, as tests/e2e/desktop-3d.spec.ts. WebKit (the iPhone project, the
// engine of LinkedIn's iOS in-app browser) keeps its own launch options.
test.use({
  launchOptions: async ({ browserName }, use) =>
    use(
      browserName === 'chromium'
        ? {
            ...(existsSync(PRESET_CHROMIUM) ? { executablePath: PRESET_CHROMIUM } : {}),
            args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
          }
        : {},
    ),
});

const PREVIEW = '/off/play/';
const TITLE_BUDGET_MS = 3_000;
const PLAYABLE_BUDGET_MS = 8_000;
/** 1 MB, as decimal megabytes are counted for a transfer. */
const TRANSFER_BUDGET_BYTES = 1_000_000;

// Lighthouse's mobile slow 4G (RTT 150 ms, 1,638.4 kbps down, 750 kbps up), as DevTools applies it:
// latency × 3.75 and throughput × 0.9 (lighthouse-core/config/constants.js, throttling.mobileSlow4G:
// requestLatencyMs 562.5, downloadThroughputKbps 1,474.56, uploadThroughputKbps 675).
const kbpsToBytesPerSecond = (kbps: number) => (kbps * 1024) / 8;
const SLOW_4G = {
  offline: false,
  latency: 150 * 3.75,
  downloadThroughput: kbpsToBytesPerSecond(1638.4 * 0.9),
  uploadThroughput: kbpsToBytesPerSecond(750 * 0.9),
};
const CPU_SLOWDOWN = 4;

interface Transfer {
  /** Compressed bytes on the wire for each finished request, by URL. */
  readonly bytes: Map<string, number>;
  readonly encodings: Map<string, string>;
  total(): number;
}

async function throttle(page: Page): Promise<{ cdp: CDPSession; transfer: Transfer }> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', SLOW_4G);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
  const urls = new Map<string, string>();
  const bytes = new Map<string, number>();
  const encodings = new Map<string, string>();
  cdp.on('Network.requestWillBeSent', (e) => urls.set(e.requestId, e.request.url));
  cdp.on('Network.responseReceived', (e) => {
    const h = Object.fromEntries(Object.entries(e.response.headers).map(([k, v]) => [k.toLowerCase(), String(v)]));
    encodings.set(e.response.url, h['content-encoding'] ?? 'identity');
  });
  cdp.on('Network.loadingFinished', (e) => {
    const url = urls.get(e.requestId);
    if (url !== undefined) bytes.set(url, (bytes.get(url) ?? 0) + e.encodedDataLength);
  });
  return { cdp, transfer: { bytes, encodings, total: () => [...bytes.values()].reduce((a, b) => a + b, 0) } };
}

/** Milliseconds since the page's navigation started, read in the page once `ready` holds. */
async function msWhen(page: Page, ready: () => number | false): Promise<number> {
  const at = await page.waitForFunction(ready, undefined, { polling: 'raf', timeout: 30_000 });
  return (await at.jsonValue()) as unknown as number;
}

function report(name: string, transfer: Transfer, timings: Record<string, number>) {
  const lines = [...transfer.bytes].map(([url, n]) => `${n}\t${transfer.encodings.get(url) ?? '?'}\t${new URL(url).pathname}`);
  test.info().annotations.push({ type: name, description: `${JSON.stringify(timings)} transfer=${transfer.total()}\n${lines.join('\n')}` });
}

// Lighthouse mobile throttling needs the DevTools Protocol, so Chromium's phone profile measures the
// budgets themselves. The fallback, retry and stall tests after this block need no throttling and run
// in every project, WebKit included.
test.describe('on Lighthouse mobile throttling', () => {
  test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || !isMobile, 'Lighthouse mobile throttling: the Chromium phone profile (R3)');

  test('R3: title screen within 3 s, playable garage within 8 s, at most 1 MB to playable, on Lighthouse mobile throttling', async ({ page }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    const { transfer } = await throttle(page);

    await page.goto(PREVIEW, { waitUntil: 'commit' });
    // The title screen: its one-line pitch and the Start button, both on screen.
    const titleMs = await msWhen(page, () => {
      const start = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Start');
      if (start === undefined || start.getBoundingClientRect().height === 0 || document.querySelector('h1') === null) return false;
      return performance.now();
    });
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
    await page.getByRole('button', { name: 'Start' }).tap();
    // The playable garage: the 3D view shown in play (then the Stations control is in reach, below).
    const playableMs = await msWhen(page, () => {
      const canvas = document.querySelector('canvas');
      const ready = document.documentElement.dataset.scene === '3d' && canvas !== null && !canvas.hidden && canvas.getBoundingClientRect().width > 0;
      return ready ? performance.now() : false;
    });
    await expect(page.getByRole('img', { name: 'The garage, seen in first person' })).toBeVisible();
    await expect(stationsControl(page)).toBeVisible();
    const toPlayable = transfer.total();
    report('budget', transfer, { titleMs: Math.round(titleMs), playableMs: Math.round(playableMs) });

    // Text is served compressed, as GitHub Pages serves it, so the count is what a phone would fetch.
    for (const [url, encoding] of transfer.encodings) {
      if (/\.(js|css|html)$|\/$/.test(new URL(url).pathname)) expect(encoding, url).toBe('gzip');
    }
    expect(titleMs, 'title screen (ms from opening the link)').toBeLessThanOrEqual(TITLE_BUDGET_MS);
    expect(playableMs, 'playable garage (ms from opening the link)').toBeLessThanOrEqual(PLAYABLE_BUDGET_MS);
    expect(toPlayable, 'compressed bytes to the playable garage').toBeLessThanOrEqual(TRANSFER_BUDGET_BYTES);
    expect(errors).toEqual([]);
  });

  test('R3: the title screen does not wait for the 3D world: three.js comes in chunks of its own, fetched once the title screen is up', async ({ page, request }) => {
    test.setTimeout(90_000);
    await throttle(page);
    await page.goto(PREVIEW, { waitUntil: 'commit' });
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible({ timeout: 30_000 });
    // The entry script the page itself names, and what is in it.
    const entry = await page.evaluate(() => document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src ?? '');
    expect(entry).toMatch(/\/assets\/index-[\w-]+\.js$/);
    const isThree = (code: string) => code.includes('THREE.');
    expect(isThree(await (await request.get(entry)).text()), 'three.js in the entry chunk').toBe(false);
    // The 3D world's chunks are fetched without the player doing anything, each one only after the
    // entry chunk has arrived, and between them they hold three.js.
    const resources = () =>
      page.evaluate(() => (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter((r) => r.name.endsWith('.js')).map((r) => ({ name: r.name, startTime: r.startTime, responseEnd: r.responseEnd })));
    await expect.poll(async () => (await resources()).filter((r) => r.name !== entry && r.responseEnd > 0).length, { timeout: 30_000 }).toBeGreaterThan(0);
    const all = await resources();
    const entryTiming = all.find((r) => r.name === entry);
    expect(entryTiming).toBeDefined();
    const later = all.filter((r) => r.name !== entry);
    for (const r of later) expect(r.startTime, r.name).toBeGreaterThanOrEqual(entryTiming?.responseEnd ?? Infinity);
    const laterCode = await Promise.all(later.map(async (r) => (await request.get(r.name)).text()));
    expect(laterCode.some(isThree), 'three.js in a chunk of its own').toBe(true);
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
  });
});

// The rest runs in every project, WebKit's iPhone included: what a player meets when the 3D world's
// download fails, stalls or is late, or when the browser cannot show 3D at all.
const GARAGE = 'The garage, seen in first person';
const LOAD_FAILED = 'The 3D garage could not be downloaded (the connection dropped), so you are playing at the 2D desk. Same game, same save: every station is here.';
const LOADING = 'The 3D garage is still downloading, so you are playing at the 2D desk until it arrives. Same game, same save: the clock is running.';
const NO_WEBGL2 = 'This browser cannot show the 3D garage (it has no WebGL2), so you are playing at the 2D desk. Same game, same save: every station is here.';
const SCENE_CHUNK = /\/assets\/scene-[\w-]+\.js$/;
const THREE_D_CHUNKS = /\/assets\/(?!index-)[\w-]+\.js$/;

/** Opens the preview and presses Start as the device would: a tap on a phone, a click on desktop. */
async function start(page: Page, isMobile: boolean): Promise<void> {
  await page.goto(PREVIEW);
  const button = page.getByRole('button', { name: 'Start' });
  if (isMobile) await button.tap();
  else await button.click();
}

/** Game time moves on: the Time value changes within the poll's limit. */
async function clockRuns(page: Page, isMobile: boolean): Promise<void> {
  await skipTutorial(page, isMobile ? 'tap' : 'click');
  const before = await hudValue(page, 'Time').textContent();
  await expect.poll(() => hudValue(page, 'Time').textContent(), { timeout: 15_000 }).not.toBe(before);
}

test("R3, R9: if the 3D world's chunks cannot be fetched, even on a second try, the game plays on at the 2D desk and says why", async ({ page, isMobile }) => {
  const tries = new Map<string, number>();
  await page.route(THREE_D_CHUNKS, (route) => {
    const name = new URL(route.request().url()).pathname;
    tries.set(name, (tries.get(name) ?? 0) + 1);
    return route.abort('internetdisconnected');
  });
  await start(page, isMobile);
  await expect(page.getByText(LOAD_FAILED)).toBeVisible();
  await expect(page.getByRole('img', { name: GARAGE })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open Authorisation queue', exact: true })).toBeVisible();
  // The scene chunk itself was asked for twice: a real second try, not just two chunks once each.
  const scene = [...tries].find(([name]) => SCENE_CHUNK.test(name));
  expect(scene?.[1], JSON.stringify([...tries])).toBe(2);
});

test('R3, R9: a fetch of the 3D world that drops once is tried again, and the garage shows', async ({ page, isMobile }) => {
  let sceneTries = 0;
  await page.route(SCENE_CHUNK, (route) => (sceneTries++ === 0 ? route.abort('internetdisconnected') : route.continue()));
  await start(page, isMobile);
  await expect(page.getByRole('img', { name: GARAGE })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(LOAD_FAILED)).toHaveCount(0);
  expect(sceneTries).toBe(2);
});

test('R3, R9: a fetch of the 3D world that never answers does not hold the game: within seconds the clock runs at the 2D desk, which says the garage is on its way, and after the time limit it says the download failed', async ({
  page,
  isMobile,
}) => {
  test.setTimeout(90_000);
  await page.route(SCENE_CHUNK, () => {
    // Never answered: the request stays open, as on a phone whose network has stalled.
  });
  const startedAt = Date.now();
  await start(page, isMobile);
  // Play waits 4 s for the garage (src/view3d/loader.ts PLAY_WAIT_MS), then goes on without it.
  await expect(page.getByText(LOADING)).toBeVisible({ timeout: 10_000 });
  expect(Date.now() - startedAt, 'the wait before the clock runs at the 2D desk').toBeLessThan(15_000);
  await clockRuns(page, isMobile);
  await expect(page.getByText(LOAD_FAILED)).toHaveCount(0);
  // Two tries of 15 s with a 1 s pause between them (src/view3d/loader.ts).
  await expect(page.getByText(LOAD_FAILED)).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText(LOADING)).toHaveCount(0);
  await expect(page.getByRole('img', { name: GARAGE })).toHaveCount(0);
});

test('R3: a 3D world that arrives late takes over from the 2D desk, where the clock ran meanwhile', async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(SCENE_CHUNK, async (route) => {
    await held;
    await route.continue();
  });
  await start(page, isMobile);
  await expect(page.getByText(LOADING)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('img', { name: GARAGE })).toHaveCount(0);
  await clockRuns(page, isMobile);
  release();
  await expect(page.getByRole('img', { name: GARAGE })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('html')).toHaveAttribute('data-scene', '3d');
  await expect(page.getByText(LOADING)).toHaveCount(0);
  // The stations are in reach: behind the Stations control in the phone's compact layout, listed on desktop.
  if (isMobile) await expect(stationsControl(page)).toBeVisible();
  else await expect(page.getByRole('button', { name: 'Open Authorisation queue', exact: true })).toBeVisible();
});

test('R3, R9: a browser with no WebGL2 never downloads the 3D world, and its clock starts at the 2D desk at once', async ({ page, isMobile }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (type === 'webgl2') return null;
      return (original as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
  const fetched: string[] = [];
  page.on('request', (r) => {
    if (THREE_D_CHUNKS.test(new URL(r.url()).pathname)) fetched.push(r.url());
  });
  await start(page, isMobile);
  await expect(page.getByText(NO_WEBGL2)).toBeVisible({ timeout: 3_000 });
  await expect(page.getByText(LOADING)).toHaveCount(0);
  await clockRuns(page, isMobile);
  expect(fetched).toEqual([]);
});
