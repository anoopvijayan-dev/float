// Reconciliation breaks in a real browser (R34, R21): a game carried in by save code, with its day's
// batch run and the network's report disagreeing on its captures, shows each open break in the
// settlement panel with the payout it holds. Resolving one (a double press applies once) closes it
// in the player's name and leaves the rest open. Driven through roles and labels in the 2D desk.
import { expect, test } from '@playwright/test';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { exportCode } from '../../src/save/code.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { openBreaks } from '../../src/sim/recon.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { openFromList } from '../app/stations.ts';

/** Every capture shows twice in the network's report: the batch breaks on each. */
const ALL_DUPLICATE: Params = { ...PARAMS, recon: { ...PARAMS.recon, duplicateBps: 10_000, missingBps: 0, mismatchBps: 0 } };

let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `re${++ids}`, type, payload } as Command, ALL_DUPLICATE).state;

/** Day 1 with breaks on: every payment approved until 14:00, then settlement run, so each capture breaks. */
function brokenGame(): GameState {
  let s = createInitialState(11, PARAMS, { reconciliationBreaks: true });
  while (minuteOfDay(s.clock, PARAMS.clock) < 14 * 60) {
    for (const q of authorisationQueue(s)) s = run(s, 'approvePayment', { paymentId: q.id });
    s = tick(s, 1_000, ALL_DUPLICATE).state;
  }
  for (const q of authorisationQueue(s)) s = run(s, 'approvePayment', { paymentId: q.id });
  return run(s, 'runSettlement', {});
}

test('the settlement panel lists each open break with what it holds, and resolves one once (R34)', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const game = brokenGame();
  const open = openBreaks(game);
  expect(open.length).toBeGreaterThan(1);
  const code = await exportCode(game);

  await page.goto('/off/play/');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('float.founder.settings', JSON.stringify({ version: 1, desk2d: true, reducedMotion: false, fov: 75, quality: 'auto', sound: false }));
  });
  await page.reload();
  await page.getByText('Have a save code? Load it').click();
  await page.getByLabel('Paste a save code').fill(code);
  await page.getByRole('button', { name: 'Load save code' }).click();

  await openFromList(page, 'Settlement');
  const panel = page.getByRole('region', { name: 'Settlement' });
  await expect(panel.getByText(new RegExp(`${open.length} reconciliation breaks open: the payouts they hold are not paid until each is resolved\\.`))).toBeVisible();
  const recon = panel.getByRole('region', { name: 'Reconciliation breaks' });
  await expect(recon.getByRole('listitem', { name: /^Break break-\d+$/ })).toHaveCount(open.length);
  const first = recon.getByRole('listitem', { name: `Break ${open[0].id}` });
  await expect(first.getByText(new RegExp(`^Duplicate capture in batch-1: ${open[0].paymentId} for .+ is £[\\d,]+\\.\\d\\d in your ledger, but the network’s report shows it twice`))).toBeVisible();
  await expect(first.getByText(/^Holds .+’s payout of £[\d,]+\.\d\d from batch-1 at its payout day\.$/)).toBeVisible();

  await first.getByRole('button', { name: `Resolve ${open[0].id}` }).dblclick();
  await expect(recon.getByRole('listitem', { name: /^Break break-\d+$/ })).toHaveCount(open.length - 1);
  await expect(recon.getByText(new RegExp(`^${open[0].id}, duplicate capture on ${open[0].paymentId}: resolved by you on Day 1 · \\d\\d:\\d\\d, at no cost\\.$`))).toBeVisible();
  // A double press resolved one break, not the next.
  await expect(recon.getByRole('listitem', { name: `Break ${open[1].id}` })).toBeVisible();
  expect(errors).toEqual([]);
});
