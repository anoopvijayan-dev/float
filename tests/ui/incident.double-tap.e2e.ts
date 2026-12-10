// A double tap on an incident response changes the game once and never acts on another control
// (R21, R53). The response closes the incident, and the panel draws again between the two taps,
// so what lay under the finger moves: a Follow button, another response or Give it back can land
// where the pressed button was. Swept over every response, sheet heights and scroll offsets, with
// the panel drawn again before the second tap every time (the worst case of the race on a phone).
import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';
import { build } from 'vite';
import { PARAMS } from '../../src/params/params.ts';
import type { Incident } from '../../src/sim/staff/incidents.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { member } from '../sim/bank.fixtures.ts';

const P = PARAMS;
const DAY_MS = P.clock.realMsPerBusinessDay;

let bundle = '';
test.beforeAll(async () => {
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    build: { write: false, minify: false, lib: { entry: resolve(import.meta.dirname, 'incident.double-tap.entry.ts'), formats: ['iife'], name: 'IncidentTapUnderTest', fileName: 'it' } },
  });
  const outputs = Array.isArray(out) ? out : [out];
  for (const o of outputs) for (const chunk of (o as { output: { type: string; code?: string }[] }).output) if (chunk.type === 'chunk') bundle += chunk.code;
});

/** Two staff with open incidents; staff-1's has costs on payments, so Follow buttons sit above its responses. */
function start(): GameState {
  const s0 = createInitialState(1, P);
  const s: GameState = { ...s0, clock: { day: 3, msIntoDay: DAY_MS / 2 } };
  const cost = (n: number) => ({ cause: 'falseDecline' as const, decisionId: null, paymentId: `pay-${n}`, chargebackId: null, settlementDay: null, day: 2, minute: 600 + n, amount: 100 * n, fromCash: null, postingIds: [] });
  const incident = (id: string, staffId: `staff-${number}`, costs: number[]): Incident => ({
    id, staffId, station: 'authorisation', mistake: 'slip', source: { kind: 'fallback' }, rule: null, fallback: { action: 'approve' },
    day: 2, minute: 600, costs: costs.map(cost), status: 'open', response: null,
  });
  const members = [
    member({ id: 'staff-1', role: 'paymentsAnalyst', skill: 3, capacity: 100, salaryPence: 60_000, hiredDay: 1 }),
    member({ id: 'staff-2', name: 'Other Person', role: 'paymentsAnalyst', skill: 2, capacity: 100, salaryPence: 50_000, hiredDay: 1 }),
  ];
  return {
    ...s,
    staff: { ...s.staff, members },
    incidents: { ...s.incidents, items: [incident('inc-1', 'staff-1', [1, 2, 3]), incident('inc-2', 'staff-2', [4])], nextId: 3 },
  };
}

test('a double tap on any incident response changes the game once and acts on no other control (R21, R53)', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setContent('<main id="app"></main>');
  await page.addScriptTag({ content: bundle });
  const state = start();
  // How many responses each incident offers, from a first draw.
  const counts = await page.evaluate((state) => {
    type Api = { PARAMS: unknown; createIncidentsPanel(d: Document, p: unknown, a: object): { element: HTMLElement; setOpen(o: boolean): void; update(s: unknown): void } };
    const api = (window as unknown as { IncidentTapUnderTest: Api }).IncidentTapUnderTest;
    const panel = api.createIncidentsPanel(document, api.PARAMS, { command: (type: string, payload: unknown) => ({ id: 'x', type, payload }), dispatch: () => {}, onFollow: () => {} });
    document.getElementById('app')!.replaceChildren(panel.element);
    panel.update(state);
    panel.setOpen(true);
    return [...panel.element.querySelectorAll('[role="group"]')].map((g) => g.querySelectorAll('button:not([disabled])').length);
  }, state);
  expect(counts.length).toBe(2);
  expect(counts[0]).toBeGreaterThanOrEqual(5);

  const failures: string[] = [];
  let cases = 0;
  for (const height of [320, 480, 700]) {
    for (let group = 0; group < counts.length; group++) {
      for (let index = 0; index < counts[group]; index++) {
        for (const align of ['start', 'center', 'end'] as const) {
          // A fresh page each time, so no earlier panel or tap is left behind.
          await page.setContent('<main id="app"></main>');
          await page.addScriptTag({ content: bundle });
          const box = await page.evaluate(
            ({ state, height, group, index, align }) => {
              type Panel = { element: HTMLElement; setOpen(o: boolean): void; update(s: unknown): void };
              type Api = { PARAMS: unknown; applyCommand(s: unknown, c: unknown, p: unknown): { state: unknown }; createIncidentsPanel(d: Document, p: unknown, a: object): Panel };
              const api = (window as unknown as { IncidentTapUnderTest: Api }).IncidentTapUnderTest;
              const w = window as unknown as { log: string[] };
              w.log = [];
              let current: unknown = state;
              let n = 0;
              // The sheet: a scrolling box of a phone's height, as the compact layout draws it.
              const sheet = document.createElement('div');
              sheet.style.cssText = `height:${height}px;overflow:auto;width:360px;font:16px/1.4 sans-serif`;
              const panel: Panel = api.createIncidentsPanel(document, api.PARAMS, {
                command: (type: string, payload: unknown) => ({ id: `cmd-${++n}`, type, payload }),
                dispatch: (c: { id: string; type: string }) => {
                  w.log.push(`dispatch ${c.id} ${c.type}`);
                  current = api.applyCommand(current, c, api.PARAMS).state;
                  // The game draws the panel again before the second tap arrives.
                  panel.update(current);
                },
                openRules: (id: string) => w.log.push(`rules ${id}`),
                openHiring: () => w.log.push('hiring'),
                onFollow: (id: string) => w.log.push(`follow ${id}`),
              });
              sheet.append(panel.element);
              document.getElementById('app')!.replaceChildren(sheet);
              panel.update(current);
              panel.setOpen(true);
              const button = panel.element.querySelectorAll('[role="group"]')[group].querySelectorAll('button:not([disabled])')[index] as HTMLButtonElement;
              button.scrollIntoView({ block: align });
              const r = button.getBoundingClientRect();
              return { x: r.left + r.width / 2, y: r.top + r.height / 2, label: button.textContent };
            },
            { state, height, group, index, align },
          );
          await page.mouse.dblclick(box.x, box.y);
          const log = await page.evaluate(() => (window as unknown as { log: string[] }).log);
          const dispatched = log.filter((l) => l.startsWith('dispatch'));
          const expected = box.label!.startsWith('Edit ') ? ['rules staff-'] : box.label === 'Hire more help' ? ['hiring'] : [];
          const others = log.filter((l) => !l.startsWith('dispatch'));
          const ok = dispatched.length === 1 && dispatched[0].endsWith('respondToIncident') && others.length === expected.length && others.every((o, i) => o.startsWith(expected[i]));
          if (!ok) failures.push(`${height}px, ${align}, “${box.label}”: ${log.join(', ')}`);
          cases++;
        }
      }
    }
  }
  expect(failures).toEqual([]);
  expect(cases).toBeGreaterThanOrEqual(3 * 3 * 7);
});

test('after a response, only a second tap on the same spot within the moment is dropped; taps elsewhere, later taps and keys act (R21, R53)', async ({ page }) => {
  type Found = { x: number; y: number; ms: number; slop: number; follow: string };
  // Mounts the panel in a 320 px sheet with response `pick` (or, with -1, the first that works)
  // scrolled into view so that drawing the panel again after it puts a Follow button under the finger.
  const mount = async (pick: number): Promise<Found & { pick: number }> => {
    await page.setContent('<main id="app"></main>');
    await page.addScriptTag({ content: bundle });
    return page.evaluate(
      ({ state, pick }) => {
        type Panel = { element: HTMLElement; setOpen(o: boolean): void; update(s: unknown): void };
        type Api = { PARAMS: unknown; DOUBLE_TAP_MS: number; DOUBLE_TAP_SLOP_PX: number; applyCommand(s: unknown, c: unknown, p: unknown): { state: unknown }; createIncidentsPanel(d: Document, p: unknown, a: object): Panel };
        const api = (window as unknown as { IncidentTapUnderTest: Api }).IncidentTapUnderTest;
        const w = window as unknown as { log: string[] };
        const setUp = (k: number) => {
          w.log = [];
          let current: unknown = state;
          let n = 0;
          const sheet = document.createElement('div');
          sheet.style.cssText = 'height:320px;overflow:auto;width:360px;font:16px/1.4 sans-serif';
          const panel: Panel = api.createIncidentsPanel(document, api.PARAMS, {
            command: (type: string, payload: unknown) => ({ id: `cmd-${++n}`, type, payload }),
            dispatch: (c: { id: string }) => {
              w.log.push('dispatch');
              current = api.applyCommand(current, c, api.PARAMS).state;
              panel.update(current);
            },
            onFollow: (id: string) => w.log.push(`follow ${id}`),
          });
          sheet.append(panel.element);
          document.getElementById('app')!.replaceChildren(sheet);
          panel.update(current);
          panel.setOpen(true);
          const buttons = [...panel.element.querySelectorAll('[role="group"] button:not([disabled])')] as HTMLButtonElement[];
          const button = buttons[k];
          if (button === undefined) return null;
          button.scrollIntoView({ block: 'start' });
          const r = button.getBoundingClientRect();
          return { button, x: r.left + r.width / 2, y: r.top + r.height / 2 };
        };
        const meta = { ms: api.DOUBLE_TAP_MS, slop: api.DOUBLE_TAP_SLOP_PX };
        for (let k = pick < 0 ? 0 : pick; ; k++) {
          const at = setUp(k);
          if (at === null) throw new Error('no response puts a Follow button under the finger');
          // Press it without a pointer (the guard stays off) to see what the panel draws under the spot.
          at.button.click();
          const under = document.elementFromPoint(at.x, at.y);
          const follow = under instanceof HTMLButtonElement && under.textContent!.startsWith('Follow ') ? under.textContent! : null;
          if (follow !== null || pick >= 0) {
            setUp(k);
            return { pick: k, x: at.x, y: at.y, follow: follow ?? '', ...meta };
          }
        }
      },
      { state: start(), pick },
    );
  };
  const log = () => page.evaluate(() => (window as unknown as { log: string[] }).log.slice());
  const followed = (f: Found) => `follow ${/^Follow (\S+)/.exec(f.follow)![1]}`;

  // Two separate taps on the same spot within the moment: the second would land on Follow and is dropped.
  let p = await mount(-1);
  expect(p.ms).toBe(500);
  expect(p.slop).toBe(24);
  expect(p.follow).toMatch(/^Follow pay-\d in the ledger$/);
  const pick = p.pick;
  await page.mouse.click(p.x, p.y);
  await page.mouse.click(p.x, p.y + p.slop);
  expect(await log()).toEqual(['dispatch']);
  // Once the moment has passed, the same tap acts.
  await page.waitForTimeout(p.ms + 100);
  await page.mouse.click(p.x, p.y);
  expect(await log()).toEqual(['dispatch', followed(p)]);

  // A tap on that Follow button just beyond the spot, within the moment, acts.
  p = await mount(pick);
  await page.mouse.click(p.x, p.y);
  await page.mouse.click(p.x + p.slop + 1, p.y);
  expect(await log()).toEqual(['dispatch', followed(p)]);

  // A key press on it right after a tap acts.
  p = await mount(pick);
  await page.mouse.click(p.x, p.y);
  await page.getByRole('button', { name: p.follow }).focus();
  await page.keyboard.press('Enter');
  expect(await log()).toEqual(['dispatch', followed(p)]);
});

test('two real touch taps in quick succession on any incident response change the game once and act on no other control (R21, R53)', async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch, 'touch taps need a touch profile');
  test.setTimeout(120_000);
  const state = start();
  const failures: string[] = [];
  let cases = 0;
  for (let k = 0; ; k++) {
    // The game's own viewport (index.html), as a phone reads it.
    await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><main id="app"></main>');
    await page.addScriptTag({ content: bundle });
    const box = await page.evaluate(
      ({ state, k }) => {
        type Panel = { element: HTMLElement; setOpen(o: boolean): void; update(s: unknown): void };
        type Api = { PARAMS: unknown; applyCommand(s: unknown, c: unknown, p: unknown): { state: unknown }; createIncidentsPanel(d: Document, p: unknown, a: object): Panel };
        const api = (window as unknown as { IncidentTapUnderTest: Api }).IncidentTapUnderTest;
        const w = window as unknown as { log: string[] };
        w.log = [];
        let current: unknown = state;
        let n = 0;
        const sheet = document.createElement('div');
        sheet.style.cssText = 'height:320px;overflow:auto;width:360px;font:16px/1.4 sans-serif';
        const panel: Panel = api.createIncidentsPanel(document, api.PARAMS, {
          command: (type: string, payload: unknown) => ({ id: `cmd-${++n}`, type, payload }),
          dispatch: (c: { id: string; type: string }) => {
            w.log.push(`dispatch ${c.type}`);
            current = api.applyCommand(current, c, api.PARAMS).state;
            panel.update(current);
          },
          openRules: (id: string) => w.log.push(`rules ${id}`),
          openHiring: () => w.log.push('hiring'),
          onFollow: (id: string) => w.log.push(`follow ${id}`),
        });
        sheet.append(panel.element);
        document.getElementById('app')!.replaceChildren(sheet);
        panel.update(current);
        panel.setOpen(true);
        const button = [...panel.element.querySelectorAll('[role="group"] button:not([disabled])')][k] as HTMLButtonElement | undefined;
        if (button === undefined) return null;
        button.scrollIntoView({ block: 'start' });
        const r = button.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, label: button.textContent ?? '' };
      },
      { state, k },
    );
    if (box === null) break;
    await page.touchscreen.tap(box.x, box.y);
    await page.touchscreen.tap(box.x, box.y);
    const log = await page.evaluate(() => (window as unknown as { log: string[] }).log);
    const expected = box.label.startsWith('Edit ') ? 1 : box.label === 'Hire more help' ? 1 : 0;
    const dispatched = log.filter((l) => l.startsWith('dispatch'));
    if (!(dispatched.length === 1 && dispatched[0] === 'dispatch respondToIncident' && log.length === 1 + expected && !log.some((l) => l.startsWith('follow')))) failures.push(`“${box.label}”: ${log.join(', ')}`);
    cases++;
  }
  expect(failures).toEqual([]);
  expect(cases).toBeGreaterThanOrEqual(10);
});
