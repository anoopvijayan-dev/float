// A seeded sweep of random play through the explain module and its views (R57, R58), checked
// against independent reads of the ledger and the game's records:
// - every posting that is not the founder's capital or loan, a collateral top-up or a fine belongs to at
//   least one payment's trail, and every posting a trail names exists;
// - a capture belongs to its payment alone; a settlement or payout posting to exactly the payments
//   settled in that line (plus any refund the line netted);
// - each trail runs in game time, and its postings in the order they were made;
// - each account's entries sum, line by line, to its balance, and the accounts sum to zero (P1);
// - the money causes are newest first with unique keys, one per chargeback arrival, hold, refund;
// - the ledger, payment and feed views render every account and payment without "undefined"/"NaN".
import { describe, expect, it } from 'vitest';
import { PARAMS, type ReserveSetting } from '../../src/params/params.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { accountEntries, ledgerAccounts, moneyCauses, paymentTrails, postingPayments } from '../../src/sim/explain.ts';
import { balance } from '../../src/sim/ledger.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { feedEntries } from '../../src/ui/feed.ts';
import { accountOptions, accountView, paymentView } from '../../src/ui/panels/ledger.ts';

const SEED = 20261128;
const GAMES = 150;
const TYPES = Object.fromEntries(
  Object.entries(PARAMS.merchants.types).map(([k, t]) => [k, { ...t, refundBps: { minBps: 1_000, maxBps: 3_000 }, fraudBps: { minBps: 800, maxBps: 2_000 } }]),
) as unknown as typeof PARAMS.merchants.types;
const P = { ...PARAMS, merchants: { ...PARAMS.merchants, types: TYPES } };
const DAY = P.clock.realMsPerBusinessDay;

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
const NO_PAYMENT = /^(Founder pays|Founder loan|Collateral top-up|Sponsor bank fine)/;

function check(s: GameState, fail: (what: string) => void): void {
  const trails = paymentTrails(s, P.clock);
  const index = postingPayments(trails);
  const byId = new Map(s.ledger.postings.map((p) => [p.id, p]));
  for (const posting of s.ledger.postings) {
    const owned = index.has(posting.id);
    if (NO_PAYMENT.test(posting.memo) === owned) fail(`posting ${posting.id} "${posting.memo}" ${owned ? 'belongs to a payment' : 'belongs to no payment'}`);
  }
  for (const p of s.payments.items) {
    if (p.capturePostingId !== null && JSON.stringify(index.get(p.capturePostingId)) !== JSON.stringify([p.id])) fail(`capture ${p.capturePostingId} of ${p.id}`);
  }
  const merchantOf = new Map(s.payments.items.map((p) => [p.id, p.merchantId]));
  for (const b of s.settlement.batches) {
    for (const line of b.merchants) {
      const expected = new Set(b.paymentIds.filter((id) => merchantOf.get(id) === line.merchantId));
      for (const r of s.refunds.items) if (r.batchId === b.id && r.merchantId === line.merchantId) expected.add(r.paymentId);
      for (const id of [line.postingId, line.payoutPostingId]) {
        if (id === null) continue;
        const got = new Set(index.get(id) ?? []);
        // A payout belongs to the batch's payments only, not to refunds the line netted.
        const want = id === line.payoutPostingId ? new Set(b.paymentIds.filter((x) => merchantOf.get(x) === line.merchantId)) : expected;
        if (got.size !== want.size || [...want].some((x) => !got.has(x))) fail(`posting ${id} of ${b.id}/${line.merchantId}: ${[...got]} vs ${[...want]}`);
      }
    }
  }
  for (const [id, steps] of trails) {
    let last = -1;
    for (let i = 0; i < steps.length; i++) {
      const st = steps[i];
      if (i > 0 && (st.day < steps[i - 1].day || (st.day === steps[i - 1].day && st.minute < steps[i - 1].minute))) fail(`${id} step ${i} out of time order`);
      if (st.postingId === null) continue;
      const posting = byId.get(st.postingId);
      if (posting === undefined) {
        fail(`${id} names missing posting ${st.postingId}`);
        continue;
      }
      if (posting.seq < last) fail(`${id} postings out of order at step ${i}`);
      last = posting.seq;
    }
    const view = paymentView(s, id, P, trails);
    const text = JSON.stringify(view);
    if (view === null || /undefined|NaN/.test(text)) fail(`payment view of ${id}: ${text.slice(0, 200)}`);
  }
  let total = 0;
  for (const a of ledgerAccounts(s)) {
    const entries = accountEntries(s.ledger, a.account);
    let sum = 0;
    for (const e of entries) {
      sum += e.posting.lines.filter((l) => l.account === a.account).reduce((x, l) => x + l.amount, 0);
      if (e.balanceAfter !== sum) fail(`running balance of ${a.account} at ${e.posting.id}`);
    }
    if (sum !== balance(s.ledger, a.account) || a.balance !== sum || a.postings !== entries.length) fail(`account ${a.account}`);
    total += a.balance;
    const text = JSON.stringify(accountView(s, a.account, P, index));
    if (/undefined|NaN/.test(text)) fail(`account view of ${a.account}`);
  }
  if (total !== 0) fail(`accounts sum to ${total}`);
  if (/undefined|NaN/.test(JSON.stringify(accountOptions(s)))) fail('account options');
  const causes = moneyCauses(s, P.clock);
  const keys = new Set(causes.map((c) => c.key));
  if (keys.size !== causes.length) fail('duplicate cause keys');
  for (let i = 1; i < causes.length; i++) {
    const [a, b] = [causes[i - 1], causes[i]];
    if (a.day < b.day || (a.day === b.day && a.minute < b.minute)) fail(`causes out of order at ${i}`);
  }
  const count = (k: string) => causes.filter((c) => c.kind === k).length;
  if (count('chargebackArrived') !== s.disputes.items.length) fail('chargeback causes');
  if (count('reserveHeld') !== s.reserves.holds.length) fail('hold causes');
  if (count('refundMade') !== s.refunds.items.length) fail('refund causes');
  if (count('reserveReleased') !== s.reserves.holds.filter((h) => h.releasePostingId !== null).length) fail('release causes');
  if (count('payoutsDelayed') !== s.settlement.missed.length) fail('delay causes');
  if (/undefined|NaN/.test(JSON.stringify(feedEntries(s, P)))) fail('feed entries');
}

describe(`the ledger view and feed over random play (seed ${SEED}, ${GAMES} games)`, () => {
  it('names every posting from its records, in order, and balances every account', () => {
    const r = rand(SEED);
    const failures: string[] = [];
    const reach = { payments: 0, chargebacks: 0, refunds: 0, releases: 0, fights: 0, delays: 0, fines: 0, ends: 0 };
    const settings: ReserveSetting[] = [...P.reserves.choices];
    for (let g = 0; g < GAMES && failures.length < 5; g++) {
      const seed = int(r, 0, 2 ** 32 - 1);
      const fail = (what: string) => failures.push(`seed ${seed}: ${what}`);
      let s = createInitialState(seed, P);
      let n = 0;
      const act = (c: Omit<Command, 'id'>) => {
        s = applyCommand(s, { id: `s${n++}`, ...c } as Command, P).state;
      };
      const days = int(r, 3, 24);
      for (let step = 0; step < days * 6 && s.bank.runEnd === null; step++) {
        s = tick(s, int(r, 1, DAY / 4), P).state;
        for (const p of authorisationQueue(s)) {
          const roll = r();
          act({ type: roll < 0.75 ? 'approvePayment' : roll < 0.9 ? 'declinePayment' : 'holdPayment', payload: { paymentId: p.id } } as Omit<Command, 'id'>);
        }
        for (const c of disputesQueue(s)) {
          const roll = r();
          if (roll < 0.3) act({ type: 'acceptChargeback', payload: { chargebackId: c.id } });
          else if (roll < 0.6 && c.available.length > 0) act({ type: 'fightChargeback', payload: { chargebackId: c.id, evidence: [c.available[0]] } });
        }
        if (r() < 0.25 && s.settlement.lastRunDay !== s.clock.day) act({ type: 'runSettlement', payload: {} });
        if (r() < 0.03) {
          const m = s.merchants[int(r, 0, s.merchants.length - 1)];
          act({ type: 'setReserve', payload: { merchantId: m.id, reserve: settings[int(r, 0, settings.length - 1)] } });
        }
        if (step % 4 === 0) check(s, fail);
      }
      check(s, fail);
      reach.payments += s.payments.items.length;
      reach.chargebacks += s.disputes.items.length;
      reach.refunds += s.refunds.items.length;
      reach.releases += s.reserves.holds.filter((h) => h.releasedDay !== null).length;
      reach.fights += s.disputes.items.filter((c) => c.response?.action === 'fight').length;
      reach.delays += s.settlement.missed.length;
      reach.fines += s.bank.reviews.filter((v) => v.finePostingId !== null).length;
      reach.ends += s.bank.runEnd === null ? 0 : 1;
    }
    console.log(`explain sweep seed ${SEED}, ${GAMES} games:`, JSON.stringify(reach));
    expect(failures).toEqual([]);
    for (const k of ['payments', 'chargebacks', 'refunds', 'releases', 'fights', 'delays'] as const) expect(reach[k]).toBeGreaterThan(0);
  });
});
