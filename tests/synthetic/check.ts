// The synthetic check (R82) as one routine, shared by the check of the live site
// (first-hire.synthetic.ts, run by .github/workflows/synthetic.yml) and the end-to-end run of the same
// check against the local launched build and a tampered copy of it (first-hire.e2e.ts, in test:e2e).
// It opens the game as a player does and:
// - measures the load budgets (R3): the title screen within 3 s, the playable 3D garage within 8 s,
//   at most 1 MB compressed to get there; on the phone profile under Lighthouse mobile throttling
//   (slow 4G, 4x CPU), as tests/e2e/budget.spec.ts measures the preview;
// - draws a 3D frame and, on the phone profile, hit-tests the clear area of the 3D view: nothing but
//   the crosshair may be drawn over it (R85);
// - turns on 2D desk mode and plays the scripted path to the first hire: review a payment, run
//   settlement, accept the chargeback that arrives on day 2, then hire from the first-hire prompt;
// - fetches the link card's image the page names (R79), which only LinkedIn's crawler asks for;
// - collects every console error or uncaught error, request to another origin, missing asset (a
//   same-origin answer of 400 or more, or a request that failed), cookie and missed budget.
// Everything goes through accessible roles and labels, as a player meets it: production carries no
// test hooks (R78). Problems are collected and returned together, so one run names them all.
import { expect, type BrowserContext, type CDPSession, type Page } from '@playwright/test';
import { CARD_HEIGHT, CARD_WIDTH, imageSize } from '../../scripts/build.ts';
import { GAME_URL } from '../../src/ui/share.ts';
import { hudValue } from '../app/hud-locator.ts';
import { openFromList, showNotice, stationsControl } from '../app/stations.ts';
import { overViewProblems } from '../ui/sheets-check.ts';
import { budgetProblems, isAbortedRequest, isMissingAsset, isThirdParty } from './plan.ts';

/** What the check found, by kind; every list is empty on a passing run. */
export interface SyntheticProblems {
  budgets: string[];
  overView: string[];
  card: string[];
  cookies: string[];
  errors: string[];
  thirdParty: string[];
  missing: string[];
}

export const NO_PROBLEMS: SyntheticProblems = Object.freeze({ budgets: [], overView: [], card: [], cookies: [], errors: [], thirdParty: [], missing: [] }) as never;

export interface CheckOptions {
  readonly page: Page;
  readonly context: BrowserContext;
  readonly isMobile: boolean;
  /** The page to check: the site root once launched, /play/ before. */
  readonly target: string;
  /** False stops after the load, the 3D frame and the card: the faults a tampered copy plants show there. */
  readonly playToHire?: boolean;
  readonly annotate?: (budgets: string) => void;
}

// Lighthouse's mobile slow 4G as DevTools applies it (latency × 3.75, throughput × 0.9), and 4x CPU.
const kbpsToBytesPerSecond = (kbps: number) => (kbps * 1024) / 8;
const SLOW_4G = { offline: false, latency: 150 * 3.75, downloadThroughput: kbpsToBytesPerSecond(1638.4 * 0.9), uploadThroughput: kbpsToBytesPerSecond(750 * 0.9) };
const NO_THROTTLE = { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };

/** Compressed bytes on the wire for every finished request, through the DevTools Protocol. */
async function countTransfer(page: Page): Promise<{ cdp: CDPSession; total: () => number }> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  let total = 0;
  cdp.on('Network.loadingFinished', (e) => {
    total += e.encodedDataLength;
  });
  return { cdp, total: () => total };
}

/** Milliseconds since the navigation started, read in the page once `ready` holds. */
async function msWhen(page: Page, ready: () => number | false): Promise<number> {
  const at = await page.waitForFunction(ready, undefined, { polling: 'raf', timeout: 60_000 });
  return (await at.jsonValue()) as unknown as number;
}

/** Plays the scripted path to the first hire at the 2D desk, then checks the game runs on. */
async function playToFirstHire(page: Page): Promise<void> {
  await page.getByRole('region', { name: 'Status' }).getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('2D desk mode').check();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: /Paused|Settings/ })).toBeHidden();
  await expect(page.locator('html')).not.toHaveAttribute('data-scene', '3d');

  await showNotice(page, 'Your first day', 'click', 30_000);
  await page.getByRole('button', { name: 'Start the tutorial' }).click();
  await showNotice(page, 'Review a payment', 'click', 60_000);
  await page.getByRole('button', { name: 'Show me' }).click();
  await page.getByRole('region', { name: 'Authorisation queue' }).getByRole('article').first().getByRole('button', { name: 'Approve' }).click();
  await openFromList(page, 'Settlement');
  await page.getByRole('region', { name: 'Settlement' }).getByRole('button', { name: 'Run settlement' }).click();
  // The chargeback comes on a day-1 payment at day 2's open: about 2 real minutes.
  await showNotice(page, 'Respond to a chargeback', 'click', 240_000);
  await page.getByRole('button', { name: 'Show me' }).click();
  await page.getByRole('region', { name: 'Disputes' }).getByRole('button', { name: 'Accept' }).first().click();
  await showNotice(page, 'Make your first hire', 'click', 60_000);
  await page.getByRole('complementary', { name: 'Make your first hire' }).getByRole('button', { name: 'Choose a hire' }).click();
  const hiring = page.getByRole('region', { name: 'Hiring' });
  const candidate = hiring.getByRole('region', { name: 'Payments analyst' }).getByRole('article').first();
  const name = (await candidate.getByRole('heading').textContent()) ?? '';
  await candidate.getByRole('button', { name: `Hire ${name} as payments analyst` }).click();
  await expect(hiring.getByText('1 person on staff. Hire more to take on more queues.')).toBeVisible();
  await page.getByRole('button', { name: 'Close Hiring' }).click();
  // The game runs on after the hire.
  const clock = hudValue(page, 'Time');
  const before = (await clock.textContent()) ?? '';
  await expect(clock).not.toHaveText(before, { timeout: 10_000 });
}

/** Runs the synthetic check against `target` and returns what it found. */
export async function runSyntheticCheck({ page, context, isMobile, target, playToHire = true, annotate }: CheckOptions): Promise<SyntheticProblems> {
  const origin = new URL(target).origin;
  const found: SyntheticProblems = { budgets: [], overView: [], card: [], cookies: [], errors: [], thirdParty: [], missing: [] };
  page.on('pageerror', (e) => found.errors.push(`uncaught: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') found.errors.push(`console: ${m.text()}`);
  });
  page.on('request', (r) => {
    if (isThirdParty(r.url(), origin)) found.thirdParty.push(r.url());
  });
  page.on('response', (r) => {
    if (isMissingAsset(r.url(), r.status(), origin)) found.missing.push(`${r.status()} ${r.url()}`);
  });
  page.on('requestfailed', (r) => {
    const failure = r.failure()?.errorText ?? 'failed';
    if (!isThirdParty(r.url(), origin) && !isAbortedRequest(failure)) found.missing.push(`${failure} ${r.url()}`);
  });

  // 1. Load budgets, as a player opening the link meets them.
  const { cdp, total } = await countTransfer(page);
  if (isMobile) {
    await cdp.send('Network.emulateNetworkConditions', SLOW_4G);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }
  await page.goto(target, { waitUntil: 'commit' });
  const titleMs = await msWhen(page, () => {
    const start = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Start');
    if (start === undefined || start.getBoundingClientRect().height === 0 || document.querySelector('h1') === null) return false;
    return performance.now();
  });
  const start = page.getByRole('button', { name: 'Start' });
  await expect(start).toBeVisible();
  if (isMobile) await start.tap();
  else await start.click();
  // 2. The playable garage: a 3D frame drawn and in play.
  const playableMs = await msWhen(page, () => {
    const canvas = document.querySelector('canvas');
    const ready = document.documentElement.dataset.scene === '3d' && canvas !== null && !canvas.hidden && canvas.getBoundingClientRect().width > 0;
    return ready ? performance.now() : false;
  });
  await expect(page.getByRole('img', { name: 'The garage, seen in first person' })).toBeVisible();
  const bytes = total();
  annotate?.(JSON.stringify({ titleMs: Math.round(titleMs), playableMs: Math.round(playableMs), bytes }));
  found.budgets.push(...budgetProblems({ titleMs, playableMs, bytes }));
  if (isMobile) {
    await cdp.send('Network.emulateNetworkConditions', NO_THROTTLE);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    // 3. The clear area of the 3D view on the phone: nothing but the crosshair over it (R85).
    await expect(stationsControl(page)).toBeVisible();
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    found.overView.push(...(await overViewProblems(page, true)));
  }

  // 4. The scripted path to the first hire, at the 2D desk.
  if (playToHire) await playToFirstHire(page);

  // 5. The link card's image is served where the page says (R79): LinkedIn's crawler fetches it, the
  // page never does, so it is asked for here. Its absolute URL names the site root; the check asks the
  // site it is checking for the same path.
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  if (image === null || !image.startsWith(GAME_URL) || image.length === GAME_URL.length) {
    found.card.push(`og:image ${JSON.stringify(image)} is not an image under ${GAME_URL}`);
  } else {
    const siteRoot = new URL(target.endsWith('/play/') ? '../' : './', target);
    const card = await page.request.get(new URL(image.slice(GAME_URL.length), siteRoot).href);
    if (card.status() >= 400) found.missing.push(`${card.status()} ${card.url()} (og:image)`);
    else {
      const size = imageSize(await card.body());
      if (size?.width !== CARD_WIDTH || size.height !== CARD_HEIGHT) found.card.push(`og:image is ${JSON.stringify(size)}, not ${CARD_WIDTH} × ${CARD_HEIGHT}`);
    }
  }

  // 6. Nothing the site must never do happened along the way (R74, R82).
  found.cookies.push(...(await context.cookies()).map((c) => `${c.name}=${c.value} on ${c.domain}`));
  return found;
}
