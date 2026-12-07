// A seeded sweep of staff-mistake costs reaching the notice slot (R53, R57, R86) in a real browser
// engine. Real states from the core: a settlement analyst's skipped batches raise an incident, and
// later skips join it as further costs while it is open. The player says Later to the incident notice
// or Got it to the feed's item at random. Checked after every step against a simple model: each
// staff-mistake feed entry (key '<incident>:<n>') is raised in the slot at least once, by the incident
// notice (a new incident, ':1') or by the feed's item (a further cost, ':2' on), and the feed's item
// never raises a first cost, which is the incident notice's.
import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';
import { build } from 'vite';
import { PARAMS } from '../../src/params/params.ts';
import { noteIncidents } from '../../src/sim/staff/incidents.ts';
import type { StaffDecision } from '../../src/sim/staff/work.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { feedEntries } from '../../src/ui/feed.ts';
import { member } from '../sim/bank.fixtures.ts';

const P = PARAMS;
const SEED = 4186;
const RUNS = 40;
const STEPS = 12;

let bundle = '';
test.beforeAll(async () => {
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    build: { write: false, minify: false, lib: { entry: resolve(import.meta.dirname, 'notice-slot.incident-cost.entry.ts'), formats: ['iife'], name: 'IncidentCostUnderTest', fileName: 'ic' } },
  });
  const outputs = Array.isArray(out) ? out : [out];
  for (const o of outputs) for (const chunk of (o as { output: { type: string; code?: string }[] }).output) if (chunk.type === 'chunk') bundle += chunk.code;
});

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const skip = (n: number, day: number): StaffDecision => ({
  id: `dec-${n}`, staffId: 'staff-1', station: 'settlement', itemId: `settlement-day-${day}`, day, minute: 960,
  source: { kind: 'fallback' }, rule: null, fallback: { action: 'run' }, intended: 'run', done: 'skip', mistake: 'slip', errorBps: 800, queue: 1, capacity: 1,
});

/** A run of states: each step a skipped batch costs money, joining the open incident or, after the player closes it, raising a new one. */
function states(r: () => number): GameState[] {
  const s0 = createInitialState(1, P);
  const decisions = Array.from({ length: STEPS + 1 }, (_, i) => skip(i + 1, i + 1));
  let s: GameState = { ...s0, staff: { ...s0.staff, members: [member({ id: 'staff-1', role: 'settlementAnalyst', skill: 3, capacity: 100, salaryPence: 60_000 })] }, work: { ...s0.work, decisions } };
  const out = [s];
  for (let day = 1; day <= STEPS; day++) {
    // Sometimes the player has closed the open incident, so the next cost raises a new one.
    if (r() < 0.25) s = { ...s, incidents: { ...s.incidents, items: s.incidents.items.map((i) => (i.status === 'open' ? { ...i, status: 'closed' } : i)) } } as GameState;
    s = noteIncidents(s, [{ type: 'payoutsDelayed', day, earliestPayoutDay: day + 2, merchants: [], total: 1_000 * day }], P).state;
    out.push(s);
  }
  return out;
}

test('every staff-mistake cost reaches the slot once an incident is open, by the incident notice or the feed’s item (R86)', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setContent('<main id="app"></main>');
  await page.addScriptTag({ content: bundle });
  const r = rng(SEED);
  let further = 0;
  for (let run = 0; run < RUNS; run++) {
    const seq = states(r);
    const keys = seq.map((s) => feedEntries(s, P).filter((e) => e.kind === 'staffMistake').map((e) => ({ key: e.key, title: e.title, text: e.text })));
    const choices = seq.map(() => [r(), r()]);
    const failures = await page.evaluate(
      ({ seq, keys, choices }) => {
        type N = { element: HTMLElement; update(s: unknown): void; reset?(s: unknown): void };
        const api = (window as unknown as { IncidentCostUnderTest: { PARAMS: unknown; createFeedNotice(d: Document, p: unknown, a: object): N; createIncidentNotice(d: Document, p: unknown, a: object): N } }).IncidentCostUnderTest;
        const feed = api.createFeedNotice(document, api.PARAMS, { openFeed: () => {} });
        const inc = api.createIncidentNotice(document, api.PARAMS, { openIncidents: () => {} });
        document.getElementById('app')!.replaceChildren(feed.element, inc.element);
        feed.reset!(seq[0]);
        inc.update(seq[0]);
        const raised = new Set<string>();
        const failures: string[] = [];
        for (let i = 1; i < seq.length; i++) {
          feed.update(seq[i]);
          inc.update(seq[i]);
          // What the slot holds now: the feed's item by its heading (one entry's title), the incident notice by being shown.
          // Titles are shared by an incident's costs, so the entry is known by heading and body together.
          const feedHeading = feed.element.hidden ? null : feed.element.querySelector('h2')!.textContent;
          const feedBody = feed.element.hidden ? '' : (feed.element.querySelector('p')!.textContent ?? '');
          for (const k of keys[i]) {
            if (feedHeading === k.title && (feedBody === k.text || feedBody.startsWith(`${k.text} `))) {
              if (k.key.endsWith(':1')) failures.push(`step ${i}: feed item raised first cost ${k.key}`);
              raised.add(k.key);
            }
          }
          // The incident notice raises a new incident (its first cost).
          if (!inc.element.hidden) for (const k of keys[i]) if (k.key.endsWith(':1') && !keys[i - 1].some((p) => p.key === k.key)) raised.add(k.key);
          // The feed's item stands for every new entry: one it counts but does not head is raised as "N more".
          const more = /(\d+) more new entr/.exec(feedBody);
          if (more !== null) for (const k of keys[i]) if (!k.key.endsWith(':1') && !keys[i - 1].some((p) => p.key === k.key)) raised.add(k.key);
          // The player answers at random.
          if (!feed.element.hidden && choices[i][0] < 0.5) (feed.element.querySelectorAll('button')[1] as HTMLButtonElement).click();
          if (!inc.element.hidden && choices[i][1] < 0.5) (inc.element.querySelector('button:last-of-type') as HTMLButtonElement).click();
        }
        const all = keys[keys.length - 1].map((k) => k.key);
        for (const k of all) if (!raised.has(k)) failures.push(`${k} never reached the slot`);
        return failures;
      },
      { seq, keys, choices },
    );
    expect(failures, `seed ${SEED} run ${run}`).toEqual([]);
    further += keys[keys.length - 1].filter((k) => !k.key.endsWith(':1')).length;
  }
  // The sweep reached many further costs on open incidents.
  expect(further).toBeGreaterThan(100);
});
