// Pre-arbitration in a real browser (R29, R21): a game carried in by save code, with a won
// chargeback the issuer has contested, shows the case in the disputes panel with its deadline and
// what is at stake. Accepting it (a double press applies once) records the final outcome in the
// player's name, the amount again with no fee. Driven through roles and labels in the 2D desk.
import { expect, test } from '@playwright/test';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { exportCode } from '../../src/save/code.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { prearbQueue, type PrearbCase } from '../../src/sim/prearb.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { openFromList } from '../app/stations.ts';

/** Every won fight is contested, so the first win opens a case. */
const CONTESTED: Params = { ...PARAMS, prearb: { ...PARAMS.prearb, contestBps: 10_000 } };

let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `pe${++ids}`, type, payload } as Command, CONTESTED).state;

/** Approves every payment, fights every chargeback with all the merchant can supply and settles each day, until a case opens. */
function contestedGame(): GameState {
  let s = createInitialState(13, PARAMS, { preArbitration: true });
  while (prearbQueue(s).length === 0) {
    if (s.clock.day > 30 || s.bank.runEnd !== null) throw new Error('no case opened');
    for (const q of authorisationQueue(s)) s = run(s, 'approvePayment', { paymentId: q.id });
    for (const c of s.disputes.items.filter((x) => x.status === 'open')) {
      s = c.available.length > 0 ? run(s, 'fightChargeback', { chargebackId: c.id, evidence: c.available }) : run(s, 'acceptChargeback', { chargebackId: c.id });
    }
    // Settlement before the cutoff, so the merchants stay and their payments keep coming.
    if (s.clock.msIntoDay >= CONTESTED.clock.realMsPerBusinessDay - 10_000 && s.settlement.lastRunDay !== s.clock.day) s = run(s, 'runSettlement', {});
    s = tick(s, 1_000, CONTESTED).state;
  }
  return s;
}

test('the disputes panel lists a pre-arbitration case with what is at stake, and accepts it once (R29)', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const game = contestedGame();
  const [chargeback] = prearbQueue(game);
  const pa = chargeback.prearb as PrearbCase;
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

  await openFromList(page, 'Disputes');
  const panel = page.getByRole('region', { name: 'Disputes' });
  const cases = panel.getByRole('region', { name: 'Pre-arbitration cases to answer' });
  const article = cases.getByRole('article', { name: /^Pre-arbitration case of £[\d,]+\.\d\d at .+: / });
  await expect(article).toHaveCount(1);
  await expect(article.getByText(new RegExp(`^${chargeback.id} on ${chargeback.paymentId}, won on Day \\d+ · \\d\\d:\\d\\d; the issuer has contested it again$`))).toBeVisible();
  await expect(article.getByText(/^Accept: £[\d,]+\.\d\d leaves your cash again, with no fee\. Fight once more and lose: £[\d,]+\.\d\d and a £50\.00 pre-arbitration fee\./)).toBeVisible();
  await expect(article.getByText(new RegExp(`^Day ${pa.deadlineDay} · 17:00 \\(in \\d business days?\\)\\. Unanswered by then, it is lost by default, fee and all\\.$`))).toBeVisible();
  await expect(article.getByRole('button', { name: 'Fight once more with chosen evidence' })).toBeDisabled();

  await article.getByRole('button', { name: 'Accept' }).dblclick();
  await expect(cases.getByText('No pre-arbitration cases to answer.')).toBeVisible();
  const outcomes = panel.getByRole('region', { name: 'Pre-arbitration outcomes' });
  // A double press accepted it once: one outcome, the amount alone.
  await expect(outcomes.getByRole('listitem')).toHaveCount(1);
  await expect(outcomes.getByText(new RegExp(`^${pa.id} on ${chargeback.id}, .+: Accepted by you on Day \\d+ · \\d\\d:\\d\\d: £[\\d,]+\\.\\d\\d left your cash again, with no fee\\. `))).toBeVisible();
  expect(errors).toEqual([]);
});
