// Hardening for the glossary in a page (R60): a seeded sweep of what panels draw. Two panels share
// the page's one glossary and are redrawn in random ways (text set, elements added and removed,
// text nodes edited, parts and panels hidden and shown); after each step the panel's text is exactly
// what it drew, each term the player can see is marked exactly once in the panel, never in a control
// or heading, and no definition shows that nobody asked for. Seeds 4242, 1, 2 and 7 found a term
// left unmarked once its only mark was removed or hidden; seeds 1, 2 and 7 then found a term marked
// twice in sight once a hidden part showed again.
import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';
import { build } from 'vite';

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

const SEEDS = [4242, 1, 2, 7];
const STEPS = 600;

for (const SEED of SEEDS) test(`a seeded sweep of panel redraws keeps the text, marks each shown term once and shows nothing unasked (seed ${SEED}, ${STEPS} steps)`, async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setContent('<main id="app"></main><style>.glossary-tip[hidden]{display:none}</style>');
  await page.addScriptTag({ content: bundle });
  const failures = await page.evaluate(
    async ({ seed, steps }) => {
      type Api = {
        toggleButton(d: Document, name: string, panel: object): { set(open: boolean): void };
        findTerms(text: string): { id: string }[];
        wholeTerm(text: string): string | null;
        GLOSSARY_SKIP: string;
      };
      const api = (window as unknown as { GlossaryUnderTest: Api }).GlossaryUnderTest;
      let s = seed;
      const next = () => (s = (s * 1103515245 + 12345) % 2 ** 31);
      const pick = <T,>(xs: readonly T[]) => xs[next() % xs.length];
      const words = ['chargeback', 'Chargebacks', 'chargeback ratio', 'reserve', 'Reserve', 'rolling reserve', 'settlement', 'cutoff', '3-D Secure', 'refund', 'payout', 'collateral', 'sponsor bank', 'nothing', 'waiting', '£10.00', 'Card age', 'x', '.', '’s', 'margin', 'ſ'];
      const sentence = () => Array.from({ length: next() % 6 }, () => pick(words)).join(next() % 4 === 0 ? '' : ' ');
      const tags = ['p', 'span', 'dt', 'dd', 'li', 'div', 'button', 'label', 'h3', 'strong'];
      const panels = ['A', 'B'].map((name) => {
        const element = document.createElement('section');
        element.id = `panel-${name}`;
        element.hidden = true;
        let open = false;
        const panel = { element, get open() { return open; }, setOpen(v: boolean) { open = v; element.hidden = !v; } };
        const toggle = api.toggleButton(document, name, panel);
        document.getElementById('app')!.append(element);
        toggle.set(true);
        return { element, toggle };
      });
      const flush = () => new Promise((r) => setTimeout(r, 0));
      const out: string[] = [];
      const tip = () => document.getElementById('glossary-tip');
      for (let step = 0; step < steps; step++) {
        const { element, toggle } = pick(panels);
        const all = [...element.querySelectorAll<HTMLElement>('*')].filter((e) => !e.classList.contains('sheet-close'));
        const op = next() % 7;
        if (op === 0 || all.length === 0) {
          const el = document.createElement(pick(tags));
          el.textContent = sentence();
          (all.length === 0 || next() % 2 === 0 ? element : pick(all)).append(el);
        } else if (op === 1) pick(all).textContent = sentence();
        else if (op === 2) pick(all).remove();
        else if (op === 3) {
          const texts: Text[] = [];
          const w = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
          for (let n = w.nextNode(); n !== null; n = w.nextNode()) texts.push(n as Text);
          if (texts.length > 0) pick(texts).data = sentence();
        } else if (op === 4) toggle.set(element.hidden === true);
        else if (op === 5) pick(all).append(document.createTextNode(` ${sentence()}`));
        else {
          const el = pick(all);
          el.hidden = el.hidden !== true;
        }
        const drawn = element.textContent;
        await flush();
        const where = `step ${step} op ${op} panel ${element.id}`;
        if (element.textContent !== drawn) out.push(`${where}: text changed`);
        if (tip() !== null && !tip()!.hidden) out.push(`${where}: tip showing`);
        for (const p of panels) {
          if (p.element.hidden) continue;
          const marks = [...p.element.querySelectorAll<HTMLElement>('.term[data-term]')];
          // Hidden by the panel: a hidden element between a node and the panel.
          const hiddenIn = (el: Element | null) => {
            for (let e = el; e !== null && e !== p.element; e = e.parentElement) if ((e as HTMLElement).hidden) return true;
            return false;
          };
          const ids = marks.filter((m) => !hiddenIn(m)).map((m) => m.dataset.term!);
          if (new Set(ids).size !== ids.length) out.push(`${where}: ${p.element.id} shows a term marked twice: ${ids.join(',')}`);
          for (const m of marks) {
            const skip = api.GLOSSARY_SKIP.replace(', .term', '');
            if ((m.parentElement?.closest(skip) ?? null) !== null || m.matches(skip)) out.push(`${where}: term in a control or heading`);
            if (m.classList.contains('term-whole') && api.wholeTerm(m.textContent ?? '') !== m.dataset.term) out.push(`${where}: whole mark on other text`);
          }
          // Every term the panel shows, outside controls and hidden parts, is marked somewhere visible.
          const shown = new Set(ids);
          const w = document.createTreeWalker(p.element, NodeFilter.SHOW_TEXT);
          for (let n = w.nextNode(); n !== null; n = w.nextNode()) {
            const parent = n.parentElement!;
            if (parent.closest(api.GLOSSARY_SKIP) !== null || hiddenIn(parent)) continue;
            for (const t of api.findTerms((n as Text).data)) if (!shown.has(t.id)) out.push(`${where}: ${p.element.id} shows "${t.id}" unmarked; marks: ${marks.filter((m) => m.dataset.term === t.id).map((m) => (m.closest("[hidden]") ? "hidden" : "shown") + "/" + m.isConnected).join(",") || "none"}`);
          }
        }
        if (out.length > 5) break;
      }
      return out;
    },
    { seed: SEED, steps: STEPS },
  );
  expect(failures).toEqual([]);
  expect(errors).toEqual([]);
});

test('two panels redrawing at once share one tip, and it follows the last term the player asked about', async ({ page, isMobile }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><main id="app"></main><style>.glossary-tip{position:fixed;pointer-events:none}.glossary-tip[hidden]{display:none}section{padding:8px}</style>');
  await page.addScriptTag({ content: bundle });
  await page.evaluate(() => {
    type Api = { toggleButton(d: Document, name: string, panel: object): { set(open: boolean): void } };
    const api = (window as unknown as { GlossaryUnderTest: Api }).GlossaryUnderTest;
    for (const [name, term] of [['A', 'chargeback'], ['B', 'collateral']]) {
      const element = document.createElement('section');
      element.id = `panel-${name}`;
      element.hidden = true;
      let open = false;
      const panel = { element, get open() { return open; }, setOpen(v: boolean) { open = v; element.hidden = !v; } };
      element.innerHTML = `<p class="fixed">The ${term} stays here.</p><p class="tick"></p>`;
      const toggle = api.toggleButton(document, name, panel);
      document.getElementById('app')!.append(element);
      toggle.set(true);
      let n = 0;
      // Each panel redraws on its own timer, as the game's panels do while the clock runs.
      setInterval(() => {
        n += 1;
        element.querySelector('.tick')!.textContent = `Tick ${n}: a refund and a payout.`;
      }, 5);
    }
  });
  const tapTerm = async (panel: string, id: string) => {
    const l = page.locator(`#panel-${panel} .fixed [data-term="${id}"]`);
    if (isMobile) await l.tap();
    else await l.click();
  };
  for (let i = 0; i < 6; i++) {
    const [panel, id] = i % 2 === 0 ? ['A', 'chargeback'] : ['B', 'collateral'];
    await tapTerm(panel, id);
    await expect(page.getByRole('tooltip')).toBeVisible();
    await expect(page.getByRole('tooltip')).toContainText(id === 'chargeback' ? 'Chargeback:' : 'Collateral:');
    await expect(page.locator('.glossary-tip')).toHaveCount(1);
    await expect(page.locator('[aria-describedby="glossary-tip"]')).toHaveCount(1);
    await page.waitForTimeout(50);
    // The other panel's redraws did not put it away or move it to another term.
    await expect(page.locator(`#panel-${panel} .fixed [data-term="${id}"]`)).toHaveAttribute('aria-describedby', 'glossary-tip');
  }
  // Redraws went on all the while, each marked once.
  for (const p of ['A', 'B']) {
    await expect(page.locator(`#panel-${p} [data-term="refund"]`)).toHaveCount(1);
    await expect(page.locator(`#panel-${p} [data-term="payout"]`)).toHaveCount(1);
  }
  expect(errors).toEqual([]);
});

test('marking stays cheap on a large panel: 300 cards attach and redraw well inside a frame budget per change', async ({ page }) => {
  await page.setContent('<main id="app"></main>');
  await page.addScriptTag({ content: bundle });
  const ms = await page.evaluate(async () => {
    type Api = { toggleButton(d: Document, name: string, panel: object): { set(open: boolean): void } };
    const api = (window as unknown as { GlossaryUnderTest: Api }).GlossaryUnderTest;
    const element = document.createElement('section');
    element.id = 'panel-big';
    let open = false;
    const panel = { element, get open() { return open; }, setOpen(v: boolean) { open = v; element.hidden = !v; } };
    element.innerHTML = Array.from({ length: 300 }, (_, i) => `<article><dl><dt>3-D Secure</dt><dd>Authenticated</dd><dt>Card velocity</dt><dd>${i}</dd></dl><p>A chargeback on this payment would draw on the reserve before your cash; refund ${i}.</p><button>Approve</button></article>`).join('');
    document.getElementById('app')!.append(element);
    const flush = () => new Promise((r) => setTimeout(r, 0));
    let t = performance.now();
    const toggle = api.toggleButton(document, 'Big', panel);
    toggle.set(true);
    await flush();
    const attach = performance.now() - t;
    // Remove the first card (its marks go) 20 times: each makes the panel marked again in full.
    t = performance.now();
    for (let i = 0; i < 20; i++) {
      element.querySelector('article')!.remove();
      await flush();
    }
    const removeEach = (performance.now() - t) / 20;
    return { attach, removeEach, marks: element.querySelectorAll('.term').length };
  });
  console.log(`glossary cost: attach ${ms.attach.toFixed(1)} ms, full re-mark after a removal ${ms.removeEach.toFixed(2)} ms, marks ${ms.marks}`);
  expect(ms.attach).toBeLessThan(200);
  expect(ms.removeEach).toBeLessThan(16);
});
