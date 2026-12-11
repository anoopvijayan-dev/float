// The privacy and content audit in a real browser (R74, R75, R76), on the production build, in the
// desktop, Pixel 7 and iPhone profiles. Driven through roles and labels; no test hook (R78).
// - R74: every page of the site, with the launch flag off and on, loads with no cookie set (by
//   header or by script), no beacon, and no request to or resource from any other origin; the same
//   holds through a game played from the title screen.
// - R75: the title screen asks for nothing but an optional company name, with autofill off; the
//   game starts without one; what the player typed is kept only in this browser's own storage, in
//   the save's company name and nowhere else, and nothing else is stored under another name.
// - R76: a game some days in, with merchants, chargebacks and a hire, shows no real payments name
//   and no full card number on any station, book or board: a card is "•••• " and four digits.
// The source-level half of the audit is tests/content/source-audit.test.ts.
import { expect, test, type Page } from '@playwright/test';
import { PARAMS } from '../../src/params/params.ts';
import { exportCode } from '../../src/save/code.ts';
import { readSave } from '../../src/save/serialise.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { FAMILY_NAMES, GIVEN_NAMES, NAME_PREFIXES, NAME_SUFFIXES } from '../../src/sim/names.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { unlockHiring } from '../../src/sim/staff/hiring.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { cardNumberLikeRuns, realNamesIn } from '../content/real-names.ts';
import { hudValue } from '../app/hud-locator.ts';
import { openFromList } from '../app/stations.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

const DESK_2D = JSON.stringify({ version: 1, desk2d: true, reducedMotion: false, fov: 75, quality: 'auto', sound: false });
const PROBE = 'Zephyrine Probe Ltd';

declare global {
  interface Window {
    __privacy?: { beacons: number; cookieWrites: number };
  }
}

/**
 * Watches a page for the ways a page could track or reach out: every request to another origin,
 * every response that sets a cookie, every beacon and every script write to document.cookie, and
 * page errors. The counters live in the page and are read with `tracked`.
 */
async function watch(page: Page): Promise<string[]> {
  const problems: string[] = [];
  await page.addInitScript(() => {
    const seen = { beacons: 0, cookieWrites: 0 };
    window.__privacy = seen;
    const beacon = Navigator.prototype.sendBeacon;
    Navigator.prototype.sendBeacon = function (this: Navigator, ...args: Parameters<Navigator['sendBeacon']>) {
      seen.beacons += 1;
      return beacon.apply(this, args);
    };
    const cookie = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
    if (cookie?.set !== undefined && cookie.get !== undefined) {
      const { get, set } = cookie;
      Object.defineProperty(Document.prototype, 'cookie', {
        configurable: true,
        get() {
          return get.call(this);
        },
        set(value: string) {
          seen.cookieWrites += 1;
          set.call(this, value);
        },
      });
    }
  });
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol !== 'data:' && url.protocol !== 'blob:' && url.origin !== 'http://127.0.0.1:4173') problems.push(`other origin: ${r.url()}`);
  });
  page.on('response', async (r) => {
    const header = await r.headerValue('set-cookie').catch(() => null);
    if (header !== null) problems.push(`set-cookie from ${r.url()}`);
  });
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  return problems;
}

/** What the page itself saw: beacons sent, cookie writes, its cookie string and its resources' origins. */
async function tracked(page: Page) {
  return page.evaluate(() => ({
    beacons: window.__privacy?.beacons ?? -1,
    cookieWrites: window.__privacy?.cookieWrites ?? -1,
    cookie: document.cookie,
    otherOrigins: performance
      .getEntriesByType('resource')
      .map((e) => e.name)
      .filter((n) => !n.startsWith('data:') && !n.startsWith('blob:') && new URL(n).origin !== location.origin),
    externalElements: [...document.querySelectorAll('script[src], link[href]:not(a), img[src], iframe, source[src], audio[src], video[src], object, embed')]
      .map((el) => (el as HTMLElement & { src?: string; href?: string }).src || (el as HTMLLinkElement).href || el.tagName)
      .filter((u) => typeof u !== 'string' || !/^(https?:)?\/\//.test(u) || new URL(u, location.href).origin !== location.origin),
  }));
}

const CLEAN = { beacons: 0, cookieWrites: 0, cookie: '', otherOrigins: [], externalElements: [] };

const PAGES = [
  // Launch flag off: the holding page at the root, the game at its preview path, the notes and record.
  ['/off/', 'Start a payments company in a garage.'],
  ['/off/play/', 'Fintech founder'],
  ['/off/notes/', null],
  ['/off/record/', null],
  // Launch flag on: the game at the root and the holding page kept at its fixed path.
  ['/on/', 'Fintech founder'],
  ['/on/holding/', 'Start a payments company in a garage.'],
  ['/on/notes/', null],
  ['/on/record/', null],
] as const;

test.describe('every page of the site (R74)', () => {
  for (const [path, heading] of PAGES) {
    test(`${path} sets no cookie, sends no beacon and requests nothing from another origin`, async ({ page, context }) => {
      const problems = await watch(page);
      const response = await page.goto(path, { waitUntil: 'networkidle' });
      expect(response?.status()).toBe(200);
      const h1 = page.getByRole('heading', { level: 1 });
      if (heading === null) await expect(h1).toBeVisible();
      else await expect(h1).toHaveText(heading);
      // Same-origin resources did load, so the watch would have seen another origin's.
      expect(await page.evaluate(() => performance.getEntriesByType('resource').length)).toBeGreaterThan(0);
      expect(await tracked(page)).toEqual(CLEAN);
      expect(await context.cookies()).toEqual([]);
      expect(problems).toEqual([]);
    });
  }

  for (const path of ['/off/play/', '/on/']) {
    test(`${path} starts a game in its default view (3D where the browser has WebGL2) with no cookie, beacon or other origin`, async ({ page, context }) => {
      const problems = await watch(page);
      await page.goto(path);
      await page.getByRole('button', { name: 'Start' }).click();
      await skipTutorial(page);
      await expect(hudValue(page, 'Time')).toBeVisible();
      await page.waitForLoadState('networkidle');
      expect(await tracked(page)).toEqual(CLEAN);
      expect(await context.cookies()).toEqual([]);
      expect(problems).toEqual([]);
    });
  }

  // The notes page is generated from params and the record page from .bridgie files the source audit
  // does not read, and the record grows with every task; so their built text is checked for R76 too.
  for (const path of ['/off/notes/', '/off/record/', '/on/notes/', '/on/record/', '/off/', '/on/holding/']) {
    test(`${path} names no real payments company and shows no card-length number (R76)`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const text = await page.locator('body').innerText();
      expect(text.length).toBeGreaterThan(200);
      expect(realNamesIn(text)).toEqual([]);
      expect(cardNumberLikeRuns(text)).toEqual([]);
      const title = await page.title();
      const meta = await page.locator('meta[content]').evaluateAll((els) => els.map((e) => e.getAttribute('content') ?? '').join('\n'));
      expect(realNamesIn(`${title}\n${meta}`)).toEqual([]);
    });
  }

  test('the watch catches a cookie, a beacon and a request to another origin, so a clean page means something', async ({ browser }) => {
    // The site's CSP stops a request to another origin before it leaves the page, so the watch is
    // proved with the CSP bypassed, and the outside request answered locally.
    const context = await browser.newContext({ bypassCSP: true, baseURL: 'http://127.0.0.1:4173' });
    const page = await context.newPage();
    await page.route('https://tracker.example/**', (r) => r.fulfill({ status: 204, body: '' }));
    const problems = await watch(page);
    await page.goto('/off/notes/', { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      document.cookie = 'probe=1; path=/';
      navigator.sendBeacon('/beacon-probe', 'x');
      await fetch('https://tracker.example/pixel', { mode: 'no-cors' }).catch(() => null);
    });
    const seen = await tracked(page);
    expect(seen.beacons).toBe(1);
    expect(seen.cookieWrites).toBe(1);
    expect(seen.cookie).toBe('probe=1');
    expect(seen.otherOrigins).toEqual(['https://tracker.example/pixel']);
    expect((await context.cookies()).map((c) => c.name)).toEqual(['probe']);
    expect(problems).toContain('other origin: https://tracker.example/pixel');
    await context.close();
  });
});

test('a game from the title screen asks only for an optional company name, keeps it only on the device, and reaches no other origin (R74, R75)', async ({ page, context }) => {
  test.setTimeout(90_000);
  const problems = await watch(page);
  await page.goto('/off/play/');
  await page.evaluate((settings) => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('float.founder.settings', settings);
  }, DESK_2D);
  await page.reload();

  // The title screen has one field to type in: the company name, optional, empty, autofill off.
  const fields = page.locator('input:visible, textarea:visible, select:visible');
  await expect(fields).toHaveCount(1);
  const name = page.getByRole('textbox', { name: 'Company name (optional)' });
  await expect(name).toHaveValue('');
  await expect(name).toHaveAttribute('type', 'text');
  await expect(name).toHaveAttribute('autocomplete', 'off');
  await expect(page.getByText('Kept only on this device.')).toBeVisible();
  expect(await page.locator('input[type="email"], input[type="tel"], input[type="password"], input[autocomplete]:not([autocomplete="off"])').count()).toBe(0);

  await name.fill(PROBE);
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await openFromList(page, 'Authorisation queue');
  const payment = page.getByRole('region', { name: 'Authorisation queue' }).getByRole('article').first();
  await expect(payment).toBeVisible({ timeout: 40_000 });
  await expect(payment).toContainText(/•••• \d{4}(?!\d)/);
  await payment.getByRole('button', { name: 'Approve' }).click();
  await openFromList(page, 'Ledger');

  // Hiding the page saves the game (R65), so what is stored is what was played.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const stored = await page.evaluate(async () => ({
    local: Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k) ?? ''])),
    session: Object.keys(sessionStorage),
    databases: 'databases' in indexedDB ? (await indexedDB.databases()).map((d) => d.name ?? '') : [],
  }));
  // Only the game's own keys, in this browser; no database.
  for (const key of [...Object.keys(stored.local), ...stored.session]) expect(key).toMatch(/^float\.founder\./);
  expect(Object.keys(stored.local)).toContain('float.founder.save.meta');
  expect(stored.databases).toEqual([]);
  // The typed name is in the save's company name and nowhere else: not in any other key, nor
  // anywhere else in the save's state.
  const meta = JSON.parse(stored.local['float.founder.save.meta']) as { current: 'a' | 'b' };
  const save = readSave(stored.local[`float.founder.save.${meta.current}`]);
  if (!save.ok) throw new Error(`stored save unreadable: ${save.reason}`);
  expect(save.state.companyName).toBe(PROBE);
  const stateText = JSON.stringify(save.state);
  expect(stateText.split(PROBE).length - 1).toBe(1);
  for (const [key, value] of Object.entries(stored.local)) if (!key.startsWith('float.founder.save.')) expect(value, key).not.toContain(PROBE);

  expect(await tracked(page)).toEqual(CLEAN);
  expect(await context.cookies()).toEqual([]);
  expect(problems).toEqual([]);
});

test('a game starts with no company name at all (R75)', async ({ page }) => {
  const problems = await watch(page);
  await page.goto('/off/play/');
  await page.evaluate((settings) => {
    localStorage.clear();
    localStorage.setItem('float.founder.settings', settings);
  }, DESK_2D);
  await page.reload();
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await expect(hudValue(page, 'Time')).toBeVisible();
  expect(problems).toEqual([]);
});

let ids = 0;
function run(s: GameState, type: Command['type'], payload: unknown): GameState {
  const r = applyCommand(s, { id: `privacy-${++ids}`, type, payload } as Command, PARAMS);
  const rejected = r.events.find((e) => e.type === 'commandRejected');
  if (rejected !== undefined) throw new Error(`rejected: ${JSON.stringify(rejected)}`);
  return r.state;
}

/** A game five business days in, every payment approved, with chargebacks in and one hire made. */
function grown(): GameState {
  let s = createInitialState(5150, PARAMS);
  while (s.clock.day < 5) {
    s = tick(s, 5000, PARAMS).state;
    for (const p of authorisationQueue(s)) s = run(s, 'approvePayment', { paymentId: p.id });
  }
  s = unlockHiring(s, { day: s.clock.day, minute: 540 }, 'coreJobs', PARAMS).state;
  const candidate = s.staff.candidates.find((c) => c.role === 'disputesAnalyst');
  if (candidate === undefined) throw new Error('no disputes analyst');
  s = run(s, 'hire', { candidateId: candidate.id });
  // Payments waiting, so the queue shows cards too.
  return tick(s, 20_000, PARAMS).state;
}

const ALL_MERCHANT_NAMES = new Set(Object.values(NAME_SUFFIXES).flatMap((suffixes) => NAME_PREFIXES.flatMap((p) => suffixes.map((x) => `${p} ${x}`))));
const ALL_PERSON_NAMES = new Set(GIVEN_NAMES.flatMap((g) => FAMILY_NAMES.map((f) => `${g} ${f}`)));

test('a game some days in shows only fictional names and only the last four digits of any card, on every station, book and board (R76)', async ({ page }) => {
  test.setTimeout(120_000);
  const state = grown();
  expect(state.disputes.items.length).toBeGreaterThan(0);
  expect(authorisationQueue(state).length).toBeGreaterThan(0);
  const problems = await watch(page);
  await page.goto('/off/play/');
  await page.evaluate((settings) => {
    localStorage.clear();
    localStorage.setItem('float.founder.settings', settings);
  }, DESK_2D);
  await page.reload();
  await page.getByText('Have a save code? Load it').click();
  await page.getByLabel('Paste a save code').fill(await exportCode(state));
  await page.getByRole('button', { name: 'Load save code' }).click();
  await expect(hudValue(page, 'Time')).toBeVisible();

  const opens = await page.locator('#station-list').getByRole('button', { name: /^Open / }).allTextContents();
  const stations = (await page.locator('#station-list').getByRole('button', { name: /^Open / }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? e.textContent ?? ''))).map((n) => n.replace(/^Open /, ''));
  expect(opens.length).toBeGreaterThanOrEqual(5);
  for (const want of ['Authorisation queue', 'Disputes', 'Settlement', 'Ledger', 'Staff board']) expect(stations).toContain(want);

  const shown: string[] = [];
  for (const station of stations) {
    await openFromList(page, station);
    shown.push(await page.locator('body').innerText());
  }
  const text = shown.join('\n');
  // Cards appeared, each as the last four digits only.
  const cards = [...text.matchAll(/••••\s*(\S+)/g)].map((m) => m[1]);
  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) expect(card).toMatch(/^\d{4}(?!\d)/);
  expect(cardNumberLikeRuns(text)).toEqual([]);
  expect(realNamesIn(text)).toEqual([]);
  // Every merchant and person the game shows is one of the fictional names.
  for (const m of state.merchants) expect(ALL_MERCHANT_NAMES.has(m.name)).toBe(true);
  for (const m of state.staff.members) expect(ALL_PERSON_NAMES.has(m.name)).toBe(true);
  expect(text).toContain(state.merchants[0].name);
  expect(text).toContain(state.staff.members[0].name);
  expect(problems).toEqual([]);
});
