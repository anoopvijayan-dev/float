// The accessibility pass (R12). Four things are checked in a real browser, at every stage of the
// core path from the title screen to the first-review report:
// - the game is played start to finish on a desktop with the keyboard alone: every control is
//   reached with Tab and pressed with Enter or Space (or a panel's own shortcut key), its focus is
//   drawn, and no mouse event is sent;
// - axe finds no WCAG 2.2 A or AA failure (contrast, names, roles, labels) in what is on screen;
// - panel text is at least WCAG 2.2 AA contrast even over the 3D view, which axe cannot see behind:
//   each text's background is composed from the translucent layers under it, over a black and over a
//   white frame of the garage, and the worse of the two must reach 4.5:1 (3:1 for large text);
// - no outcome is shown by colour alone: everything drawn in a signal colour (any hue that is not
//   the grey text and border palette) carries words of its own, and each outcome is written out.
// The page's clock is Playwright's, so the business days to the first review pass in moments. The
// page carries no test hooks (R78): everything is found by its role and name.
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { collapseStatus, expandStatus } from '../app/hud-locator.ts';
import { INCIDENT_NOTICE_HEADING } from '../../src/ui/incident.ts';
import { openFromList, showNotice } from '../app/stations.ts';

const PREVIEW = '/off/play/';
const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

/** Plays game time on the page's clock, a slice at a time so each frame is drawn. */
async function playFor(page: Page, ms: number): Promise<void> {
  for (let left = ms; left > 0; left -= 5_000) await page.clock.runFor(Math.min(left, 5_000));
}

/** The axe rules for WCAG 2.2 A and AA that fail on what is on screen now, one line each. */
async function axeFailures(page: Page, where: string): Promise<string[]> {
  const result = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  return result.violations.flatMap((v) => v.nodes.map((n) => `${where}: ${v.id}: ${n.target.join(' ')}: ${(n.failureSummary ?? '').replace(/\s+/g, ' ')}`));
}

/**
 * Every visible text on the page whose contrast is below WCAG 2.2 AA (1.4.3), with the 3D view
 * behind it taken at its worst: the background is each translucent layer from the text up to the
 * first opaque one, laid over a black and over a white frame where none is opaque (the canvas can
 * show anything), and the lower ratio counts. Text of disabled controls is exempt, as WCAG says.
 */
function lowContrastText(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    type Rgba = [number, number, number, number];
    const rgba = (css: string): Rgba => {
      const m = /rgba?\(([^)]+)\)/.exec(css);
      if (m === null) return [0, 0, 0, 0];
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return [p[0], p[1], p[2], p[3] ?? 1];
    };
    const over = (top: Rgba, under: Rgba): Rgba => {
      const a = top[3];
      return [top[0] * a + under[0] * (1 - a), top[1] * a + under[1] * (1 - a), top[2] * a + under[2] * (1 - a), 1];
    };
    const lum = (c: Rgba) => {
      const ch = c.slice(0, 3).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    };
    const ratio = (a: Rgba, b: Rgba) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    const failures: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set<Element>();
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const el = node.parentElement;
      if (el === null || seen.has(el) || (node.textContent ?? '').trim() === '') continue;
      seen.add(el);
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (el.closest(':disabled, [aria-disabled="true"], option, select') !== null) continue;
      const box = el.getBoundingClientRect();
      // Read out, not drawn (the visually-hidden pattern).
      if (box.width <= 1 || box.height <= 1) continue;
      if (box.bottom <= 0 || box.right <= 0 || box.top >= innerHeight || box.left >= innerWidth) continue;
      const style = getComputedStyle(el);
      let fg = rgba(style.color);
      const layers: Rgba[] = [];
      let opaque = false;
      // In 3D the canvas is drawn over the page's own background, so the layers stop at the body.
      const floor = document.documentElement.dataset.scene === '3d' ? document.body : null;
      for (let at: Element | null = el; at !== null && at !== floor; at = at.parentElement) {
        const s = getComputedStyle(at);
        fg = [fg[0], fg[1], fg[2], fg[3] * Number(s.opacity)];
        const bg = rgba(s.backgroundColor);
        if (bg[3] > 0) layers.push(bg);
        if (bg[3] >= 1) {
          opaque = true;
          break;
        }
      }
      const frames: Rgba[] = opaque ? [[0, 0, 0, 1]] : [[0, 0, 0, 1], [255, 255, 255, 1]];
      const size = parseFloat(style.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      const need = large ? 3 : 4.5;
      for (const frame of frames) {
        const bg = layers.reduceRight<Rgba>((under, top) => over(top, under), frame);
        const r = ratio(over(fg, bg), bg);
        if (r < need) failures.push(`${(node.textContent ?? '').trim().slice(0, 40)}: ${r.toFixed(2)}:1 over a ${frame[0] === 0 ? 'black' : 'white'} frame (needs ${need}:1)`);
      }
    }
    return failures;
  });
}

/**
 * Everything drawn in a signal colour (a hue, not the grey palette of text, borders and panels) that
 * has no words of its own: no text inside it and no accessible name. Such a mark would say something
 * by colour alone. Focus rings are drawn in the signal colour too, so the focused control is left out.
 */
function colourOnlyMarks(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const chroma = (css: string) => {
      const m = /rgba?\(([^)]+)\)/.exec(css);
      if (m === null) return 0;
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      if ((p[3] ?? 1) === 0) return 0;
      return Math.max(p[0], p[1], p[2]) - Math.min(p[0], p[1], p[2]);
    };
    // The palette's greys reach 36 (#9fb0c3); the amber is 145 and the problem red 112.
    const SIGNAL = 60;
    const marks: string[] = [];
    for (const el of document.querySelectorAll('body *')) {
      if (el === document.activeElement || el instanceof HTMLCanvasElement) continue;
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const box = el.getBoundingClientRect();
      if (box.width <= 1 || box.height <= 1) continue;
      const s = getComputedStyle(el);
      // Coloured text is words already; a fill or a border drawn in colour is the mark to check.
      const borders = [
        [s.borderTopColor, s.borderTopWidth],
        [s.borderRightColor, s.borderRightWidth],
        [s.borderBottomColor, s.borderBottomWidth],
        [s.borderLeftColor, s.borderLeftWidth],
      ].filter(([, width]) => parseFloat(width) > 0);
      const coloured = [s.backgroundColor, ...borders.map(([colour]) => colour)].some((c) => chroma(c) >= SIGNAL);
      if (!coloured) continue;
      const words = (el.textContent ?? '').trim() !== '' || (el.getAttribute('aria-label') ?? '').trim() !== '' || el.querySelector('img[alt]:not([alt=""])') !== null;
      if (!words) marks.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`);
    }
    return marks;
  });
}

/** Runs the three on-screen checks: axe, worst-case contrast and colour-only marks. */
async function expectAccessible(page: Page, where: string): Promise<void> {
  // Let the frame settle, so a sheet that opens with a transition is checked where it stops.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const failures = [...(await axeFailures(page, where)), ...(await lowContrastText(page)).map((f) => `${where}: contrast: ${f}`), ...(await colourOnlyMarks(page)).map((m) => `${where}: colour only: ${m}`)];
  expect(failures).toEqual([]);
}

const focused = (target: Locator) => target.evaluate((el) => el === document.activeElement);

/**
 * How the focused element draws its focus (WCAG 2.4.7), or null when it is drawn well enough: an
 * outline at least 2 px wide whose colour has at least 3:1 contrast (1.4.11) with the first opaque
 * background behind the element, so it is not drawn in the panel's own colour.
 */
function badFocusRing(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (el === null || el === document.body || el === document.documentElement) return null;
    const rgb = (css: string) => {
      const m = /rgba?\(([^)]+)\)/.exec(css);
      const p = m === null ? [0, 0, 0, 0] : m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return { c: [p[0], p[1], p[2]], a: p[3] ?? 1 };
    };
    const lum = (c: number[]) => {
      const ch = c.map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    };
    const s = getComputedStyle(el);
    const name = `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30)}"`;
    const width = parseFloat(s.outlineWidth);
    if (s.outlineStyle === 'none' || width < 2) return `${name}: outline ${s.outlineStyle} ${s.outlineWidth}`;
    let behind = [11, 13, 16];
    for (let at = el.parentElement; at !== null; at = at.parentElement) {
      const bg = rgb(getComputedStyle(at).backgroundColor);
      if (bg.a >= 1) {
        behind = bg.c;
        break;
      }
    }
    const ring = rgb(s.outlineColor).c;
    const [hi, lo] = [lum(ring), lum(behind)].sort((x, y) => y - x);
    const r = (hi + 0.05) / (lo + 0.05);
    return r < 3 ? `${name}: ring ${s.outlineColor} is ${r.toFixed(2)}:1 against rgb(${behind.join(', ')})` : null;
  });
}

/**
 * Moves keyboard focus to `target` with Tab alone, as a player without a mouse does, and checks the
 * focus is drawn on every control Tab lands on along the way, the target included (WCAG 2.4.7).
 */
async function tabTo(page: Page, target: Locator, max = 400): Promise<void> {
  await expect(target).toBeVisible();
  const undrawn = new Set<string>();
  const note = async () => {
    const bad = await badFocusRing(page);
    if (bad !== null) undrawn.add(bad);
  };
  for (let i = 0; i < max && !(await focused(target)); i++) {
    await page.keyboard.press('Tab');
    await note();
  }
  expect(await focused(target), `Tab reaches ${String(target)}`).toBe(true);
  await note();
  expect([...undrawn], `focus drawn on every Tab stop on the way to ${String(target)}`).toEqual([]);
}

/** Tabs to `target` and presses it with Enter. */
async function press(page: Page, target: Locator, key = 'Enter'): Promise<void> {
  await tabTo(page, target);
  await page.keyboard.press(key);
}

/** Plays time until the tutorial prompt `name` shows in full, at most two business days. */
async function waitForPrompt(page: Page, name: string): Promise<Locator> {
  const card = page.getByRole('complementary', { name });
  for (let i = 0; i < 50 && !(await card.isVisible()); i++) await playFor(page, 5_000);
  await expect(card).toBeVisible();
  return card;
}

test.describe('keyboard alone on a desktop (R12)', () => {
  test.skip(({ isMobile }) => isMobile, 'R12 asks for keyboard-only play on desktop; phones are touch (R6)');

  test('plays the core path from the title to the first-review report with no mouse, every control reached by Tab with its focus drawn, and every screen passes axe, AA contrast and words-not-colour', async ({ page }) => {
    test.setTimeout(600_000);
    const errors = watchErrors(page);
    // Any mouse event the page receives fails the run: this player has only a keyboard.
    await page.addInitScript(() => {
      const w = window as unknown as { __mouse: number };
      w.__mouse = 0;
      for (const type of ['mousedown', 'mouseup', 'click', 'pointerdown']) {
        window.addEventListener(type, (e) => {
          // A key press on a button fires a click with no pointer behind it (detail 0); a real one has detail ≥ 1.
          if (type === 'click' && (e as MouseEvent).detail === 0) return;
          w.__mouse++;
        }, true);
      }
    });
    await page.clock.install();
    await page.goto(PREVIEW);
    await expectAccessible(page, 'title screen');
    await press(page, page.getByRole('button', { name: 'Start' }));
    await expect(page.getByRole('region', { name: 'Status' })).toBeVisible();
    // Played in the 3D view, the harder of the two presentations to reach by keyboard alone.
    await expect(page.locator('html')).toHaveAttribute('data-scene', '3d');

    // The tutorial's welcome, then each core job once, by keyboard (R61).
    await waitForPrompt(page, 'Your first day');
    await expectAccessible(page, 'tutorial welcome');
    await press(page, page.getByRole('button', { name: 'Start the tutorial' }));

    const review = await waitForPrompt(page, 'Review a payment');
    await press(page, review.getByRole('button', { name: 'Show me' }));
    const queue = page.getByRole('region', { name: 'Authorisation queue' });
    await expect(queue.getByRole('article').first()).toBeVisible();
    await expectAccessible(page, 'authorisation queue');
    // A approves the selected payment while the panel is open (R8); its outcome is written out.
    const first = queue.getByRole('article').first();
    const label = (await first.getAttribute('aria-label')) ?? '';
    await tabTo(page, first.getByRole('button', { name: 'Approve' }));
    await page.keyboard.press('a');
    await expect(queue.getByRole('article', { name: label })).toHaveCount(0);

    await press(page, page.getByRole('button', { name: 'Open Settlement', exact: true }));
    const settlement = page.getByRole('region', { name: 'Settlement' });
    await press(page, settlement.getByRole('button', { name: 'Run settlement' }));
    await expect(settlement.getByRole('button', { name: 'Run settlement' })).toBeDisabled();
    await expectAccessible(page, 'settlement after a run');

    const chargeback = await waitForPrompt(page, 'Respond to a chargeback');
    await press(page, chargeback.getByRole('button', { name: 'Show me' }));
    const disputes = page.getByRole('region', { name: 'Disputes' });
    await expect(disputes.getByRole('button', { name: 'Accept' }).first()).toBeVisible();
    await expectAccessible(page, 'a chargeback to answer');
    await press(page, disputes.getByRole('button', { name: 'Accept' }).first());
    // The outcome is said in words, not by colour.
    await expect(disputes.getByRole('region', { name: 'Outcomes', exact: true })).toContainText(/accepted/i);
    await expectAccessible(page, 'a chargeback accepted');

    // The first hire (R45, R47).
    const hirePrompt = await waitForPrompt(page, 'Make your first hire');
    await press(page, hirePrompt.getByRole('button', { name: 'Choose a hire' }));
    const hiring = page.getByRole('region', { name: 'Hiring' });
    await expectAccessible(page, 'hiring screen');
    const candidate = hiring.getByRole('region', { name: 'Payments analyst' }).getByRole('article').first();
    const name = (await candidate.getByRole('heading').textContent()) ?? '';
    await press(page, candidate.getByRole('button', { name: `Hire ${name} as payments analyst` }));
    await press(page, page.getByRole('button', { name: 'Close Hiring', exact: true }).first());

    // Their rules, built with the keyboard: a rule added, its action changed with the arrow keys, saved (R48).
    await press(page, page.getByRole('button', { name: 'Open Staff rules', exact: true }));
    const rules = page.getByRole('region', { name: 'Staff rules' });
    await press(page, rules.getByRole('button', { name: 'Add a rule' }));
    const rule = rules.getByRole('group', { name: 'Rule 1', exact: true });
    await tabTo(page, rule.getByRole('textbox', { name: 'Value (£)' }));
    await page.keyboard.type('100');
    await expect(rule.getByText('If the amount is at least £100.00, approve it.')).toBeVisible();
    const then = rule.getByRole('combobox', { name: 'Then' });
    const before = await then.inputValue();
    await tabTo(page, then);
    await page.keyboard.press('ArrowDown');
    await expect(then).not.toHaveValue(before);
    await expectAccessible(page, 'rules builder');
    await press(page, rules.getByRole('button', { name: 'Save rules' }));
    await expect(rules.getByRole('status')).toHaveText('Saved. These rules apply from the next item.');
    await press(page, page.getByRole('button', { name: 'Close Staff rules', exact: true }).first());

    // Esc pauses (R5); the menu is worked by keyboard, and Resume plays on.
    await page.keyboard.press('Escape');
    const menu = page.getByRole('dialog', { name: 'Paused' });
    await expect(menu).toBeVisible();
    await expectAccessible(page, 'pause menu');
    await press(page, menu.getByRole('button', { name: 'Resume' }));
    await expect(menu).toHaveCount(0);

    // The staff mistake, the incident and the first review come as time passes (R52, R53, R62).
    const report = page.getByRole('dialog', { name: /^Your first review: period \d+, days \d+–\d+$/ });
    let incidentChecked = false;
    for (let i = 0; i < 160 && !(await report.isVisible()); i++) {
      await playFor(page, 5_000);
      if (!incidentChecked && (await page.getByRole('heading', { name: INCIDENT_NOTICE_HEADING }).isVisible())) {
        await expectAccessible(page, 'an incident');
        // The player answers it by keyboard too: the incidents panel, then a response (R53).
        await press(page, page.getByRole('button', { name: 'Open incidents', exact: true }));
        const incidents = page.getByRole('region', { name: 'Incidents' });
        await expect(incidents).toBeVisible();
        await expectAccessible(page, 'incidents panel');
        await press(page, incidents.getByRole('button', { name: /^Edit .+’s rules$/ }).first());
        await expect(page.getByRole('region', { name: 'Staff rules' })).toBeVisible();
        await press(page, page.getByRole('button', { name: 'Close Staff rules', exact: true }).first());
        incidentChecked = true;
      }
    }
    await expect(report).toBeVisible();
    expect(incidentChecked, 'the incident notice was shown and checked').toBe(true);
    await expectAccessible(page, 'first-review report');
    await press(page, report.getByRole('button', { name: 'Keep playing' }));
    await expect(report).toBeHidden();

    expect(await page.evaluate(() => (window as unknown as { __mouse: number }).__mouse)).toBe(0);
    expect(errors).toEqual([]);
  });
});

const STATIONS = ['Authorisation queue', 'Disputes', 'Settlement', 'Merchant applications', 'Merchants', 'Ledger', 'Event feed', 'Hiring', 'Staff rules'];

for (const mode of ['3D view', '2D desk'] as const) {
  test(`in the ${mode}, in every layout, the title, the status, each station panel with work in it and the menus pass axe, AA contrast and words-not-colour (R12)`, async ({ page }) => {
    test.setTimeout(300_000);
    const errors = watchErrors(page);
    await page.clock.install();
    await page.goto(PREVIEW);
    await expectAccessible(page, 'title screen');
    await page.getByRole('button', { name: 'Start' }).click();
    // The tutorial waits, in full or in the notice slot of the compact layout (R86).
    await expectAccessible(page, 'tutorial waiting');
    await showNotice(page, 'Your first day');
    await page.getByRole('button', { name: 'Skip tutorial' }).click();
    const menu = page.getByRole('dialog', { name: 'Paused' });
    if (mode === '2D desk') {
      // The player's own choice in settings (R9).
      await page.getByRole('region', { name: 'Status' }).getByRole('button', { name: 'Pause' }).click();
      await menu.getByRole('button', { name: 'Settings' }).click();
      await page.getByLabel('2D desk mode').check();
      for (let i = 0; i < 3 && (await page.getByRole('dialog').count()) > 0; i++) await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.locator('html')).toHaveAttribute('data-scene', 'none');
    } else {
      await expect(page.locator('html')).toHaveAttribute('data-scene', '3d');
    }
    // Work arrives in the queue.
    await playFor(page, 20_000);
    await expectStatusAccessible(page);
    for (const station of STATIONS) {
      await openFromList(page, station);
      await expect(page.getByRole('region', { name: station }).first()).toBeVisible();
      await expectAccessible(page, station);
      await page.getByRole('button', { name: `Close ${station}`, exact: true }).first().click();
    }
    await page.getByRole('region', { name: 'Status' }).getByRole('button', { name: 'Pause' }).click();
    await expectAccessible(page, 'pause menu');
    await menu.getByRole('button', { name: 'Settings' }).click();
    await expectAccessible(page, 'settings');
    expect(errors).toEqual([]);
  });
}

/** The status, with the full status expanded where the compact layout folds it away (R17, R84). */
async function expectStatusAccessible(page: Page): Promise<void> {
  await expectAccessible(page, 'status');
  await expandStatus(page);
  await expectAccessible(page, 'full status');
  await collapseStatus(page);
}

/** A small seeded generator (mulberry32), so a failing sweep can be replayed from its seed. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The checkers above decide R12's contrast and colour claims, so they are checked themselves: a
// seeded sweep of generated cases on a plain page, each judged again here by an independent
// calculation. Pure logic, so one browser is enough.
test.describe('the R12 checkers themselves', () => {
  test.skip(() => test.info().project.name !== 'desktop', 'pure checker logic; the desktop project runs it once');

  const SEED = 0x7a36;
  const CASES = 600;

  test(`the worst-case contrast check agrees with an independent calculation on ${CASES} generated cases (seed ${SEED})`, async ({ page }) => {
    const rand = seeded(SEED);
    const byte = () => Math.floor(rand() * 256);
    // Hand-picked edges first: equal colours, pure black on white, the AA line itself, transparent text.
    type Case = { fg: [number, number, number, number]; layers: [number, number, number, number][]; size: number; weight: number };
    const cases: Case[] = [
      { fg: [255, 255, 255, 1], layers: [[255, 255, 255, 1]], size: 16, weight: 400 },
      { fg: [0, 0, 0, 1], layers: [[255, 255, 255, 1]], size: 16, weight: 400 },
      { fg: [118, 118, 118, 1], layers: [[255, 255, 255, 1]], size: 16, weight: 400 }, // 4.54:1, passes
      { fg: [119, 119, 119, 1], layers: [[255, 255, 255, 1]], size: 16, weight: 400 }, // 4.48:1, fails
      { fg: [232, 238, 245, 1], layers: [], size: 16, weight: 400 }, // over the canvas: fails on white
      { fg: [232, 238, 245, 1], layers: [[11, 13, 16, 0.9]], size: 16, weight: 400 },
      { fg: [150, 150, 150, 1], layers: [[255, 255, 255, 1]], size: 24, weight: 400 }, // large text, 3:1
      { fg: [150, 150, 150, 1], layers: [[255, 255, 255, 1]], size: 19, weight: 700 },
      { fg: [150, 150, 150, 1], layers: [[255, 255, 255, 1]], size: 19, weight: 400 },
    ];
    while (cases.length < CASES) {
      const n = Math.floor(rand() * 4);
      const layers: Case['layers'] = [];
      for (let i = 0; i < n; i++) layers.push([byte(), byte(), byte(), rand() < 0.4 ? 1 : Math.round(rand() * 100) / 100]);
      const sizes = [12, 14, 16, 18, 18.66, 19, 24, 28];
      cases.push({ fg: [byte(), byte(), byte(), rand() < 0.7 ? 1 : Math.round((0.3 + rand() * 0.7) * 100) / 100], layers, size: sizes[Math.floor(rand() * sizes.length)], weight: rand() < 0.5 ? 400 : 700 });
    }
    // Independent judgement: compose from the outermost layer in, stop at the first opaque one from the
    // text outward, try a black and a white frame where nothing is opaque, keep the worse ratio.
    const lin = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    const lum = (c: number[]) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    const blend = (top: number[], under: number[]) => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3]));
    const judge = (c: Case) => {
      const inner = c.layers.slice().reverse(); // the text's own background first
      const cut = inner.findIndex((l) => l[3] >= 1);
      const used = cut === -1 ? inner : inner.slice(0, cut + 1);
      const frames = cut === -1 ? [[0, 0, 0], [255, 255, 255]] : [[0, 0, 0]];
      const ratios = frames.map((frame) => {
        let bg = frame;
        for (const l of used.slice().reverse()) bg = blend(l, bg);
        const fg = blend(c.fg, bg);
        const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
        return (hi + 0.05) / (lo + 0.05);
      });
      const need = c.size >= 24 || (c.size >= 18.66 && c.weight >= 700) ? 3 : 4.5;
      return { worst: Math.min(...ratios), need };
    };
    const css = (c: number[]) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${c[3]})`;
    const html = cases
      .map((c, i) => {
        let inner = `<span style="color:${css(c.fg)};font-size:${c.size}px;font-weight:${c.weight}">case${i}x</span>`;
        for (const l of c.layers.slice().reverse()) inner = `<div style="background:${css(l)};padding:1px">${inner}</div>`;
        return `<div style="position:absolute;left:${(i % 20) * 60}px;top:${Math.floor(i / 20) * 40}px">${inner}</div>`;
      })
      .join('');
    await page.setViewportSize({ width: 1300, height: 1300 });
    await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${html}</body></html>`);
    const flagged = new Set((await lowContrastText(page)).map((f) => /^case(\d+)x/.exec(f)?.[1]).filter((x) => x !== undefined).map(Number));
    const disagree: string[] = [];
    let close = 0;
    cases.forEach((c, i) => {
      const { worst, need } = judge(c);
      // Colours are serialised by the browser with rounded alpha, so cases a hair from the line are skipped.
      if (Math.abs(worst - need) < 0.05) {
        close++;
        return;
      }
      if (worst < need !== flagged.has(i)) disagree.push(`case${i} ${JSON.stringify(c)}: worst ${worst.toFixed(2)} needs ${need}, checker ${flagged.has(i) ? 'failed' : 'passed'} it`);
    });
    expect(disagree, `seed ${SEED}`).toEqual([]);
    expect(close, 'few cases sit on the line').toBeLessThan(CASES / 20);
    // The sweep has both outcomes in it, so it can tell a checker that fails everything from one that passes everything.
    expect(flagged.size).toBeGreaterThan(CASES / 10);
    expect(CASES - flagged.size, 'cases the checker passes').toBeGreaterThan(30);
  });

  test(`the colour-only check flags exactly the coloured marks with no words on ${CASES} generated cases (seed ${SEED})`, async ({ page }) => {
    const rand = seeded(SEED + 1);
    const byte = () => Math.floor(rand() * 256);
    type Mark = { colour: [number, number, number]; as: 'background' | 'border'; words: 'none' | 'text' | 'label' | 'empty-label' | 'img' };
    const kinds: Mark['words'][] = ['none', 'text', 'label', 'empty-label', 'img'];
    const marks: Mark[] = [
      { colour: [255, 207, 110], as: 'background', words: 'none' }, // the amber, wordless: flagged
      { colour: [255, 207, 110], as: 'border', words: 'text' },
      { colour: [159, 176, 195], as: 'border', words: 'none' }, // the palette's grey: chroma 36
      { colour: [100, 160, 100], as: 'background', words: 'none' }, // chroma 60, on the line: flagged
      { colour: [100, 159, 100], as: 'background', words: 'none' }, // chroma 59: not
    ];
    while (marks.length < CASES) marks.push({ colour: [byte(), byte(), byte()], as: rand() < 0.5 ? 'background' : 'border', words: kinds[Math.floor(rand() * kinds.length)] });
    const html = marks
      .map((m, i) => {
        const fill = `rgb(${m.colour.join(', ')})`;
        const style = m.as === 'background' ? `background:${fill}` : `border:2px solid ${fill}`;
        const label = m.words === 'label' ? ' aria-label="Declined"' : m.words === 'empty-label' ? ' aria-label=" "' : '';
        const body = m.words === 'text' ? 'Won' : m.words === 'img' ? '<img alt="Lost" width="4" height="4" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">' : '';
        return `<i id="m${i}" style="display:block;position:absolute;left:${(i % 30) * 40}px;top:${Math.floor(i / 30) * 30}px;width:20px;height:20px;${style}"${label}>${body}</i>`;
      })
      .join('');
    await page.setViewportSize({ width: 1300, height: 1300 });
    await page.setContent(`<!doctype html><html><body style="margin:0">${html}</body></html>`);
    // The checker names marks by tag and classes, so give each its own class to read the verdict back.
    await page.evaluate(() => document.querySelectorAll('i').forEach((el) => el.classList.add(el.id)));
    const flagged = new Set((await colourOnlyMarks(page)).map((m) => Number(/\.m(\d+)$/.exec(m)?.[1])));
    const disagree: string[] = [];
    marks.forEach((m, i) => {
      const chroma = Math.max(...m.colour) - Math.min(...m.colour);
      const expected = chroma >= 60 && (m.words === 'none' || m.words === 'empty-label');
      if (expected !== flagged.has(i)) disagree.push(`m${i} ${JSON.stringify(m)} chroma ${chroma}: expected ${expected ? 'flagged' : 'clear'}`);
    });
    expect(disagree, `seed ${SEED + 1}`).toEqual([]);
    expect(flagged.size).toBeGreaterThan(CASES / 10);
  });
});
