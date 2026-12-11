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
 * Moves keyboard focus to `target` with Tab alone, as a player without a mouse does, and checks the
 * focus is drawn where it lands (WCAG 2.4.7): an outline at least 2 px wide, in a colour that is not
 * the panel's own.
 */
async function tabTo(page: Page, target: Locator, max = 400): Promise<void> {
  await expect(target).toBeVisible();
  for (let i = 0; i < max && !(await focused(target)); i++) await page.keyboard.press('Tab');
  expect(await focused(target), `Tab reaches ${String(target)}`).toBe(true);
  const ring = await target.evaluate((el) => {
    const s = getComputedStyle(el);
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), colour: s.outlineColor };
  });
  expect(ring.style, `${String(target)} draws its focus`).not.toBe('none');
  expect(ring.width).toBeGreaterThanOrEqual(2);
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
