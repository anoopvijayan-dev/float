// The glossary in a page (R60), on desktop, Pixel 7 and the iPhone profile. A panel made through
// the panel base gets its payments terms marked where they stand, once each, with its text and its
// labels' roles unchanged, and controls and headings left alone. A term's one-line definition shows
// on hover (with a mouse), tap or keyboard focus, beside the term, without leaving the panel; it
// never shows on its own as the panel draws, it lets taps through to what lies beneath, and another
// tap, a tap elsewhere, Esc (which then does nothing else) or the panel closing puts it away.
import { expect, test, type Page } from '@playwright/test';
import { resolve } from 'node:path';
import { build } from 'vite';
import { GLOSSARY } from '../../src/params/glossary.ts';

const def = (id: string) => GLOSSARY.find((e) => e.id === id)!;

let bundle = '';
test.beforeAll(async () => {
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    build: { write: false, minify: false, lib: { entry: resolve(import.meta.dirname, 'glossary.entry.ts'), formats: ['iife'], name: 'GlossaryUnderTest', fileName: 'g' } },
  });
  const outputs = Array.isArray(out) ? out : [out];
  for (const o of outputs) for (const chunk of (o as { output: { type: string; code?: string }[] }).output) if (chunk.type === 'chunk') bundle += chunk.code;
});

const CSS = `
  body { margin: 0; font: 16px/1.5 sans-serif; }
  .term { text-decoration: underline dotted; }
  .glossary-tip { position: fixed; z-index: 7; max-width: 300px; background: #222; color: #fff; pointer-events: none; }
  .glossary-tip[hidden] { display: none; }
  section { padding: 16px; }
  button { min-width: 44px; min-height: 44px; }
`;

/** A panel opened by its toggle, holding a field list, text, a control, a label and a heading. */
async function setUp(page: Page) {
  await page.setContent(`<meta name="viewport" content="width=device-width, initial-scale=1"><style>${CSS}</style><main id="app"></main>`);
  await page.addScriptTag({ content: bundle });
  await page.evaluate(() => {
    type Api = {
      toggleButton(d: Document, name: string, panel: object): { button: HTMLButtonElement; set(open: boolean): void };
    };
    const api = (window as unknown as { GlossaryUnderTest: Api }).GlossaryUnderTest;
    const element = document.createElement('section');
    element.id = 'panel-test';
    element.setAttribute('aria-label', 'Test panel');
    element.hidden = true;
    let open = false;
    const panel = {
      element,
      get open() {
        return open;
      },
      setOpen(v: boolean) {
        open = v;
        element.hidden = !v;
      },
    };
    element.innerHTML = [
      '<h2>Chargeback settlement</h2>',
      '<dl><dt>Reserve</dt><dd>Rolling: holds a share of each payout.</dd><dt>3-D Secure</dt><dd>Authenticated</dd></dl>',
      '<p class="outlook">If it is fraud, a chargeback costs £10.00. Another chargeback here is not marked.</p>',
      '<p class="later"></p>',
      '<label>Refund <input type="checkbox"></label>',
      '<button type="button" class="act">Run settlement</button>',
      '<p class="clicks">Clicks: 0</p>',
    ].join('');
    let clicks = 0;
    element.querySelector('.act')!.addEventListener('click', () => {
      clicks += 1;
      element.querySelector('.clicks')!.textContent = `Clicks: ${clicks}`;
    });
    const toggle = api.toggleButton(document, 'Test panel', panel);
    document.getElementById('app')!.append(toggle.button, element);
    (window as unknown as { toggle: typeof toggle }).toggle = toggle;
    // What reached the document's own Esc handling (the game's pause).
    (window as unknown as { escapes: boolean[] }).escapes = [];
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') (window as unknown as { escapes: boolean[] }).escapes.push(e.defaultPrevented);
    });
  });
  await page.getByRole('button', { name: 'Open Test panel' }).click();
  const panel = page.getByRole('region', { name: 'Test panel' });
  await expect(panel).toBeVisible();
  return panel;
}

const tip = (page: Page) => page.getByRole('tooltip');
const press = async (page: Page, isMobile: boolean, selector: string) => {
  const l = page.locator(selector);
  if (isMobile) await l.tap();
  else await l.click();
};

test('marks each term once where it stands, leaving the text, the labels and the controls as they were (R60)', async ({ page }) => {
  const panel = await setUp(page);
  // The text reads exactly as the panel drew it.
  await expect(panel.locator('p.outlook')).toHaveText('If it is fraud, a chargeback costs £10.00. Another chargeback here is not marked.');
  // The first chargeback is marked, the second is not.
  await expect(panel.locator('[data-term="chargeback"]')).toHaveCount(1);
  await expect(panel.locator('p.outlook > .term')).toHaveText('chargeback');
  // A label that is a term whole is marked itself, so it keeps its role and its place beside its value.
  await expect(panel.getByRole('term').filter({ hasText: /^Reserve$/ })).toHaveClass(/\bterm\b/);
  await expect(panel.getByText(/^Reserve$/).locator('xpath=following-sibling::dd[1]')).toHaveText('Rolling: holds a share of each payout.');
  await expect(panel.getByRole('term').filter({ hasText: /^3-D Secure$/ })).toHaveAttribute('data-term', 'three-d-secure');
  // A longer term inside a value is still marked: the rolling reserve's "Rolling" is plain text here, the payout is marked.
  await expect(panel.locator('dd [data-term="payout"]')).toHaveText('payout');
  // Headings, buttons and labels are left alone: no term inside a control or a heading.
  await expect(panel.locator('h2 .term, button .term, label .term, label.term, h2.term, button.term')).toHaveCount(0);
  await expect(panel.getByRole('button', { name: 'Run settlement' })).toHaveText('Run settlement');
  // A marked term is not a button: it adds no control to the panel's targets (its sheet Close and Run settlement).
  await expect(panel.getByRole('button')).toHaveCount(2);
  await expect(panel.locator('.term[role], .term button')).toHaveCount(0);
  // Nothing shows until the player asks.
  await expect(tip(page)).toBeHidden();
});

test('a term the panel draws later is marked too, and a redraw never shows a definition on its own (R60)', async ({ page }) => {
  const panel = await setUp(page);
  await page.evaluate(() => {
    document.querySelector('p.later')!.textContent = 'The sponsor bank reviews the chargeback ratio.';
  });
  await expect(panel.locator('p.later [data-term="sponsor-bank"]')).toHaveText('sponsor bank');
  await expect(panel.locator('p.later [data-term="chargeback-ratio"]')).toHaveText('chargeback ratio');
  await expect(panel.locator('p.later')).toHaveText('The sponsor bank reviews the chargeback ratio.');
  // A label marked whole that changes to plain text is no longer a term; changed back, it is again.
  await page.evaluate(() => {
    document.querySelector('dt')!.textContent = 'Reserve held';
  });
  await expect(panel.locator('dt').first()).not.toHaveClass(/\bterm\b/);
  await expect(panel.locator('dt').first()).not.toHaveAttribute('tabindex');
  await page.evaluate(() => {
    document.querySelector('dt')!.textContent = 'Reserve';
  });
  await expect(panel.locator('dt').first()).toHaveAttribute('data-term', 'reserve');
  await expect(tip(page)).toBeHidden();
});

test('hover, tap or focus shows the one-line definition beside the term, and it goes away again (R60)', async ({ page, isMobile }) => {
  const panel = await setUp(page);
  const term = panel.locator('p.outlook > .term');
  const d = def('chargeback');
  if (isMobile) {
    await term.tap();
  } else {
    await term.hover();
    await expect(tip(page)).toHaveText(`${d.term}: ${d.definition}`);
    // Moving away puts a hovered definition away.
    await page.mouse.move(1, 1);
    await expect(tip(page)).toBeHidden();
    await term.click();
  }
  // Tapped or clicked, it stays, beside the term and inside the viewport.
  await expect(tip(page)).toHaveText(`${d.term}: ${d.definition}`);
  await expect(term).toHaveAttribute('aria-describedby', 'glossary-tip');
  const t = (await term.boundingBox())!;
  const b = (await tip(page).boundingBox())!;
  const vp = page.viewportSize()!;
  expect(b.x).toBeGreaterThanOrEqual(8);
  expect(b.x + b.width).toBeLessThanOrEqual(vp.width - 8 + 0.5);
  expect(Math.abs(b.y - (t.y + t.height + 6))).toBeLessThanOrEqual(1);
  // The panel is still open, with the term where it was.
  await expect(panel).toBeVisible();
  // The same again puts it away.
  if (isMobile) await term.tap();
  else await term.click();
  await expect(tip(page)).toBeHidden();
  await expect(term).not.toHaveAttribute('aria-describedby');
  // Keyboard focus shows it, and moving focus on puts it away.
  const run = panel.getByRole('button', { name: 'Run settlement' });
  await run.focus();
  await expect(tip(page)).toBeHidden();
  await term.focus();
  await expect(tip(page)).toHaveText(`${d.term}: ${d.definition}`);
  await run.focus();
  await expect(tip(page)).toBeHidden();
});

test('a shown definition takes no tap from a control, and a tap elsewhere puts it away and still acts (R60)', async ({ page, isMobile }) => {
  const panel = await setUp(page);
  await press(page, isMobile, 'dt.term >> nth=0');
  await expect(tip(page)).toHaveText(`Reserve: ${def('reserve').definition}`);
  // Hit-testing at the tip's centre finds what lies beneath it, never the tip.
  const under = await page.evaluate(() => {
    const r = document.getElementById('glossary-tip')!.getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.glossary-tip') === null;
  });
  expect(under).toBe(true);
  await press(page, isMobile, 'button.act');
  await expect(panel.locator('.clicks')).toHaveText('Clicks: 1');
  await expect(tip(page)).toBeHidden();
});

test('Esc puts a definition away and does nothing else; with none showing, Esc reaches the game as before (R60, R5)', async ({ page, isMobile }) => {
  const panel = await setUp(page);
  await press(page, isMobile, 'p.outlook > .term');
  await expect(tip(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tip(page)).toBeHidden();
  await page.keyboard.press('Escape');
  // The first Esc was used up by the glossary; the second reached the game's own Esc handling.
  expect(await page.evaluate(() => (window as unknown as { escapes: boolean[] }).escapes)).toEqual([true, false]);
  await expect(panel).toBeVisible();
});

test('closing the panel, or the term going from what the panel draws, puts the definition away (R60)', async ({ page, isMobile }) => {
  const panel = await setUp(page);
  await press(page, isMobile, 'p.outlook > .term');
  await expect(tip(page)).toBeVisible();
  await page.evaluate(() => (window as unknown as { toggle: { set(o: boolean): void } }).toggle.set(false));
  await expect(panel).toBeHidden();
  await expect(tip(page)).toBeHidden();
  // Open again: the marks are still there, and nothing shows by itself.
  await page.evaluate(() => (window as unknown as { toggle: { set(o: boolean): void } }).toggle.set(true));
  await expect(panel.locator('[data-term="chargeback"]')).toHaveCount(1);
  await expect(tip(page)).toBeHidden();
  await press(page, isMobile, 'p.outlook > .term');
  await expect(tip(page)).toBeVisible();
  await page.evaluate(() => {
    document.querySelector('p.outlook')!.textContent = 'Nothing to see.';
  });
  await expect(tip(page)).toBeHidden();
});
