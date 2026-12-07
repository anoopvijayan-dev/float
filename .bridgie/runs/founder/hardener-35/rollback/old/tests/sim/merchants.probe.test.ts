// Hardener probe for merchant failure and churn (R32, R43, P1, P4, P5, P7, P8), independent of
// merchants.sweep.test.ts: it plays under the shipped PARAMS as well as stressed ones, uses
// multi-day ticks, and checks P4 at the exact ledger posting of each recovery (not after the step),
// from raw ledger lines rather than the settlement helpers. It also replays every game from its
// inputs (P7) and re-sends applied commands after a failure (P8).
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { applyCommand, replay, step, type Command, type Input } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { merchantAccount, trialBalance } from '../../src/sim/ledger.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import type { GameState } from '../../src/sim/state.ts';
import { createInitialState } from '../../src/sim/state.ts';

const SEED = 20261128;
const STRESSED_TYPES = Object.fromEntries(
  Object.entries(PARAMS.merchants.types).map(([k, t]) => [k, { ...t, failureBps: { minBps: 500, maxBps: 3_000 }, fraudBps: { minBps: 1_000, maxBps: 3_000 } }]),
) as unknown as typeof PARAMS.merchants.types;
const STRESSED: Params = { ...PARAMS, merchants: { ...PARAMS.merchants, leaveBelowSatisfaction: 65, types: STRESSED_TYPES } };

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

/** A merchant account's balance after the posting with sequence `seq`, from raw ledger lines. */
function balanceAt(s: GameState, account: string, seq: number): number {
  let total = 0;
  for (const p of s.ledger.postings) {
    if (p.seq > seq) break;
    for (const l of p.lines) if (l.account === account) total += l.amount;
  }
  return total;
}

function play(params: Params, label: string, games: number, failures: string[], stats: Record<string, number>): void {
  const r = rand(SEED ^ label.length);
  const DAY = params.clock.realMsPerBusinessDay;
  for (let g = 0; g < games && failures.length < 5; g++) {
    const seed = int(r, 0, 2 ** 32 - 1);
    const fail = (what: string) => failures.push(`${label} seed ${seed}: ${what}`);
    let s = createInitialState(seed, params);
    const inputs: Input[] = [];
    const applied: Command[] = [];
    const stoppedOn = new Map<string, number>();
    const failedIds = new Set<string>();
    // Chargebacks unresolved, by id, to their merchant; and each merchant's opens at which one was.
    const openCb = new Map<string, string>();
    const blocked = new Map<string, Set<number>>();
    let c = 0;
    const lastDay = int(r, 15, 40);
    while (s.clock.day <= lastDay && failures.length < 5) {
      const roll = r();
      const queue = authorisationQueue(s);
      const open = disputesQueue(s);
      let input: Input;
      if (roll < 0.45 && queue.length > 0) {
        input = { kind: 'command', command: { id: `c${c++}`, type: r() < 0.75 ? 'approvePayment' : 'declinePayment', payload: { paymentId: queue[int(r, 0, queue.length - 1)].id } } };
      } else if (roll < 0.52 && open.length > 0) {
        input = { kind: 'command', command: { id: `c${c++}`, type: 'acceptChargeback', payload: { chargebackId: open[0].id } } };
      } else if (roll < 0.6) {
        input = { kind: 'command', command: { id: `c${c++}`, type: 'runSettlement', payload: {} } };
      } else if (roll < 0.62 && applied.length > 0) {
        // P8: an applied command sent again is ignored, whatever has failed since.
        input = { kind: 'command', command: applied[int(r, 0, applied.length - 1)] };
      } else {
        // Some ticks cross several opens at once (up to 4 business days).
        input = { kind: 'tick', ms: r() < 0.15 ? int(r, DAY, 4 * DAY) : int(r, 1, 60_000) };
      }
      const before = s;
      const out = step(s, input, params);
      s = out.state;
      inputs.push(input);
      if (input.kind === 'command') {
        if (before.appliedCommandIds.includes(input.command.id)) {
          stats.dupes++;
          if (out.state !== before || out.events.length !== 1 || out.events[0].type !== 'commandIgnored') fail(`repeat of ${input.command.id} changed state`);
        } else if (out.events[0]?.type === 'commandApplied') applied.push(input.command);
      }
      let lastSeq = before.ledger.nextSeq - 1;
      for (const e of out.events) {
        if ('postingId' in e && typeof e.postingId === 'string') lastSeq = Number(e.postingId.slice(1));
        if (e.type === 'dayStarted') for (const m of openCb.values()) blocked.set(m, (blocked.get(m) ?? new Set()).add(e.day));
        if (e.type === 'chargebackArrived') openCb.set(e.chargebackId, e.merchantId);
        if (e.type === 'chargebackAccepted' || e.type === 'chargebackWon' || e.type === 'chargebackLost' || e.type === 'chargebackLostByDefault') openCb.delete(e.chargebackId);
        if (e.type === 'merchantFailed' || e.type === 'merchantLeft') {
          stats[e.type]++;
          if (stoppedOn.has(e.merchantId)) fail(`${e.merchantId} stopped twice`);
          stoppedOn.set(e.merchantId, e.day);
          if (e.type === 'merchantFailed') failedIds.add(e.merchantId);
        }
        if (e.type === 'paymentArrived' && stoppedOn.has(e.merchantId)) fail(`${e.paymentId} arrived for stopped ${e.merchantId}`);
        // In event order: a payout paid before the failure in the same multi-day tick is fine.
        if (e.type === 'payoutPaid' && failedIds.has(e.merchantId)) fail(`payout to failed ${e.merchantId}`);
        if (e.type === 'chargebackRecovered') {
          stats.recoveries++;
          if (e.fromUnsettled + e.fromReserve + e.fromCash !== e.total) fail(`${e.chargebackId} split does not add up`);
          if (e.fromCash > 0) {
            stats.cashRecoveries++;
            // P4 at the moment of the recovery: no reserve left, and no unsettled funds beyond the
            // service charge still to be taken on captures not yet batched.
            const reserve = -balanceAt(s, merchantAccount(e.merchantId, 'reserve'), lastSeq);
            const owed = -balanceAt(s, merchantAccount(e.merchantId, 'unsettled'), lastSeq);
            const batched = new Set(s.settlement.batches.flatMap((b) => b.paymentIds));
            const m = s.merchants.find((x) => x.id === e.merchantId)!;
            const pendingGross = s.payments.items.filter((p) => p.merchantId === m.id && p.status === 'captured' && !batched.has(p.id)).reduce((a, p) => a + p.signals.amount, 0);
            const mscPending = Math.round((pendingGross * params.merchants.types[m.type].mscBps) / 10_000);
            if (reserve !== 0) fail(`${e.chargebackId} took ${e.fromCash} cash with ${reserve} reserve held`);
            if (owed - mscPending > 1) fail(`${e.chargebackId} took ${e.fromCash} cash with ${owed} unsettled (${mscPending} service charge due)`);
            if (failedIds.has(m.id)) stats.cashAfterFailure++;
          }
        }
        if (e.type === 'reserveReleased') {
          const m = s.merchants.find((x) => x.id === e.merchantId)!;
          if (m.failedDay !== null) {
            stats.failedReleases++;
            const day = s.ledger.postings.find((p) => p.id === e.postingId)!.day;
            // Its last window's day, or the first open after it with none of its chargebacks unresolved (R32).
            let due = m.failedDay + params.reserves.failedReleaseAfterDays;
            while (blocked.get(m.id)?.has(due) === true) due++;
            if (due > m.failedDay + params.reserves.failedReleaseAfterDays) stats.waitedReleases++;
            if (day !== due) fail(`${e.holdId} of failed ${m.id} released on day ${day}, due ${due}`);
          }
        }
      }
      if (trialBalance(s.ledger) !== 0n) fail('P1: ledger does not balance');
      for (const m of s.merchants) if (-balanceAt(s, merchantAccount(m.id, 'reserve'), Infinity) < 0) fail(`${m.id} reserve below zero`);
    }
    // P5: each hold released at most once.
    const ids = s.reserves.holds.filter((h) => h.releasedDay !== null).map((h) => h.releasePostingId);
    if (new Set(ids).size !== ids.length) fail('a release posting is shared by two holds');
    // P7: the same seed and inputs give the same state.
    if (g % 4 === 0) {
      stats.replays++;
      if (JSON.stringify(replay(seed, inputs, params)) !== JSON.stringify(s)) fail('replay differs');
    }
  }
}

describe(`merchant failure and churn probe (seed ${SEED})`, () => {
  it('keeps P1, P4 at the posting, P5, P7 and P8 under shipped and stressed params, with multi-day ticks', () => {
    const failures: string[] = [];
    const stats: Record<string, number> = { merchantFailed: 0, merchantLeft: 0, recoveries: 0, cashRecoveries: 0, cashAfterFailure: 0, failedReleases: 0, waitedReleases: 0, dupes: 0, replays: 0 };
    play(PARAMS, 'shipped', 150, failures, stats);
    const shipped = { ...stats };
    play(STRESSED, 'stressed', 250, failures, stats);
    console.log(`merchant probe seed ${SEED}: shipped ${JSON.stringify(shipped)}; total ${JSON.stringify(stats)}`);
    expect(failures).toEqual([]);
    expect(stats.merchantFailed).toBeGreaterThan(50);
    expect(stats.merchantLeft).toBeGreaterThan(20);
    expect(stats.cashAfterFailure).toBeGreaterThan(0);
    expect(stats.failedReleases).toBeGreaterThan(0);
    expect(stats.dupes).toBeGreaterThan(100);
  });

  it('rejects every command aimed at a failed merchant’s withdrawn payment, by any id', () => {
    const base = createInitialState(3, PARAMS);
    let s: GameState = { ...base, merchants: base.merchants.map((m) => ({ ...m, profile: { ...m.profile, failureBps: 10_000 } })) };
    // Let day 1's payments arrive, leave them undecided, and open day 2.
    s = step(s, { kind: 'tick', ms: PARAMS.clock.realMsPerBusinessDay }, PARAMS).state;
    expect(s.merchants.every((m) => m.status === 'failed')).toBe(true);
    const withdrawn = s.payments.items.filter((p) => p.decision?.reason === 'merchantStopped');
    expect(withdrawn.length).toBeGreaterThan(0);
    for (const [i, p] of withdrawn.entries()) {
      for (const type of ['approvePayment', 'declinePayment', 'holdPayment'] as const) {
        const out = applyCommand(s, { id: `w${i}${type}`, type, payload: { paymentId: p.id } }, PARAMS);
        expect(out.state).toBe(s);
        expect(out.events[0].type).toBe('commandRejected');
      }
    }
    expect(authorisationQueue(s)).toEqual([]);
    expect(s.payments.scheduled).toEqual([]);
  });
});
