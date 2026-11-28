// Hardening probes for the recovery waterfall and refunds (R26, R31, P4, P5, P7, P8), seeded.
// Each step checks invariants the waterfall relies on, independently of the code that uses them:
// - a merchant's unsettled balance never falls short of what its unpaid payouts still owe it, so the
//   waterfall never counts the same pence twice as "unsettled funds";
// - the reserve account equals what is left of its unreleased holds, so useReserve can always cover it;
// - every step with a single recovery splits exactly as unsettled-then-reserve-then-cash says, worked
//   from the state just before it (accepts, fights lost and deadlines missed alike);
// - a command sent twice with the same id changes nothing the second time (P8);
// - the same seed and inputs give the same state (P7).
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { balance, merchantAccount } from '../../src/sim/ledger.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { holdRemaining, reserveHeld } from '../../src/sim/reserves.ts';
import { pendingPayouts, unsettledFunds } from '../../src/sim/settlement.ts';
import { createInitialState } from '../../src/sim/state.ts';
import { withoutBank } from './steady.ts';

const SEED = 20261128;
const GAMES = 200;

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

// Half the games run on the shipped parameters, half with refunds, fraud and disputes made common.
const HOT_TYPES = Object.fromEntries(
  Object.entries(PARAMS.merchants.types).map(([k, t]) => [k, { ...t, refundBps: { minBps: 2_000, maxBps: 5_000 }, fraudBps: { minBps: 1_000, maxBps: 3_000 }, disputeBps: { minBps: 500, maxBps: 1_500 } }]),
) as unknown as typeof PARAMS.merchants.types;
const HOT: Params = withoutBank({ ...PARAMS, merchants: { ...PARAMS.merchants, types: HOT_TYPES }, refunds: { delayDays: { min: 1, max: 1 } } });

describe(`waterfall and refund probes (seed ${SEED}, ${GAMES} games)`, () => {
  it('keeps the invariants the waterfall relies on, splits every recovery by the book, and is idempotent and deterministic', () => {
    const r = rand(SEED);
    const failures: string[] = [];
    const stats = { steps: 0, recoveries: 0, checkedSplits: 0, dupes: 0, refunds: 0 };
    for (let g = 0; g < GAMES && failures.length < 5; g++) {
      const p = g % 2 === 0 ? withoutBank(PARAMS) : HOT;
      const seed = int(r, 0, 2 ** 32 - 1);
      const fail = (what: string) => failures.push(`game ${g} seed ${seed}: ${what}`);
      let s = createInitialState(seed, p);
      const inputs: (Command | number)[] = [];
      let c = 0;
      const days = int(r, 5, 30);
      while (s.clock.day <= days && s.bank.runEnd === null && failures.length < 5) {
        const roll = r();
        const queue = authorisationQueue(s);
        const disputes = disputesQueue(s);
        let command: Command | null = null;
        if (roll < 0.45 && queue.length > 0) command = { id: `c${c++}`, type: 'approvePayment', payload: { paymentId: queue[int(r, 0, queue.length - 1)].id } };
        else if (roll < 0.55 && disputes.length > 0) {
          const t = disputes[int(r, 0, disputes.length - 1)];
          command = r() < 0.5 || t.available.length === 0 ? { id: `c${c++}`, type: 'acceptChargeback', payload: { chargebackId: t.id } } : { id: `c${c++}`, type: 'fightChargeback', payload: { chargebackId: t.id, evidence: [t.available[0]] } };
        } else if (roll < 0.65) command = { id: `c${c++}`, type: 'runSettlement', payload: {} };
        const before = s;
        const ms = int(r, 1, 90_000);
        const out = command === null ? tick(s, ms, p) : applyCommand(s, command, p);
        inputs.push(command ?? ms);
        s = out.state;
        stats.steps++;
        // P8: the same command again is ignored and changes nothing.
        if (command !== null && out.events[0]?.type === 'commandApplied' && r() < 0.3) {
          const again = applyCommand(s, command, p);
          if (again.state !== s || again.events.length !== 1 || again.events[0].type !== 'commandIgnored') fail(`${command.id} applied twice`);
          stats.dupes++;
        }
        const recoveries = out.events.filter((e) => e.type === 'chargebackRecovered');
        stats.recoveries += recoveries.length;
        stats.refunds += out.events.filter((e) => e.type === 'refundMade').length;
        // A single recovery in a step with no other money movement for that merchant: work its split
        // from the state just before. Ticks may move money first (payouts at the open), so only
        // commands, and ticks whose only money events are the losses, are checked.
        const moved = out.events.some((e) => ['payoutPaid', 'reserveReleased', 'refundMade', 'paymentCaptured', 'settlementRan', 'chargebackWon', 'reserveHeld'].includes(e.type));
        if (recoveries.length === 1 && !moved) {
          const e = recoveries[0];
          if (e.type === 'chargebackRecovered') {
            const unsettled = unsettledFunds(before, e.merchantId, p).total;
            const reserve = Math.max(0, reserveHeld(before.ledger, e.merchantId));
            const fromUnsettled = Math.min(e.total, unsettled);
            const fromReserve = Math.min(e.total - fromUnsettled, reserve);
            const want = [fromUnsettled, fromReserve, e.total - fromUnsettled - fromReserve].join();
            if ([e.fromUnsettled, e.fromReserve, e.fromCash].join() !== want) fail(`${e.chargebackId} split ${[e.fromUnsettled, e.fromReserve, e.fromCash]} want ${want}`);
            stats.checkedSplits++;
          }
        }
        for (const m of s.merchants) {
          const owed = 0 - balance(s.ledger, merchantAccount(m.id, 'unsettled'));
          const payouts = pendingPayouts(s, m.id).reduce((a, x) => a + x.amount, 0);
          if (payouts > 0 && owed < payouts) fail(`day ${s.clock.day} ${m.id}: unsettled ${owed} short of unpaid payouts ${payouts}`);
          const left = s.reserves.holds.filter((h) => h.merchantId === m.id && h.releasedDay === null).reduce((a, h) => a + holdRemaining(s.reserves, h), 0);
          if (left !== reserveHeld(s.ledger, m.id)) fail(`day ${s.clock.day} ${m.id}: holds left ${left} != reserve ${reserveHeld(s.ledger, m.id)}`);
          const funds = unsettledFunds(s, m.id, p);
          if (!(funds.total >= 0 && funds.payouts >= 0 && funds.nextBatch >= 0)) fail(`${m.id} funds ${JSON.stringify(funds)}`);
        }
      }
      // P7: replaying the same inputs gives the same state.
      if (g % 10 === 0) {
        let again = createInitialState(seed, p);
        for (const i of inputs) again = (typeof i === 'number' ? tick(again, i, p) : applyCommand(again, i, p)).state;
        if (JSON.stringify(again) !== JSON.stringify(s)) fail('replay differs');
      }
    }
    console.log(`recovery probe seed ${SEED}: ${JSON.stringify(stats)}`);
    expect(failures).toEqual([]);
    expect(stats.recoveries).toBeGreaterThan(100);
    expect(stats.checkedSplits).toBeGreaterThan(50);
    expect(stats.refunds).toBeGreaterThan(100);
  });
});
