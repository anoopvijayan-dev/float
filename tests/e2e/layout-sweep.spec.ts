// The seeded viewport sweep for P16, in the phone (Pixel 7) and iPhone projects, in the 3D view: the
// iPhone project runs on real WebKit when it is installed (playwright.config.ts). The viewports are
// each project's own in both orientations, the corners of P16's two ranges (360–799 wide by 560–1,200
// tall, and 640–1,000 wide by 280–499 tall) and seeded sizes inside them. At each, in four states:
//  - nothing open: nothing but the crosshair is drawn over the clear area, by hit-testing points in
//    it; only the slim bar, the Stations control, the notice slot and the stick outside it; the stick
//    topmost at its centre;
//  - the full status expanded: it stays expanded through every change, with its figures showing;
//  - a station panel open: it stays open, with keyboard focus on the same control;
//  - several game-raised items waiting (a real game near day 3's cutoff, carried in by save code):
//    as nothing open, with the slot counting the rest.
// In every state the slim bar is on the top edge, at most 56 CSS px tall, with Time, Cash and the
// Settlement cutoff whole, and every control drawn is at least 44 × 44 CSS px. The iPhone profile's
// portrait and landscape screens are saved to test-results/evidence/ for the verify evidence.
import { mkdirSync } from 'node:fs';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { PARAMS } from '../../src/params/params.ts';
import { exportCode } from '../../src/save/code.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { expandStatus, hudValue, statusToggle } from '../app/hud-locator.ts';
import { noticeSlot, openFromList, openNotice } from '../app/stations.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';
import { CHROMIUM_3D_LAUNCH, frames, overViewProblems, type Viewport } from '../ui/sheets-check.ts';

test.use({
  launchOptions: [async ({ browserName }: { browserName: string }, use: (v: object) => Promise<void>) => use(browserName === 'chromium' ? CHROMIUM_3D_LAUNCH : {}), { scope: 'worker' }] as never,
});

const PREVIEW = '/off/play/';
const SEED = 1642;
const SEEDED_PER_RANGE = 10;
const EVIDENCE = 'test-results/evidence';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** P16's ranges: portrait-ish and landscape-ish compact viewports, inclusive. */
const RANGES = [
  { width: [360, 799], height: [560, 1200] },
  { width: [640, 1000], height: [280, 499] },
] as const;

/** The project's own viewport in both orientations, every corner of both ranges, then seeded sizes. */
function sweepViewports(own: Viewport, seed: number, perRange: number): Viewport[] {
  const long = Math.max(own.width, own.height);
  const short = Math.min(own.width, own.height);
  const out: Viewport[] = [{ width: short, height: long }, { width: long, height: short }];
  for (const r of RANGES) for (const width of r.width) for (const height of r.height) out.push({ width, height });
  const rand = mulberry32(seed);
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
  for (const r of RANGES) for (let i = 0; i < perRange; i++) out.push({ width: int(r.width[0], r.width[1]), height: int(r.height[0], r.height[1]) });
  return out;
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

/** The slim bar and the controls drawn: what is wrong now, as lines of text; [] when nothing is. */
function barAndTargetProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problems: string[] = [];
    if (document.documentElement.dataset.layout !== 'compact') problems.push(`layout ${document.documentElement.dataset.layout}`);
    const bar = document.querySelector('.slim-bar') as HTMLElement | null;
    if (bar === null || bar.getClientRects().length === 0) return [...problems, 'no slim bar'];
    const b = bar.getBoundingClientRect();
    // These profiles have no safe area, so below it is the top edge.
    if (Math.abs(b.top) > 0.5) problems.push(`bar top ${b.top}`);
    if (b.height > 56) problems.push(`bar height ${b.height}`);
    const pause = (bar.querySelector('.pause') as HTMLElement).getBoundingClientRect();
    for (const cls of ['time', 'cash', 'cutoff']) {
      const dd = document.querySelector(`.slim > .${cls} > dd`) as HTMLElement | null;
      if (dd === null) {
        problems.push(`no ${cls}`);
        continue;
      }
      const r = dd.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || (dd.textContent ?? '') === '') problems.push(`${cls} not drawn`);
      if (r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) problems.push(`${cls} outside the bar`);
      if (r.left < pause.right - 0.5) problems.push(`${cls} under the pause control`);
      if (r.right > innerWidth + 0.5) problems.push(`${cls} past the viewport`);
      if (new Set([...dd.getClientRects()].map((x) => Math.round(x.top))).size !== 1) problems.push(`${cls} on more than one line`);
      const group = dd.parentElement as HTMLElement;
      if (group.scrollWidth > group.clientWidth + 0.5) problems.push(`${cls} clipped`);
      // On top where it is drawn: nothing the player opened covers it.
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (top === null || !bar.contains(top)) problems.push(`${cls} covered`);
    }
    // Every control drawn, in the view or a sheet, is a full touch target; a checkbox's is its label.
    const controls = document.querySelectorAll('button, a[href], input, select, textarea, summary, [role="button"], .stick');
    for (const el of controls) {
      const input = el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio');
      const target = input ? (el.closest('label') ?? el) : el;
      const r = target.getBoundingClientRect();
      const s = getComputedStyle(target);
      if (r.width === 0 || r.height === 0 || s.visibility !== 'visible') continue;
      if (r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) continue;
      // A control inside a scroll container but scrolled out of its box is not drawn.
      let clipped = false;
      for (let p = target.parentElement; p !== null && p !== document.body; p = p.parentElement) {
        if (/(auto|scroll|hidden)/.test(getComputedStyle(p).overflowY)) {
          const c = p.getBoundingClientRect();
          if (r.bottom <= c.top || r.top >= c.bottom) clipped = true;
        }
      }
      if (clipped) continue;
      if (r.width < 44 || r.height < 44) problems.push(`small target: ${target.tagName.toLowerCase()} "${(target.textContent ?? '').trim().slice(0, 30)}" ${r.width.toFixed(1)}×${r.height.toFixed(1)}`);
    }
    return problems;
  });
}

/** A real game three days in, every payment approved and no settlement run, a few seconds before day 3's cutoff. */
async function nearCutoffCode(): Promise<string> {
  const P = PARAMS;
  let state: GameState = createInitialState(SEED, P);
  let n = 0;
  while (state.clock.day < 3 || state.clock.msIntoDay < P.clock.realMsPerBusinessDay - 4000) {
    state = tick(state, 4000, P).state;
    for (const p of authorisationQueue(state)) state = applyCommand(state, { id: `sweep-${n++}`, type: 'approvePayment', payload: { paymentId: p.id } } as Command, P).state;
  }
  return exportCode(state);
}

async function startNew(page: Page) {
  await page.goto(PREVIEW);
  await page.getByRole('button', { name: 'Start' }).tap();
  await expect(page.locator('html')).toHaveAttribute('data-scene', '3d');
  await skipTutorial(page, 'tap');
  // The time notice is the last item waiting: read and put away, so nothing waits.
  await openNotice(page, 'tap');
  await page.getByRole('button', { name: 'Got it' }).tap();
  await expect(noticeSlot(page)).toBeHidden();
}

async function startFromCode(page: Page, code: string) {
  await page.goto(PREVIEW);
  await page.getByText('Have a save code? Load it').click();
  await page.getByLabel('Paste a save code').fill(code);
  await page.getByRole('button', { name: 'Load save code' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-scene', '3d');
}

const orientationOf = (v: Viewport, own: Viewport) =>
  v.width === Math.min(own.width, own.height) && v.height === Math.max(own.width, own.height) ? 'portrait' : v.width === Math.max(own.width, own.height) && v.height === Math.min(own.width, own.height) ? 'landscape' : null;

/**
 * Saves the iPhone profile's screen in its own portrait or landscape size. Taking a screenshot,
 * WebKit's driver adds a style of its own, which the page's CSP (R77) rightly refuses and reports
 * as a console error; that report, made during the screenshot, is not the game's and is let go.
 */
async function evidence(page: Page, info: TestInfo, errors: string[], own: Viewport, size: Viewport, state: string) {
  if (!info.project.name.startsWith('iphone')) return;
  const o = orientationOf(size, own);
  if (o === null) return;
  mkdirSync(EVIDENCE, { recursive: true });
  const path = `${EVIDENCE}/${info.project.name}-${o}-${state.replace(/\s+/g, '-')}.png`;
  const before = errors.length;
  await page.screenshot({ path, caret: 'initial' });
  await info.attach(`${o}, ${state}`, { path, contentType: 'image/png' });
  const during = errors.splice(before);
  errors.push(...during.filter((e) => !/^Refused to apply a stylesheet because .* Content Security Policy\.$/.test(e)));
}

type State = 'nothing open' | 'status expanded' | 'panel open' | 'several items waiting';

/** Sweeps every size in one state; `extra` adds the state's own checks. Returns every problem found. */
async function sweep(page: Page, info: TestInfo, errors: string[], own: Viewport, sizes: Viewport[], state: State, extra: () => Promise<string[]>): Promise<string[]> {
  const failures: string[] = [];
  for (const size of sizes) {
    await page.setViewportSize(size);
    await frames(page);
    const problems = [...(await barAndTargetProblems(page)), ...(await extra())];
    if (state === 'nothing open' || state === 'several items waiting') problems.push(...(await overViewProblems(page, true)));
    if (problems.length > 0) failures.push(`${size.width}×${size.height}, ${state}: ${problems.join('; ')}`);
    await evidence(page, info, errors, own, size, state);
  }
  return failures;
}

test.describe('P16 viewport sweep', () => {
  test.skip(({ isMobile }) => !isMobile, 'P16 is swept in the phone and iPhone projects; tests/ui/sheets.e2e.ts covers a narrow desktop window');

  test(`seeded sweep (seed ${SEED}): nothing open, the status expanded and a panel open, at every compact size, keep the view clear, the bar whole, 44 px targets, and what was open open and focused (R6, R84, R85, R86, R88, P16)`, async ({ page }, info) => {
    test.setTimeout(300_000);
    const errors = watchErrors(page);
    const own = page.viewportSize()!;
    const sizes = sweepViewports(own, SEED, SEEDED_PER_RANGE);
    expect(sizes).toHaveLength(2 + 8 + 2 * SEEDED_PER_RANGE);
    await startNew(page);
    const failures: string[] = [];

    failures.push(...(await sweep(page, info, errors, own, sizes, 'nothing open', async () => [])));
    await page.setViewportSize(own);

    await expandStatus(page);
    failures.push(
      ...(await sweep(page, info, errors, own, sizes, 'status expanded', async () => {
        const out: string[] = [];
        if ((await statusToggle(page).getAttribute('aria-expanded')) !== 'true') out.push('the full status folded');
        if (!(await hudValue(page, 'Collateral').isVisible())) out.push('Collateral not showing');
        return out;
      })),
    );
    await page.setViewportSize(own);
    await statusToggle(page).tap();
    await expect(statusToggle(page)).toHaveAttribute('aria-expanded', 'false');

    await openFromList(page, 'Disputes', 'tap');
    const disputes = page.getByRole('region', { name: 'Disputes', exact: true });
    await expect(disputes).toBeFocused();
    await page.evaluate(() => ((window as unknown as { __p16Focus?: Element | null }).__p16Focus = document.activeElement));
    failures.push(
      ...(await sweep(page, info, errors, own, sizes, 'panel open', async () => {
        const out: string[] = [];
        if (!(await disputes.isVisible())) out.push('the panel closed');
        if (!(await page.evaluate(() => document.activeElement !== null && document.activeElement === (window as unknown as { __p16Focus?: Element | null }).__p16Focus))) out.push('focus moved');
        return out;
      })),
    );
    expect(failures, `${failures.length} problems`).toEqual([]);
    expect(errors).toEqual([]);
  });

  test(`seeded sweep (seed ${SEED}): with several game-raised items waiting, at every compact size, nothing but the crosshair over the clear area and the stick topmost (R85, R86, P16)`, async ({ page }, info) => {
    test.setTimeout(300_000);
    const errors = watchErrors(page);
    const own = page.viewportSize()!;
    const sizes = sweepViewports(own, SEED + 1, SEEDED_PER_RANGE);
    await startFromCode(page, await nearCutoffCode());
    // Day 3's cutoff passes: the first-hire prompt, delayed payouts and more wait in the slot.
    await expect(page.locator('.notice-slot')).toHaveAttribute('data-waiting', /^([3-9]|\d\d+)$/, { timeout: 20_000 });
    await expect(noticeSlot(page)).toContainText(/\d+ more waiting/);
    // A hiring prompt waiting holds game time (R16), but must not cover the view.
    const failures = await sweep(page, info, errors, own, sizes, 'several items waiting', async () => {
      const waiting = Number(await page.locator('.notice-slot').getAttribute('data-waiting'));
      return waiting >= 3 ? [] : [`only ${waiting} waiting`];
    });
    expect(failures, `${failures.length} problems`).toEqual([]);
    expect(errors).toEqual([]);
  });
});
