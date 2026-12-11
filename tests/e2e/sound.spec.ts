// Sound in a real browser (R14, R74, R81), on desktop, Pixel 7 and the iPhone profile. The game
// starts muted and fetches no audio; one tap or click on a sound control (on the title screen, or at
// the head of the status) turns it on, the room tone loops and settlement plays its cue; the choice
// is kept on this device across a reload, either way; a menu or a hidden page silences it; and every
// audio file comes from the site's own origin. The page carries no test hooks (R78): this file
// watches Web Audio from outside, with an init script that records each AudioContext and each sound
// started.
import { cpSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, test, type Page, type Request } from '@playwright/test';
import { buildSite } from '../../scripts/build.ts';
import { DEFAULT_FLAGS } from '../../src/params/flags.ts';
import { collapseStatus, expandStatus } from '../app/hud-locator.ts';
import { openFromList } from '../app/stations.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

const PREVIEW = '/off/play/';
const SITE = resolve(import.meta.dirname, '../../.e2e-site');
const SOUND_OFF = 'sound-off-desktop';
const SETTINGS_KEY = 'float.founder.settings';

interface Watch {
  contexts: number;
  states: string[];
  starts: { loop: boolean; seconds: number }[];
}

declare global {
  interface Window {
    __sound: { contexts: AudioContext[]; starts: { loop: boolean; seconds: number }[] };
  }
}

async function instrument(page: Page) {
  await page.addInitScript(() => {
    const record: Window['__sound'] = { contexts: [], starts: [] };
    window.__sound = record;
    const Base = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Base === undefined) return;
    class Watched extends Base {
      constructor(...args: ConstructorParameters<typeof AudioContext>) {
        super(...args);
        record.contexts.push(this);
      }
    }
    window.AudioContext = Watched;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...args: Parameters<AudioBufferSourceNode['start']>) {
      record.starts.push({ loop: this.loop, seconds: this.buffer?.duration ?? 0 });
      return start.apply(this, args);
    };
  });
}

function watch(page: Page): Promise<Watch> {
  return page.evaluate(() => ({
    contexts: window.__sound.contexts.length,
    states: window.__sound.contexts.map((c) => c.state),
    starts: [...window.__sound.starts],
  }));
}

function audioRequests(page: Page): Request[] {
  const seen: Request[] = [];
  page.on('request', (r) => {
    if (/\.(wav|mp3|ogg|m4a|aac|opus|flac|webm)(\?|$)/i.test(r.url()) || r.resourceType() === 'media') seen.push(r);
  });
  return seen;
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

/** A fresh device: no settings record and no save, in the 2D desk or the 3D view. */
async function fresh(page: Page, settings: object | null = null, at = PREVIEW) {
  await page.goto(at);
  await page.evaluate(
    ({ key, settings }) => {
      localStorage.clear();
      if (settings !== null) localStorage.setItem(key, JSON.stringify(settings));
    },
    { key: SETTINGS_KEY, settings },
  );
  await page.reload();
}

const stored = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as { sound?: boolean } | null, SETTINGS_KEY);

const titleSound = (page: Page) => page.getByRole('region', { name: 'Fintech founder' }).getByRole('button', { name: 'Sound', exact: true });
const statusSound = (page: Page) => page.getByRole('region', { name: 'Status' }).getByRole('button', { name: 'Sound', exact: true });

const press = (page: Page, isMobile: boolean, name: 'Start' | 'Continue') => (isMobile ? page.getByRole('button', { name, exact: true }).tap() : page.getByRole('button', { name, exact: true }).click());

/** Running and the room tone started, looping, once. */
async function expectAudible(page: Page) {
  await expect.poll(async () => (await watch(page)).states).toEqual(['running']);
  await expect.poll(async () => (await watch(page)).starts.filter((s) => s.loop)).toEqual([{ loop: true, seconds: expect.closeTo(4, 1) }]);
}

async function expectSilent(page: Page) {
  const w = await watch(page);
  // Never set up, or set up and suspended.
  expect(w.states.every((s) => s === 'suspended'), JSON.stringify(w.states)).toBe(true);
}

test('a new game starts muted, with a Sound control on the title screen and in the status, and fetches no audio (R14, R3)', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await instrument(page);
  const audio = audioRequests(page);
  await fresh(page);
  await expect(titleSound(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(titleSound(page)).toContainText('Off');
  await press(page, isMobile, 'Start');
  await skipTutorial(page, isMobile ? 'tap' : 'click');
  await expandStatus(page);
  await expect(statusSound(page)).toBeVisible();
  await expect(statusSound(page)).toHaveAttribute('aria-pressed', 'false');
  // Some play passes, muted: nothing set up, nothing fetched.
  await page.waitForTimeout(1500);
  expect((await watch(page)).contexts).toBe(0);
  expect(audio.map((r) => r.url())).toEqual([]);
  expect(await stored(page)).toBeNull();
  expect(errors).toEqual([]);
});

test('one tap on the title screen turns the sound on and keeps the choice; the room tone plays once play starts, from this origin (R14, R74)', async ({ page, isMobile, baseURL }) => {
  const errors = watchErrors(page);
  await instrument(page);
  const audio = audioRequests(page);
  await fresh(page);
  if (isMobile) await titleSound(page).tap();
  else await titleSound(page).click();
  await expect(titleSound(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(titleSound(page)).toContainText('On');
  expect(await stored(page)).toMatchObject({ version: 1, sound: true });
  // On the title screen the world is not live yet: set up, but silent.
  await expect.poll(async () => (await watch(page)).contexts).toBe(1);
  await expectSilent(page);
  await press(page, isMobile, 'Start');
  await skipTutorial(page, isMobile ? 'tap' : 'click');
  await expectAudible(page);
  // The status's control shows the same choice.
  await expandStatus(page);
  await expect(statusSound(page)).toHaveAttribute('aria-pressed', 'true');
  // Self-hosted: three files of the game's own, each fetched once from the site's origin, as audio.
  await expect.poll(() => audio.length).toBe(3);
  const origin = new URL(baseURL as string).origin;
  for (const r of audio) {
    expect(new URL(r.url()).origin).toBe(origin);
    expect(new URL(r.url()).pathname).toMatch(/^\/off\/play\/assets\/(ambient|alert|till)-[\w-]+\.wav$/);
    const res = await r.response();
    expect(res?.status()).toBe(200);
    expect(res?.headers()['content-type']).toBe('audio/wav');
  }
  expect(new Set(audio.map((r) => new URL(r.url()).pathname.replace(/-[\w-]+\.wav$/, ''))).size).toBe(3);
  expect(errors).toEqual([]);
});

test('in play, one tap on the status Sound control turns it on and a second turns it off, each kept on this device (R14)', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await instrument(page);
  await fresh(page);
  await press(page, isMobile, 'Start');
  await skipTutorial(page, isMobile ? 'tap' : 'click');
  // In the compact layout the control heads the full status, which the bar opens.
  await expandStatus(page);
  const control = statusSound(page);
  if (isMobile) await control.tap();
  else await control.click();
  await expect(control).toHaveAttribute('aria-pressed', 'true');
  await expect(control).toContainText('On');
  expect(await stored(page)).toMatchObject({ sound: true });
  await expectAudible(page);
  if (isMobile) await control.tap();
  else await control.click();
  await expect(control).toHaveAttribute('aria-pressed', 'false');
  await expect(control).toContainText('Off');
  expect(await stored(page)).toMatchObject({ sound: false });
  await expect.poll(async () => (await watch(page)).states).toEqual(['suspended']);
  // The other settings in the record are kept as they were.
  expect(await stored(page)).toEqual({ version: 1, desk2d: false, reducedMotion: false, fov: 75, quality: 'auto', sound: false });
  await collapseStatus(page);
  expect(errors).toEqual([]);
});

test('the choice is remembered on this device: on after a reload plays again on Continue, and off after a reload stays silent and fetches nothing (R14)', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await instrument(page);
  await fresh(page);
  await titleSound(page).click();
  await press(page, isMobile, 'Start');
  await skipTutorial(page, isMobile ? 'tap' : 'click');
  await expectAudible(page);
  // Let the first save land, so the title screen offers Continue.
  await page.waitForTimeout(300);
  await page.reload();
  await expect(titleSound(page)).toHaveAttribute('aria-pressed', 'true');
  await press(page, isMobile, 'Continue');
  await expectAudible(page);
  await expandStatus(page);
  await statusSound(page).click();
  await expect(statusSound(page)).toHaveAttribute('aria-pressed', 'false');

  const audio = audioRequests(page);
  await page.reload();
  await expect(titleSound(page)).toHaveAttribute('aria-pressed', 'false');
  await press(page, isMobile, 'Continue');
  await expect(page.getByRole('region', { name: 'Status' })).toBeVisible();
  await page.waitForTimeout(1000);
  expect((await watch(page)).contexts).toBe(0);
  expect(audio).toEqual([]);
  expect(errors).toEqual([]);
});

test('the pause menu and a hidden page silence the sound, and play brings it back (R14, R16)', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await instrument(page);
  await fresh(page, { version: 1, desk2d: false, reducedMotion: false, fov: 75, quality: 'auto', sound: true });
  await expect(titleSound(page)).toHaveAttribute('aria-pressed', 'true');
  await press(page, isMobile, 'Start');
  await skipTutorial(page, isMobile ? 'tap' : 'click');
  await expectAudible(page);
  await page.getByRole('region', { name: 'Status' }).getByRole('button', { name: 'Pause' }).click();
  const menu = page.getByRole('dialog', { name: 'Paused' });
  await expect(menu).toBeVisible();
  await expect.poll(async () => (await watch(page)).states).toEqual(['suspended']);
  await menu.getByRole('button', { name: 'Resume' }).click();
  await expect.poll(async () => (await watch(page)).states).toEqual(['running']);
  // The page hidden, as when the player switches app.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(async () => (await watch(page)).states).toEqual(['suspended']);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(async () => (await watch(page)).states).toEqual(['running']);
  // The room tone was started once and carried on: never a second loop on top.
  expect((await watch(page)).starts.filter((s) => s.loop)).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('running settlement plays the till cue once, with the sound on; muted, the same plays nothing (R14)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the cue is the same code on every profile; the phone profiles prove the control and the tone');
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  await instrument(page);
  const run = async (sound: boolean) => {
    await fresh(page, { version: 1, desk2d: true, reducedMotion: false, fov: 75, quality: 'auto', sound });
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await skipTutorial(page);
    await openFromList(page, 'Authorisation queue');
    const payment = page.getByRole('region', { name: 'Authorisation queue' }).getByRole('article').first();
    await expect(payment).toBeVisible({ timeout: 40_000 });
    await payment.getByRole('button', { name: 'Approve' }).click();
    await openFromList(page, 'Settlement');
    const panel = page.getByRole('region', { name: 'Settlement' });
    if (sound) await expectAudible(page);
    const before = (await watch(page)).starts.filter((s) => !s.loop).length;
    await panel.getByRole('button', { name: 'Run settlement' }).click();
    await expect(panel.getByText(/^Ran today at /)).toBeVisible();
    await page.waitForTimeout(300);
    return { cues: (await watch(page)).starts.filter((s) => !s.loop).slice(before), contexts: (await watch(page)).contexts };
  };
  const on = await run(true);
  // The till: about 0.6 s long, played once.
  expect(on.cues).toEqual([{ loop: false, seconds: expect.closeTo(0.6, 1) }]);
  const off = await run(false);
  expect(off).toEqual({ cues: [], contexts: 0 });
  expect(errors).toEqual([]);
});

test('in the compact layout the Sound control stays inside the full status: nothing is added to the slim bar or over the view while it is folded (R84, R85)', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the compact layout on the phone profiles');
  await instrument(page);
  await fresh(page);
  await press(page, isMobile, 'Start');
  await skipTutorial(page, 'tap');
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'compact');
  await expect(statusSound(page)).toBeHidden();
  const inBar = await page.evaluate(() => document.querySelector('.slim-bar .sound-control') !== null);
  expect(inBar).toBe(false);
  await expandStatus(page);
  const box = await statusSound(page).boundingBox();
  expect(box).not.toBeNull();
  // A full touch target, below the slim bar.
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
  expect(box!.y).toBeGreaterThanOrEqual(56);
  await collapseStatus(page);
  await expect(statusSound(page)).toBeHidden();
});

test.describe('a build with sound switched off (R81: FLOAT_FLAG_SOUND=off)', () => {
  // Built into its own folder under .e2e-site; desktop only, since the flag is read once at boot
  // and the same on every profile.
  // eslint-disable-next-line no-empty-pattern -- Playwright reads the fixtures a hook asks for from its first argument.
  test.beforeAll(async ({}, info) => {
    if (info.project.name !== 'desktop') return;
    test.setTimeout(180_000);
    const docs = join(SITE, SOUND_OFF);
    rmSync(docs, { recursive: true, force: true });
    cpSync(resolve(import.meta.dirname, '../../docs'), docs, { recursive: true, filter: (src) => !/[\\/]docs[\\/](play|holding|assets)([\\/]|$)/.test(src) });
    await buildSite({ docsDir: docs, flags: { ...DEFAULT_FLAGS, launch: false, sound: false }, logLevel: 'silent' });
  });

  test('has no sound control and makes no sound, even with sound on in the stored settings, and plays on (R81)', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'built once, for the desktop project');
    const errors = watchErrors(page);
    await instrument(page);
    const audio = audioRequests(page);
    await fresh(page, { version: 1, desk2d: false, reducedMotion: false, fov: 75, quality: 'auto', sound: true }, `/${SOUND_OFF}/play/`);
    await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sound', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await skipTutorial(page);
    await expect(page.getByRole('region', { name: 'Status' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sound', exact: true })).toHaveCount(0);
    await page.waitForTimeout(1500);
    expect((await watch(page)).contexts).toBe(0);
    expect(audio).toEqual([]);
    // The stored choice is left as it was, for a build that has sound.
    expect(await stored(page)).toMatchObject({ sound: true });
    expect(errors).toEqual([]);
  });
});

test('two tabs on one device follow each other: a choice in one shows in the other, and 20 rounds of both tapping at once never leave them disagreeing (R14, R72)', async ({ context }, info) => {
  test.skip(info.project.name !== 'desktop', 'storage events are the same on every profile');
  test.setTimeout(120_000);
  const a = await context.newPage();
  const b = await context.newPage();
  const errors = [...watchErrors(a), ...watchErrors(b)];
  await fresh(a);
  await b.goto(PREVIEW);
  await titleSound(a).click();
  await expect(titleSound(b)).toHaveAttribute('aria-pressed', 'true');
  await titleSound(b).click();
  await expect(titleSound(a)).toHaveAttribute('aria-pressed', 'false');
  expect(await stored(a)).toMatchObject({ sound: false });
  // Both tap at the same moment, 20 times: the two controls and the stored record always agree.
  const pressed = (p: Page) => titleSound(p).getAttribute('aria-pressed');
  const tapAt = (p: Page, at: number) =>
    p.evaluate(
      (at) =>
        new Promise<void>((done) =>
          setTimeout(() => {
            (document.querySelector('.title .sound-control') as HTMLButtonElement).click();
            done();
          }, at - Date.now()),
        ),
      at,
    );
  const agree = async () => {
    const s = String((await stored(a))?.sound);
    return [await pressed(a), await pressed(b)].every((x) => x === s);
  };
  for (let round = 0; round < 20; round++) {
    const at = Date.now() + 150;
    await Promise.all([tapAt(a, at), tapAt(b, at)]);
    await expect.poll(agree, { message: `round ${round}` }).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('a browser that refuses an AudioContext: the Sound tap is kept, nothing crashes, and play goes on silent (R14, R83)', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => {
    const refuse = class {
      constructor() {
        throw new DOMException('The number of hardware contexts provided (6) is greater than or equal to the maximum bound (6).', 'NotSupportedError');
      }
    };
    (window as unknown as { AudioContext: unknown }).AudioContext = refuse;
    (window as unknown as { webkitAudioContext: unknown }).webkitAudioContext = refuse;
  });
  await fresh(page);
  if (isMobile) await titleSound(page).tap();
  else await titleSound(page).click();
  await expect(titleSound(page)).toHaveAttribute('aria-pressed', 'true');
  expect(await stored(page)).toMatchObject({ sound: true });
  await press(page, isMobile, 'Start');
  await skipTutorial(page, isMobile ? 'tap' : 'click');
  await expect(page.getByRole('region', { name: 'Status' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /went wrong/i })).toHaveCount(0);
  await expandStatus(page);
  if (isMobile) await statusSound(page).tap();
  else await statusSound(page).click();
  await expect(statusSound(page)).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});
