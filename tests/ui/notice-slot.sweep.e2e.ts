// A seeded sweep of the notice slot's queue (R86) in a real browser engine, against a simple model
// written here. The slot (src/ui/notice.ts) is bundled on its own into a blank test page, so the game
// itself carries no test hook (R78). Each step adds a game-raised item (shown or not), shows or hides
// one to three items at once, opens the item offered, or closes it; then the slot must offer an item
// of the first kind waiting (prompt, incident, bank, other) that showed most recently, with the count
// of the others, hide its summary when nothing waits, and keep at most one item open, dropping it
// when it hides itself. Also: the sponsor bank's top-up at settlement and its review at that day's
// cutoff both wait in the slot, with a count, the review first.
import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';
import { build } from 'vite';
import { PARAMS } from '../../src/params/params.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { BANK_NOTICE_HEADINGS } from '../../src/ui/hud.ts';
import { hired, withRecords } from '../sim/bank.fixtures.ts';

const SEEDS = [86, 860, 8600, 86000, 860000];
const STEPS = 300;

let bundle = '';

test.beforeAll(async () => {
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      minify: false,
      lib: { entry: resolve(import.meta.dirname, 'notice-slot.entry.ts'), formats: ['iife'], name: 'NoticeSlotUnderTest', fileName: 'notice' },
    },
  });
  const outputs = Array.isArray(out) ? out : [out];
  for (const o of outputs) for (const chunk of (o as { output: { type: string; code?: string }[] }).output) if (chunk.type === 'chunk') bundle += chunk.code;
});

test('the slot offers the right item, with the right count, through seeded sequences of items showing and hiding (R86)', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setContent('<main id="app"></main>');
  await page.addScriptTag({ content: bundle });
  for (const seed of SEEDS) {
    const failures = await page.evaluate(
      async ({ seed, steps }) => {
        type Kind = 'prompt' | 'incident' | 'bank' | 'other';
        const KINDS: Kind[] = ['prompt', 'incident', 'bank', 'other'];
        const api = (window as unknown as { NoticeSlotUnderTest: { createNoticeSlot(doc: Document): { element: HTMLElement; add(el: HTMLElement, kind: Kind): void } } }).NoticeSlotUnderTest;
        let a = seed >>> 0;
        const rand = () => {
          a = (a + 0x6d2b79f5) >>> 0;
          let t = a;
          t = Math.imul(t ^ (t >>> 15), t | 1);
          t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];
        const flush = () => new Promise((r) => setTimeout(r, 0));
        const app = document.getElementById('app')!;
        app.replaceChildren();
        const slot = api.createNoticeSlot(document);
        app.append(slot.element);
        const summary = slot.element.querySelector('.notice-summary') as HTMLElement;
        const open = slot.element.querySelector('.notice-open') as HTMLButtonElement;
        const close = slot.element.querySelector('.notice-close') as HTMLButtonElement;
        const title = slot.element.querySelector('.notice-title') as HTMLElement;
        const more = slot.element.querySelector('.notice-more') as HTMLElement;
        interface M { el: HTMLElement; kind: Kind; name: string; shown: boolean; at: number }
        const model: M[] = [];
        let opened: M | null = null;
        const failures: string[] = [];
        for (let step = 1; step <= steps; step++) {
          const before = new Map(model.map((m) => [m, m.shown]));
          const r = rand();
          let action: string;
          if (r < 0.25 || model.length === 0) {
            const kind = pick(KINDS);
            const el = document.createElement('aside');
            const name = `${kind} #${model.length + 1}`;
            const h = document.createElement('h2');
            h.textContent = name;
            el.append(h);
            el.hidden = rand() < 0.4;
            const m: M = { el, kind, name, shown: false, at: 0 };
            model.push(m);
            before.set(m, false);
            slot.add(el, kind);
            action = `add ${name}${el.hidden ? ' hidden' : ''}`;
          } else if (r < 0.75) {
            const n = 1 + Math.floor(rand() * 3);
            const touched: string[] = [];
            for (let i = 0; i < n; i++) {
              const m = pick(model);
              m.el.hidden = !m.el.hidden;
              touched.push(`${m.el.hidden ? 'hide' : 'show'} ${m.name}`);
            }
            action = touched.join(', ');
          } else if (r < 0.88) {
            action = 'open';
            open.click();
          } else {
            action = 'close';
            close.click();
          }
          await flush();
          // The model: an item that is shown now and was not before the step showed at this step.
          for (const m of model) {
            const now = !m.el.hidden;
            if (now && !before.get(m)) m.at = step;
            m.shown = now;
          }
          const waiting = model.filter((m) => m.shown);
          const rank = (k: Kind) => KINDS.indexOf(k);
          const best = waiting.reduce((b, m) => Math.min(b, rank(m.kind)), 99);
          const ofBest = waiting.filter((m) => rank(m.kind) === best);
          const latest = Math.max(...ofBest.map((m) => m.at));
          // Two items of one kind shown in the same step are equally new: either may be offered.
          const candidates = ofBest.filter((m) => m.at === latest);
          const offered = waiting.length === 0 ? null : (candidates.find((m) => m.name === title.textContent) ?? null);
          if (opened !== null && !opened.shown) opened = null;
          if (action === 'open' && offered !== null) opened = offered;
          if (action === 'open' && waiting.length > 0 && opened === null) opened = candidates[0];
          if (action === 'close') opened = null;
          const where = `seed ${seed} step ${step} (${action})`;
          if (waiting.length === 0) {
            if (!summary.hidden) failures.push(`${where}: summary shown with nothing waiting`);
          } else {
            if (summary.hidden) failures.push(`${where}: summary hidden with ${waiting.length} waiting`);
            if (offered === null) failures.push(`${where}: offers "${title.textContent}", expected one of ${candidates.map((m) => m.name).join(' / ')}`);
            if (open.getAttribute('aria-label') !== `Open notice: ${title.textContent}`) failures.push(`${where}: open button named "${open.getAttribute('aria-label')}"`);
          }
          const expectMore = waiting.length > 1 ? `${waiting.length - 1} more waiting` : '';
          if (more.textContent !== expectMore) failures.push(`${where}: count "${more.textContent}", expected "${expectMore}"`);
          if (slot.element.dataset.waiting !== String(waiting.length)) failures.push(`${where}: data-waiting ${slot.element.dataset.waiting}, expected ${waiting.length}`);
          const openNow = model.filter((m) => m.el.hasAttribute('data-open'));
          if (openNow.length > 1) failures.push(`${where}: ${openNow.length} items open at once`);
          if (opened === null ? openNow.length !== 0 : openNow[0] !== opened) failures.push(`${where}: open is ${openNow.map((m) => m.name).join(',') || 'none'}, expected ${opened?.name ?? 'none'}`);
          if (opened !== null && opened.el.hidden) failures.push(`${where}: a hidden item is open`);
          if (slot.element.classList.contains('has-open') !== (opened !== null)) failures.push(`${where}: has-open is ${slot.element.classList.contains('has-open')}`);
          if (failures.length > 10) break;
        }
        return failures;
      },
      { seed, steps: STEPS },
    );
    expect(failures, `seed ${seed}`).toEqual([]);
  }
});

test('a top-up at settlement and the review at that day’s cutoff both wait in the slot, the review first (R86)', async ({ page }) => {
  // Real states from the core: day 3's settlement takes a top-up, and day 3's cutoff brings the review.
  const P = PARAMS;
  const start = hired(createInitialState(1, P));
  const settle = (state: GameState) => applyCommand(state, { id: 'h1', type: 'runSettlement', payload: {} } as Command, P).state;
  const toppedUp = settle(withRecords({ ...start, clock: { day: 3, msIntoDay: 0 } }, { batches: [{ day: 3, payments: 1, gross: 900_000 }] }));
  expect(toppedUp.bank.assessments.at(-1)).toMatchObject({ day: 3, topUp: 90_000 });
  const reviewed = tick({ ...toppedUp, clock: { day: 3, msIntoDay: P.clock.realMsPerBusinessDay - 1 } }, 1, P).state;
  expect(reviewed.bank.reviews.at(-1)?.day).toBe(3);
  await page.setContent('<main id="app"></main>');
  await page.addScriptTag({ content: bundle });
  const seen = await page.evaluate(
    async ({ states }) => {
      type Notice = { element: HTMLElement; update(s: unknown): void; reset(s: unknown): void };
      const api = (window as unknown as { NoticeSlotUnderTest: { createNoticeSlot(doc: Document): { element: HTMLElement; add(el: HTMLElement, kind: string): void }; createBankNotice(doc: Document, kind: string): Notice } }).NoticeSlotUnderTest;
      const flush = () => new Promise((r) => setTimeout(r, 0));
      const slot = api.createNoticeSlot(document);
      document.getElementById('app')!.append(slot.element);
      // As the shell adds them.
      const notices = [api.createBankNotice(document, 'topUp'), api.createBankNotice(document, 'review')];
      for (const n of notices) slot.add(n.element, 'bank');
      const read = () => ({
        offered: slot.element.querySelector('.notice-title')?.textContent ?? '',
        more: slot.element.querySelector('.notice-more')?.textContent ?? '',
        waiting: slot.element.dataset.waiting,
      });
      const out: { offered: string; more: string; waiting?: string }[] = [];
      for (const n of notices) n.reset(states.start);
      await flush();
      out.push(read());
      // The top-up, then the review, in separate updates; then the review and top-up in one.
      for (const s of [states.toppedUp, states.reviewed]) {
        for (const n of notices) n.update(s);
        await flush();
        out.push(read());
      }
      // The player says Got it to the review: the top-up is still there.
      (notices[1].element.querySelector('button') as HTMLButtonElement).click();
      await flush();
      out.push(read());
      for (const n of notices) n.reset(states.start);
      for (const n of notices) n.update(states.reviewed);
      await flush();
      out.push(read());
      return out;
    },
    { states: { start, toppedUp, reviewed } },
  );
  const H = BANK_NOTICE_HEADINGS;
  expect(seen).toEqual([
    { offered: '', more: '', waiting: '0' },
    { offered: H.topUp, more: '', waiting: '1' },
    { offered: H.review, more: '1 more waiting', waiting: '2' },
    { offered: H.topUp, more: '', waiting: '1' },
    { offered: H.review, more: '1 more waiting', waiting: '2' },
  ]);
});

test('an item opened in full that hides itself hands focus back to the slot while more wait (R86)', async ({ page }) => {
  await page.setContent('<main id="app"></main>');
  await page.addScriptTag({ content: bundle });
  const focus = await page.evaluate(async () => {
    const api = (window as unknown as { NoticeSlotUnderTest: { createNoticeSlot(doc: Document): { element: HTMLElement; add(el: HTMLElement, kind: string): void } } }).NoticeSlotUnderTest;
    const flush = () => new Promise((r) => setTimeout(r, 0));
    const slot = api.createNoticeSlot(document);
    document.getElementById('app')!.append(slot.element);
    const item = (name: string) => {
      const el = document.createElement('aside');
      const h = document.createElement('h2');
      h.textContent = name;
      const b = document.createElement('button');
      b.textContent = 'Got it';
      b.addEventListener('click', () => (el.hidden = true));
      el.append(h, b);
      return el;
    };
    const first = item('First');
    const second = item('Second');
    slot.add(second, 'other');
    slot.add(first, 'prompt');
    await flush();
    const open = slot.element.querySelector('.notice-open') as HTMLButtonElement;
    const out: string[] = [];
    // Opened, then its own Got it: focus goes back to the slot, which offers the next.
    open.click();
    await flush();
    (first.querySelector('button') as HTMLButtonElement).focus();
    (first.querySelector('button') as HTMLButtonElement).click();
    await flush();
    out.push(document.activeElement === open ? `slot: ${open.getAttribute('aria-label')}` : `elsewhere: ${document.activeElement?.tagName}`);
    // The last one: nothing waits, so focus is left alone.
    open.click();
    await flush();
    (second.querySelector('button') as HTMLButtonElement).focus();
    (second.querySelector('button') as HTMLButtonElement).click();
    await flush();
    out.push(document.activeElement === open ? 'slot' : 'not the slot');
    return out;
  });
  expect(focus).toEqual(['slot: Open notice: Second', 'not the slot']);
});
