// The office move (R56) in a real browser. The game comes in by save code at the growth milestone,
// as a player would carry one across: three hires made, the first working the authorisation queue
// by a rule, and the move to the office offered. Nothing is driven by a test hook (R78).
// - On desktop, Pixel 7 and the iPhone profile, in the 2D desk: the prompt waits with what the game
//   raises; moving puts the company in the office; the staff desks panel shows each hire's queue,
//   rules and recent decisions, and closes with one tap or click.
// - On desktop in 3D (Chromium, WebGL2 on SwiftShader): moving swaps the garage for the office;
//   picking a hire in the panel moves the player beside them; walking away and back up to them
//   names them, and E or a click on them opens their queue, rules and recent decisions.
// - On Pixel 7 in 3D, a tap on the person in front of the player opens the same.
// The panel's exact wording is checked in tests/ui/staff-detail.test.ts, the floor plan in
// tests/view3d/office.test.ts and the milestone in tests/sim/office.test.ts.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { PARAMS } from '../../src/params/params.ts';
import { exportCode } from '../../src/save/code.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { unlockHiring } from '../../src/sim/staff/hiring.ts';
import type { RuleSet } from '../../src/sim/staff/rules.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { openFromList, showNotice, withStationList } from '../app/stations.ts';
import { CHROMIUM_3D_LAUNCH } from '../ui/sheets-check.ts';

test.use({
  launchOptions: [async ({ browserName }: { browserName: string }, use: (v: object) => Promise<void>) => use(browserName === 'chromium' ? CHROMIUM_3D_LAUNCH : {}), { scope: 'worker' }] as never,
});

const PREVIEW = '/off/play/';
const SEED = 3232;
const RULES: RuleSet = { rules: [{ conditions: [{ signal: 'riskScore', comparison: 'ge', value: 80 }], action: 'decline' }], fallback: { action: 'approve' } };

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

let ids = 0;
function run(s: GameState, type: Command['type'], payload: unknown): GameState {
  const r = applyCommand(s, { id: `office-${++ids}`, type, payload } as Command, PARAMS);
  const rejected = r.events.find((e) => e.type === 'commandRejected');
  if (rejected !== undefined) throw new Error(`rejected: ${JSON.stringify(rejected)}`);
  return r.state;
}

/** Three hires made (payments, disputes, settlement), the first under a rule, half an hour worked; moved or not. */
function grown(moved: boolean): { state: GameState; names: string[] } {
  let s = createInitialState(SEED, PARAMS, { officeMove: true, reconciliationBreaks: true, preArbitration: true });
  s = unlockHiring(s, { day: 1, minute: 540 }, 'coreJobs', PARAMS).state;
  for (const role of ['paymentsAnalyst', 'disputesAnalyst', 'settlementAnalyst'] as const) {
    const candidate = s.staff.candidates.find((c) => c.role === role);
    if (candidate === undefined) throw new Error(`no ${role}`);
    s = run(s, 'hire', { candidateId: candidate.id });
  }
  s = run(s, 'setRules', { staffId: s.staff.members[0].id, rules: RULES });
  s = tick(s, 30_000, PARAMS).state;
  if (s.work.decisions.filter((d) => d.staffId === s.staff.members[0].id).length === 0) throw new Error('no decisions yet');
  if (moved) s = run(s, 'moveToOffice', {});
  return { state: s, names: s.staff.members.map((m) => m.name) };
}

async function startFromCode(page: Page, view: '2d' | '3d', state: GameState) {
  const code = await exportCode(state);
  await page.goto(PREVIEW);
  await page.evaluate((desk2d) => {
    localStorage.clear();
    localStorage.setItem('float.founder.settings', JSON.stringify({ version: 1, desk2d, reducedMotion: false, fov: 75, quality: 'auto', sound: false }));
  }, view === '2d');
  await page.reload();
  await page.getByText('Have a save code? Load it').click();
  await page.getByLabel('Paste a save code').fill(code);
  await page.getByRole('button', { name: 'Load save code' }).click();
  await expect(page.getByRole('region', { name: 'Status' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-view', view);
}

const staffPanel = (page: Page) => page.getByRole('region', { name: 'Staff desks' });
const deskOf = (page: Page, heading: string) => staffPanel(page).getByRole('article', { name: heading });
const walkPrompt = (page: Page) => page.getByRole('status', { name: 'Office' });

async function expectTouchSized(control: Locator) {
  const box = await control.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  expect(box?.width).toBeGreaterThanOrEqual(44);
}

/** What a hire's desk shows: their queue, their rules and their recent decisions. */
async function expectDesk(page: Page, heading: string, queueStarts: RegExp, firstRule: string | RegExp, decided: boolean) {
  const desk = deskOf(page, heading);
  await expect(desk).toBeVisible();
  const queue = desk.getByRole('region', { name: 'Queue' });
  await expect(queue.getByText(queueStarts)).toBeVisible();
  await expect(queue.getByText(/^Worked today: \d+ of \d+\.$/)).toBeVisible();
  await expect(desk.getByRole('region', { name: 'Rules' }).getByRole('listitem').first()).toHaveText(firstRule);
  const recent = desk.getByRole('region', { name: 'Recent decisions' });
  if (decided) {
    await expect(recent.getByText(/^(All \d+ decisions?|The latest 5 of \d+ decisions), newest first\.$/)).toBeVisible();
    await expect(recent.getByRole('listitem').first()).toHaveText(/^Day \d+ · \d\d:\d\d · payment pay-\d+: (approved|declined) it, by (rule 1|the fallback): “/);
  } else {
    await expect(recent.getByRole('listitem')).toHaveCount(0);
  }
}

test('the third hire offers the office; there each hire has a desk with their queue, rules and recent decisions (R56)', async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  const how = isMobile ? 'tap' : 'click';
  const { state, names } = grown(false);
  await startFromCode(page, '2d', state);

  // The milestone's prompt waits with what the game raises, and moving is one press.
  await showNotice(page, 'Move to the office', how);
  const prompt = page.getByRole('complementary', { name: 'Move to the office' });
  await expect(prompt).toContainText('3 hires in, your team has outgrown the garage.');
  const move = prompt.getByRole('button', { name: 'Move now' });
  if (isMobile) await expectTouchSized(move);
  // A double press moves once (R21): the second is ignored, not refused, so nothing shows an error.
  await (isMobile ? move.tap() : move.dblclick());
  await expect(prompt).toBeHidden();
  await withStationList(
    page,
    async () => {
      await expect(page.getByText('You are in the office: walk up to anyone to see their queue, rules and recent decisions.')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Move to the office' })).toBeHidden();
    },
    how,
  );

  // Each hire's desk: the first, then another picked from the panel.
  await openFromList(page, 'Staff desks', how);
  const picker = staffPanel(page).getByRole('group', { name: 'Member of staff' });
  await expect(picker.getByRole('button')).toHaveText(names);
  await expect(picker.getByRole('button', { name: names[0] })).toHaveAttribute('aria-pressed', 'true');
  await expectDesk(page, `${names[0]}, payments analyst`, /^Authorisation queue: (nothing waiting|\d+ waiting)\.$/, '1. If the risk score is at least 80, decline it.', true);
  await expect(deskOf(page, `${names[0]}, payments analyst`).getByRole('region', { name: 'Rules' }).getByRole('listitem').nth(1)).toHaveText('For any payment no rule matches, approve it.');
  const second = picker.getByRole('button', { name: names[1] });
  if (isMobile) await expectTouchSized(second);
  await (isMobile ? second.tap() : second.click());
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  await expect(picker.getByRole('button', { name: names[0] })).toHaveAttribute('aria-pressed', 'false');
  await expectDesk(page, `${names[1]}, disputes analyst`, /^Disputes: /, 'For every chargeback, use your judgement.', false);
  await expect(deskOf(page, `${names[0]}, payments analyst`)).toHaveCount(0);

  // One tap or click closes it.
  const close = page.getByRole('button', { name: 'Close Staff desks' }).first();
  await (isMobile ? close.tap() : close.click());
  await expect(staffPanel(page)).toBeHidden();
  expect(errors).toEqual([]);
});

test('in 3D the move swaps the garage for the office, and walking up to a hire lets E or a click open their desk (R56)', async ({ page, isMobile, browserName }) => {
  test.skip(isMobile || browserName !== 'chromium', 'desktop controls, with WebGL2 on SwiftShader (R5)');
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  const { state, names } = grown(false);
  await startFromCode(page, '3d', state);
  await expect(page.getByRole('img', { name: 'The garage, seen in first person' })).toBeVisible();
  await showNotice(page, 'Move to the office');
  await page.getByRole('complementary', { name: 'Move to the office' }).getByRole('button', { name: 'Move now' }).click();
  await expect(page.getByRole('img', { name: 'The office, seen in first person' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'The garage, seen in first person' })).toHaveCount(0);

  // Picking a hire in the panel moves the player beside them (R7).
  await openFromList(page, 'Staff desks');
  await staffPanel(page).getByRole('group', { name: 'Member of staff' }).getByRole('button', { name: names[2] }).click();
  await expect(deskOf(page, `${names[2]}, settlement and reconciliation analyst`)).toBeVisible();
  await page.getByRole('button', { name: 'Close Staff desks' }).first().click();
  const named = `${names[2]}: press E or click to see their queue, rules and recent decisions.`;
  await expect(walkPrompt(page)).toHaveText(named);

  // Standing beside them, looking at them: a click on them, in the middle of the view, opens their desk.
  const size = page.viewportSize();
  if (size === null) throw new Error('no viewport');
  await page.mouse.click(size.width / 2, size.height / 2);
  await expect(deskOf(page, `${names[2]}, settlement and reconciliation analyst`)).toBeVisible();
  await page.getByRole('button', { name: 'Close Staff desks' }).first().click();
  await expect(staffPanel(page)).toBeHidden();

  // Walk away from them, and up to them again: they are named, and E opens their desk.
  await page.keyboard.down('s');
  await expect(walkPrompt(page)).not.toHaveText(named, { timeout: 10_000 });
  await page.keyboard.up('s');
  await page.keyboard.down('w');
  await expect(walkPrompt(page)).toHaveText(named, { timeout: 10_000 });
  await page.keyboard.up('w');
  await page.keyboard.press('e');
  await expectDesk(page, `${names[2]}, settlement and reconciliation analyst`, /^Settlement: /, 'For every day’s settlement batch, use your judgement.', false);
  expect(errors).toEqual([]);
});

test('on a phone in 3D, a tap on the hire in front of the player opens their desk (R6, R56)', async ({ page, isMobile, browserName }) => {
  test.skip(!isMobile || browserName !== 'chromium', 'touch, with WebGL2 on SwiftShader');
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  const { state, names } = grown(true);
  await startFromCode(page, '3d', state);
  await expect(page.getByRole('img', { name: 'The office, seen in first person' })).toBeVisible();
  await openFromList(page, 'Staff desks', 'tap');
  await staffPanel(page).getByRole('group', { name: 'Member of staff' }).getByRole('button', { name: names[0] }).tap();
  await page.getByRole('button', { name: 'Close Staff desks' }).first().tap();
  await expect(staffPanel(page)).toBeHidden();
  await expect(walkPrompt(page)).toHaveText(`${names[0]}: tap them to see their queue, rules and recent decisions.`);
  const size = page.viewportSize();
  if (size === null) throw new Error('no viewport');
  await page.touchscreen.tap(size.width / 2, size.height / 2);
  await expectDesk(page, `${names[0]}, payments analyst`, /^Authorisation queue: /, '1. If the risk score is at least 80, decline it.', true);
  expect(errors).toEqual([]);
});
