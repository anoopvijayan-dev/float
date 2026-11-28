// Hardener sweep for the T09 review finding (R32, P4): a failed merchant's reserve was released on
// failedDay + failedReleaseAfterDays while chargebacks that arrived late in its window were still
// open, so their reserve share fell on your cash. The other sweeps never reach that case (their
// "waitedReleases" count is 0), so this one pushes chargebacks to the end of the window and makes
// fights slow, then checks from the events alone, in event order:
// - no reserve of a failed merchant, and no fixed reserve of a departed one, is released while one
//   of its chargebacks is open or being fought;
// - once a failed merchant's reserve has been released, no chargeback on it arrives, and none is
//   recovered from your cash, so the reserve was never handed back ahead of a chargeback it had to cover;
// - P4: any cash part of a recovery for a failed merchant comes with its reserve at zero.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { trialBalance } from '../../src/sim/ledger.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { reserveHeld } from '../../src/sim/reserves.ts';
import { createInitialState } from '../../src/sim/state.ts';
import { withoutBank } from './steady.ts';

const SEED = 20261128;
const GAMES = 250;
const TYPES = Object.fromEntries(
  Object.entries(PARAMS.merchants.types).map(([k, t]) => [
    k,
    { ...t, failureBps: { minBps: 300, maxBps: 1_200 }, fraudBps: { minBps: 300, maxBps: 1_000 }, disputeBps: { minBps: 1_500, maxBps: 4_000 } },
  ]),
) as unknown as typeof PARAMS.merchants.types;
const W = PARAMS.disputes.windowDays;
const P: Params = withoutBank({
  ...PARAMS,
  merchants: { ...PARAMS.merchants, leaveBelowSatisfaction: 55, types: TYPES },
  disputes: { ...PARAMS.disputes, fraudDelayDays: { min: 4, max: 6 }, nonFraudDelayDays: { min: W - 3, max: W }, fightResolveDays: { min: 3, max: 6 } },
});

function rand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

describe(`late chargebacks against a failed or departed merchant's reserve (seed ${SEED}, ${GAMES} games)`, () => {
  it('never releases a reserve that waits for chargebacks while one is unresolved, nor ahead of a chargeback it had to cover', () => {
    const r = rand(SEED);
    const failures: string[] = [];
    const stats = { failed: 0, left: 0, failedReleases: 0, fixedLeftReleases: 0, waited: 0, lateArrivals: 0, cashAfterFailure: 0 };
    for (let g = 0; g < GAMES && failures.length < 5; g++) {
      const seed = int(r, 0, 2 ** 32 - 1);
      const fail = (what: string) => failures.push(`seed ${seed}: ${what}`);
      let s = createInitialState(seed, P);
      const status = new Map<string, { kind: 'failed' | 'left'; day: number }>();
      const openCb = new Map<string, string>();
      const releasedFailed = new Set<string>();
      let c = 0;
      const days = int(r, 20, 34);
      while (s.clock.day <= days && s.bank.runEnd === null && failures.length < 5) {
        const roll = r();
        const queue = authorisationQueue(s);
        const open = disputesQueue(s);
        let command: Command | null = null;
        if (roll < 0.45 && queue.length > 0) command = { id: `c${c++}`, type: 'approvePayment', payload: { paymentId: queue[int(r, 0, queue.length - 1)].id } };
        else if (roll < 0.5 && open.length > 0) {
          const t = open[int(r, 0, open.length - 1)];
          command = r() < 0.5 && t.available.length > 0 ? { id: `c${c++}`, type: 'fightChargeback', payload: { chargebackId: t.id, evidence: [t.available[0]] } } : { id: `c${c++}`, type: 'acceptChargeback', payload: { chargebackId: t.id } };
        } else if (roll < 0.58) command = { id: `c${c++}`, type: 'runSettlement', payload: {} };
        const out = command === null ? tick(s, int(r, 1, 90_000), P) : applyCommand(s, command, P);
        s = out.state;
        for (const e of out.events) {
          if (e.type === 'merchantFailed' || e.type === 'merchantLeft') {
            status.set(e.merchantId, { kind: e.type === 'merchantFailed' ? 'failed' : 'left', day: e.day });
            if (e.type === 'merchantFailed') stats.failed++;
            else stats.left++;
          }
          if (e.type === 'chargebackArrived') {
            openCb.set(e.chargebackId, e.merchantId);
            if (status.get(e.merchantId)?.kind === 'failed') stats.lateArrivals++;
            if (releasedFailed.has(e.merchantId)) fail(`${e.chargebackId} arrived for ${e.merchantId} after its reserve was released`);
          }
          if (e.type === 'chargebackAccepted' || e.type === 'chargebackWon' || e.type === 'chargebackLost' || e.type === 'chargebackLostByDefault') openCb.delete(e.chargebackId);
          if (e.type === 'reserveReleased') {
            const st = status.get(e.merchantId);
            const hold = s.reserves.holds.find((h) => h.id === e.holdId)!;
            const waits = st?.kind === 'failed' || (st?.kind === 'left' && hold.kind === 'fixed');
            if (!waits) continue;
            if (st!.kind === 'failed') {
              stats.failedReleases++;
              releasedFailed.add(e.merchantId);
            } else stats.fixedLeftReleases++;
            if ([...openCb.values()].includes(e.merchantId)) fail(`${e.holdId} of ${st!.kind} ${e.merchantId} released with a chargeback unresolved`);
            const due = st!.day + (st!.kind === 'failed' ? P.reserves.failedReleaseAfterDays : P.reserves.fixedReleaseAfterDays);
            if (s.clock.day < due) fail(`${e.holdId} released on day ${s.clock.day}, before day ${due}`);
            if (s.clock.day > due) stats.waited++;
          }
          if (e.type === 'chargebackRecovered' && status.get(e.merchantId)?.kind === 'failed' && e.fromCash > 0) {
            stats.cashAfterFailure++;
            if (releasedFailed.has(e.merchantId)) fail(`${e.chargebackId} took ${e.fromCash} from cash after ${e.merchantId}'s reserve was released`);
            if (reserveHeld(s.ledger, e.merchantId) !== 0) fail(`${e.chargebackId} took cash with reserve left`);
          }
        }
        if (trialBalance(s.ledger) !== 0n) fail('ledger does not balance');
      }
    }
    console.log(`late merchant sweep seed ${SEED}: ${JSON.stringify(stats)}`);
    expect(failures).toEqual([]);
    // The case the review found is actually reached: releases that had to wait for a chargeback.
    expect(stats.failed).toBeGreaterThan(30);
    expect(stats.lateArrivals).toBeGreaterThan(30);
    expect(stats.failedReleases).toBeGreaterThan(10);
    expect(stats.waited).toBeGreaterThan(0);
    expect(stats.cashAfterFailure).toBeGreaterThan(0);
  });
});
