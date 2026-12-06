// A seeded sweep of the slim bar (R84, P16) on desktop, Pixel 7 and the iPhone profile, in the 2D
// desk and the 3D view. Each case picks a compact viewport from the ranges P16 names (360–799 wide by
// 560–1,200 tall, or 640–1,000 wide by 280–499 tall), a day from 1 to 999, cash of up to eight digits
// of pounds either side of zero, a time before the cutoff, and a warning mark (none, each figure's
// name, or a count). The bar's own values are written in, through the game's own formatters, and the
// bar is measured in the same task, before the next frame can redraw them. An independent check of
// the boxes: the bar is on the top edge and at most 56 px tall; every value is inside it and the
// viewport, on one line, not overflowing its group, clear of the pause control, and no two of the
// values, the warning mark and the chevron overlap. Boundary cases come first, then seeded ones.
import { expect, test, type Page } from '@playwright/test';
import { formatClockTime, formatGameTime, formatMoney } from '../../src/ui/format.ts';
import { PARAMS } from '../../src/params/params.ts';
import { skipTutorial } from '../app/tutorial-skip.ts';

const PREVIEW = '/off/play/';
const SEED = 4084;
const SEEDED_CASES = 150;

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

interface Case {
  width: number;
  height: number;
  time: string;
  cash: string;
  cutoff: string;
  warning: string;
}

const MAX_PENCE = 9_999_999_999;
const WARNINGS = ['', 'Collateral', 'Next deadline', 'Chargeback ratio', '2 figures', '3 figures'];
const { openMinute, cutoffMinute } = PARAMS.clock;

function cutoffText(minute: number): string {
  const left = cutoffMinute - minute;
  return `${formatClockTime(cutoffMinute)} (in ${Math.floor(left / 60)}h ${String(left % 60).padStart(2, '0')}m)`;
}

function makeCase(width: number, height: number, day: number, minute: number, pence: number, warning: string): Case {
  return { width, height, time: formatGameTime(day, minute), cash: formatMoney(pence), cutoff: cutoffText(minute), warning };
}

function cases(): Case[] {
  const out: Case[] = [];
  // Boundaries: the narrowest and widest compact viewports, the longest values and every mark.
  for (const [w, h] of [[360, 560], [360, 1200], [799, 560], [640, 280], [1000, 499], [799, 499]] as const) {
    for (const pence of [-MAX_PENCE, MAX_PENCE, 0, -1]) {
      for (const warning of ['Chargeback ratio', '3 figures', '']) out.push(makeCase(w, h, 999, cutoffMinute - 1, pence, warning));
    }
    out.push(makeCase(w, h, 1, openMinute, 500_000, 'Collateral'));
  }
  const rand = mulberry32(SEED);
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
  for (let i = 0; i < SEEDED_CASES; i++) {
    const landscape = rand() < 0.4;
    const width = landscape ? int(640, 1000) : int(360, 799);
    const height = landscape ? int(280, 499) : int(560, 1200);
    const digits = int(1, 10);
    const pence = (rand() < 0.5 ? -1 : 1) * Math.min(MAX_PENCE, int(10 ** (digits - 1), 10 ** digits - 1));
    out.push(makeCase(width, height, int(1, 999), int(openMinute, cutoffMinute), pence, WARNINGS[int(0, WARNINGS.length - 1)]));
  }
  return out;
}

async function startNew(page: Page, desk2d: boolean) {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto(PREVIEW);
  await page.evaluate((d) => {
    localStorage.clear();
    localStorage.setItem('float.founder.settings', JSON.stringify({ version: 1, desk2d: d, reducedMotion: false, fov: 75, quality: 'auto', sound: false }));
  }, desk2d);
  await page.reload();
  await page.getByRole('button', { name: 'Start' }).click();
  await skipTutorial(page);
  await expect(page.getByRole('region', { name: 'Status' })).toBeVisible();
}

/** Writes the case's values into the bar and measures it in one go; returns what is wrong, if anything. */
function measure(page: Page, c: Case): Promise<string[]> {
  return page.evaluate((c) => {
    const problems: string[] = [];
    const bar = document.querySelector('.slim-bar') as HTMLElement;
    const set = (cls: string, text: string) => {
      const dd = document.querySelector(`.slim > .${cls} > dd`) as HTMLElement;
      dd.textContent = text;
      return dd;
    };
    const values: [string, HTMLElement][] = [
      ['Time', set('time', c.time)],
      ['Cash', set('cash', c.cash)],
      ['Cutoff', set('cutoff', c.cutoff)],
    ];
    const warningGroup = document.querySelector('.slim > .warning') as HTMLElement;
    warningGroup.hidden = c.warning === '';
    if (c.warning !== '') values.push(['Warning', set('warning', c.warning)]);
    if (document.documentElement.dataset.layout !== 'compact') problems.push(`layout ${document.documentElement.dataset.layout}`);
    const b = bar.getBoundingClientRect();
    if (Math.abs(b.top) > 0.5) problems.push(`bar top ${b.top}`);
    if (b.height > 56) problems.push(`bar height ${b.height}`);
    const pause = (bar.querySelector('.pause') as HTMLElement).getBoundingClientRect();
    if (pause.width < 44 || pause.height < 44) problems.push(`pause ${pause.width}×${pause.height}`);
    const boxes: [string, DOMRect][] = [['Chevron', (bar.querySelector('.chevron') as HTMLElement).getBoundingClientRect()]];
    for (const [name, dd] of values) {
      const r = dd.getBoundingClientRect();
      boxes.push([name, r]);
      if (r.width === 0 || r.height === 0) problems.push(`${name} not drawn`);
      if (r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) problems.push(`${name} outside the bar vertically`);
      if (r.left < pause.right - 0.5) problems.push(`${name} under the pause control`);
      if (r.right > innerWidth + 0.5) problems.push(`${name} past the viewport (${r.right} > ${innerWidth})`);
      const lines = new Set([...dd.getClientRects()].map((x) => Math.round(x.top)));
      if (lines.size !== 1) problems.push(`${name} on ${lines.size} lines`);
      const group = dd.parentElement as HTMLElement;
      if (group.scrollWidth > group.clientWidth + 0.5) problems.push(`${name} overflows its group`);
    }
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const [n, p] = boxes[i];
        const [m, q] = boxes[j];
        const overlap = Math.min(p.right, q.right) - Math.max(p.left, q.left) > 0.5 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 0.5;
        if (overlap) problems.push(`${n} overlaps ${m}`);
      }
    }
    return problems;
  }, c);
}

for (const view of ['2d', '3d'] as const) {
  test(`seeded sweep (seed ${SEED}): the slim bar stays whole at any compact viewport and value, in the ${view === '2d' ? '2D desk' : '3D view'} (R84, R87, P16)`, async ({ page }) => {
    test.setTimeout(240_000);
    await startNew(page, view === '2d');
    const all = cases();
    const failures: string[] = [];
    for (const c of all) {
      await page.setViewportSize({ width: c.width, height: c.height });
      const problems = await measure(page, c);
      if (problems.length > 0) failures.push(`${c.width}×${c.height} ${c.time} | ${c.cash} | ${c.cutoff} | ${c.warning || '-'}: ${problems.join('; ')}`);
    }
    expect(failures, `${failures.length} of ${all.length} cases`).toEqual([]);
    expect(all.length).toBe(6 * 13 + SEEDED_CASES);
  });
}
