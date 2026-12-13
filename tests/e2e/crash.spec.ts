// The crash recovery screen (R83), in a real browser on the production build. An unhandled error
// or promise rejection, raised in a script the site serves as any error in the game's own code would
// be, stops the game; one raised by a script the game did not load (an in-app browser's, an
// extension's) lets play go on (F3). A stopped game: game time and saving stop, and the recovery screen replaces play. It reloads from the last
// save, and its "Copy error report" copies a report holding only the error, the build id, the
// browser's name and version, and the seed; nothing is sent anywhere. Driven through roles and
// labels, as the other e2e tests are; the build carries no test hook for it (R78).
import { expect, test, type Page, type Request } from '@playwright/test';
import { browserOf } from '../../src/app/errors.ts';
import { PARAMS } from '../../src/params/params.ts';
import { exportCode } from '../../src/save/code.ts';
import { BUILD_ID } from '../../src/save/serialise.ts';
import { createInitialState } from '../../src/sim/state.ts';
import { AGAIN_TEXT, COPY_REPORT_TEXT, CRASH_HEADING, NO_SAVE_TEXT, RELOAD_TEXT, REPORT_COPIED_TEXT, START_AGAIN_TEXT, TITLE_TEXT } from '../../src/ui/crash.ts';
import { expectCompanyName, hudValue } from '../app/hud-locator.ts';

const PREVIEW = '/off/play/';
const DESK_2D = JSON.stringify({ version: 1, desk2d: true, reducedMotion: false, fov: 75, quality: 'auto', sound: false });
const SEED = 424_242;
const NAME = 'Crash Ltd';

declare global {
  interface Window {
    __copied?: string[];
  }
}

/** A clipboard that keeps what is written to it, so every browser profile can read the copy back. */
async function keepClipboard(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'clipboard', {
      configurable: true,
      get: () => ({
        writeText: async (text: string) => {
          window.__copied = [...(window.__copied ?? []), text];
        },
      }),
    });
  });
}

/** The title screen with nothing saved, and the 2D desk on unless `desk2d` is false. */
async function openFresh(page: Page, desk2d = true): Promise<void> {
  await page.goto(PREVIEW);
  await page.evaluate((settings) => {
    localStorage.clear();
    sessionStorage.clear();
    if (settings !== null) localStorage.setItem('float.founder.settings', settings);
  }, desk2d ? DESK_2D : null);
  await page.reload();
}

/** Plays a game with a known seed and company name, loaded as a save code from the title screen. */
async function playKnownGame(page: Page): Promise<void> {
  const code = await exportCode({ ...createInitialState(SEED, PARAMS), companyName: NAME });
  await page.getByText('Have a save code? Load it').click();
  await page.getByLabel('Paste a save code').fill(code);
  await page.getByRole('button', { name: 'Load save code' }).click();
  await expect(hudValue(page, 'Time')).toBeVisible();
}

const PROBE = {
  error: "setTimeout(function day() { throw new TypeError('Cannot read the day'); }, 0);",
  rejection: "void Promise.reject(new RangeError('Settlement refused'));",
  hostile: "setTimeout(function hostile() { throw new Proxy({}, { get: function () { throw new Error('getter'); } }); }, 0);",
} as const;

/**
 * Raises an unhandled error or rejection, outside any handler, in a script the site serves, as a
 * fault in the game's own code would be. The script is answered by the test, not built into the game.
 */
async function crash(page: Page, how: keyof typeof PROBE = 'error'): Promise<void> {
  await page.route('**/assets/crash-probe.js*', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: PROBE[new URL(route.request().url()).searchParams.get('kind') as keyof typeof PROBE] }),
  );
  const src = new URL(`assets/crash-probe.js?kind=${how}&n=${Date.now()}`, page.url()).href;
  await page.evaluate((url) => {
    const script = document.createElement('script');
    script.src = url;
    document.head.append(script);
  }, src);
}

/** Raises an unhandled error and rejection from the page itself, as an in-app browser's injected script does. */
async function injectedFault(page: Page): Promise<void> {
  await page.evaluate(() => {
    setTimeout(() => {
      throw new TypeError('webkit.messageHandlers is undefined');
    }, 0);
    void Promise.reject(new Error('bridge not ready'));
    void Promise.reject(undefined);
  });
}

const screen = (page: Page) => page.getByRole('alertdialog', { name: CRASH_HEADING });
const reportBox = (page: Page) => screen(page).getByRole('textbox', { name: 'Error report' });
const savedKeys = (page: Page) =>
  page.evaluate(() =>
    Object.keys(localStorage)
      .filter((k) => k.startsWith('float.founder.save'))
      .sort()
      .map((k) => [k, localStorage.getItem(k)]),
  );

/** Checks the report holds the error, the build id, the browser and the seed, and nothing else. */
async function expectReport(page: Page, firstLine: string, seed: string): Promise<string> {
  const report = await reportBox(page).inputValue();
  const lines = report.split('\n');
  const browser = browserOf(await page.evaluate(() => navigator.userAgent));
  expect(browser).not.toBe('Unknown browser');
  expect(lines[0]).toBe(firstLine);
  expect(lines.slice(-3)).toEqual([`Build: ${BUILD_ID}`, `Browser: ${browser}`, `Seed: ${seed}`]);
  // Between them only the error's stack frames.
  for (const frame of lines.slice(1, -3)) expect(frame).toMatch(/^ {2}\S/);
  // Nothing of the player's: not the company name, not the user agent.
  expect(report).not.toContain(NAME);
  expect(report).not.toContain(await page.evaluate(() => navigator.userAgent));
  return report;
}

test('an unhandled error stops the game and shows the recovery screen, whose report copies the error, build, browser and seed and is sent nowhere (R83)', async ({ page }) => {
  await keepClipboard(page);
  await openFresh(page);
  await playKnownGame(page);
  // Game time runs before the crash.
  const time = hudValue(page, 'Time');
  const first = await time.textContent();
  await expect.poll(async () => time.textContent(), { timeout: 10_000 }).not.toBe(first);
  const requests: Request[] = [];
  page.on('request', (r) => requests.push(r));

  await crash(page);
  await expect(screen(page)).toBeVisible();
  await expect(screen(page).getByRole('heading', { name: CRASH_HEADING })).toBeFocused();
  await expect(screen(page)).toContainText('Nothing has been sent anywhere');
  // The screen replaces play: the desk, its status and its stations are gone.
  await expect(page.getByRole('region', { name: 'Status' })).toHaveCount(0);
  await expect(page.locator('#app > *')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Open Authorisation' })).toHaveCount(0);
  const report = await expectReport(page, 'Error: TypeError: Cannot read the day', String(SEED));

  // The game has stopped: no save is written while the screen shows, even as the page hides.
  const before = await savedKeys(page);
  expect(before.length).toBeGreaterThan(0);
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  expect(await savedKeys(page)).toEqual(before);

  // Copy error report copies exactly the report shown, and says so.
  await screen(page).getByRole('button', { name: COPY_REPORT_TEXT }).click();
  await expect(screen(page).getByRole('status')).toHaveText(REPORT_COPIED_TEXT);
  expect(await page.evaluate(() => window.__copied)).toEqual([report]);
  // Nothing went anywhere: no request at all since the crash, but the test's own script that raised it.
  expect(requests.map((r) => r.url()).filter((u) => !u.includes('/assets/crash-probe.js?'))).toEqual([]);
});

test('an unhandled promise rejection stops the game too (R83)', async ({ page }) => {
  await openFresh(page);
  await playKnownGame(page);
  await crash(page, 'rejection');
  await expect(screen(page)).toBeVisible();
  await expectReport(page, 'Error: RangeError: Settlement refused', String(SEED));
});

test('the recovery screen reloads from the last save, straight into play (R83, R65)', async ({ page }) => {
  await openFresh(page);
  await playKnownGame(page);
  await crash(page);
  await expect(screen(page)).toBeVisible();
  // It names the save the reload picks up, as the title screen's Continue would.
  const line = screen(page).getByText(/^Saved in this browser: /);
  await expect(line).toHaveText(new RegExp(`^Saved in this browser: ${NAME}, Day 1 · \\d\\d:\\d\\d$`));
  const savedAt = ((await line.textContent()) ?? '').replace(`Saved in this browser: ${NAME}, `, '');

  await screen(page).getByRole('button', { name: RELOAD_TEXT }).click();
  // Straight into the saved game: no title screen, no tutorial, the same company.
  await expect(hudValue(page, 'Time')).toBeVisible();
  await expect(screen(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Start' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Skip tutorial' })).toHaveCount(0);
  // The game picks up at the saved time: the clock reads that time or a few minutes on.
  const minutes = (t: string) => {
    const m = /^Day (\d+) · (\d\d):(\d\d)$/.exec(t);
    if (m === null) throw new Error(`not a game time: ${t}`);
    return (Number(m[1]) - 1) * 24 * 60 + Number(m[2]) * 60 + Number(m[3]);
  };
  const now = minutes(((await hudValue(page, 'Time').textContent()) ?? '').trim());
  expect(now).toBeGreaterThanOrEqual(minutes(savedAt));
  expect(now).toBeLessThanOrEqual(minutes(savedAt) + 30);
  await expectCompanyName(page, NAME);

  // The mark is used up: a later reload stops at the title screen, offering Continue.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible();
});

test('with no save in this browser, the recovery screen starts again from the title screen (R83, R71)', async ({ page }) => {
  await openFresh(page);
  // Every write of a save is refused, as when storage is full.
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key.startsWith('float.founder.save')) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      return setItem.call(this, key, value);
    };
  });
  await page.reload();
  await playKnownGame(page);
  await crash(page);
  await expect(screen(page)).toBeVisible();
  await expect(screen(page)).toContainText(NO_SAVE_TEXT);
  await expect(screen(page).getByRole('button', { name: RELOAD_TEXT })).toHaveCount(0);
  await screen(page).getByRole('button', { name: START_AGAIN_TEXT }).click();
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue' })).toHaveCount(0);
});

test('in the 3D view the recovery screen covers the page and the 3D view stops (R83, R86)', async ({ page }) => {
  await openFresh(page, false);
  await playKnownGame(page);
  await crash(page);
  await expect(screen(page)).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.dataset.scene)).toBe('none');
  // Topmost at the centre and at the corners of the viewport.
  const covered = await page.evaluate(() => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    return [
      [w / 2, h / 2],
      [2, 2],
      [w - 2, h - 2],
    ].every(([x, y]) => document.elementFromPoint(x, y)?.closest('.crash') !== null);
  });
  expect(covered).toBe(true);
  // Its buttons are touch targets of at least 44 × 44 CSS px (R6).
  for (const name of [RELOAD_TEXT, COPY_REPORT_TEXT]) {
    const box = await screen(page).getByRole('button', { name }).boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
});

test('two tabs on one save: a crash in one writes nothing, the other plays and saves on, and the reload picks up its later save (R83, R72)', async ({ context }) => {
  const a = await context.newPage();
  await openFresh(a);
  await playKnownGame(a);
  await crash(a);
  await expect(screen(a)).toBeVisible();
  const atCrash = await savedKeys(a);

  // The second tab continues the same save and plays on; the crashed tab writes nothing meanwhile.
  const b = await context.newPage();
  await b.goto(PREVIEW);
  await b.getByRole('button', { name: 'Continue' }).click();
  const time = hudValue(b, 'Time');
  const first = await time.textContent();
  await expect.poll(async () => time.textContent(), { timeout: 10_000 }).not.toBe(first);
  await b.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await expect.poll(async () => savedKeys(b)).not.toEqual(atCrash);
  await expect(screen(a)).toBeVisible();
  const bTime = ((await time.textContent()) ?? '').trim();
  await b.close();
  const afterB = await savedKeys(a);

  // The crashed tab's reload continues the second tab's later save, not the one it crashed in.
  await screen(a).getByRole('button', { name: RELOAD_TEXT }).click();
  await expect(hudValue(a, 'Time')).toBeVisible();
  await expectCompanyName(a, NAME);
  const minutes = (t: string) => {
    const m = /^Day (\d+) · (\d\d):(\d\d)$/.exec(t);
    if (m === null) throw new Error(`not a game time: ${t}`);
    return (Number(m[1]) - 1) * 24 * 60 + Number(m[2]) * 60 + Number(m[3]);
  };
  expect(minutes(((await hudValue(a, 'Time').textContent()) ?? '').trim())).toBeGreaterThanOrEqual(minutes(bTime));
  expect(afterB).not.toEqual(atCrash);
});

test('a thrown value whose getters throw still reaches the recovery screen (R83)', async ({ page }) => {
  await openFresh(page);
  await playKnownGame(page);
  await crash(page, 'hostile');
  await expect(screen(page)).toBeVisible();
  await expectReport(page, 'Error: Unknown error', String(SEED));
});

test('an error or rejection from a script the game did not load, such as an in-app browser injects, lets play go on (F3)', async ({ page }) => {
  await openFresh(page);
  await playKnownGame(page);
  await injectedFault(page);
  await page.waitForTimeout(500);
  await expect(screen(page)).toHaveCount(0);
  // Game time still runs, and a fault in the game's own script still stops it.
  const time = hudValue(page, 'Time');
  const first = await time.textContent();
  await expect.poll(async () => time.textContent(), { timeout: 10_000 }).not.toBe(first);
  await crash(page);
  await expect(screen(page)).toBeVisible();
});

test('a save that stops the game again after its reload is no trap: the screen says so and goes back to the title screen (F3)', async ({ page }) => {
  await openFresh(page);
  await playKnownGame(page);
  await crash(page);
  await expect(screen(page)).toBeVisible();
  // The first time the title screen is offered after the reload.
  await expect(screen(page).getByRole('button')).toHaveText([RELOAD_TEXT, TITLE_TEXT, COPY_REPORT_TEXT]);
  await screen(page).getByRole('button', { name: RELOAD_TEXT }).click();
  await expect(hudValue(page, 'Time')).toBeVisible();
  // It stops again: now the screen says so and puts the title screen first.
  await crash(page);
  await expect(screen(page)).toBeVisible();
  await expect(screen(page)).toContainText(AGAIN_TEXT);
  await expect(screen(page).getByRole('button')).toHaveText([TITLE_TEXT, RELOAD_TEXT, COPY_REPORT_TEXT]);
  await screen(page).getByRole('button', { name: TITLE_TEXT }).click();
  // The title screen, with the save kept for Continue, and New game and a save code on offer.
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'New game' })).toBeVisible();
  await expect(screen(page)).toHaveCount(0);
});
