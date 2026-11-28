// Seeded sweeps over payments (R22, R23, R24), each checked against a simple independent model
// rather than the code under test: the approve margin worked a second way, a run cut into ticks any
// way at all, and a ledger and satisfaction book kept from events alone.
import { describe, expect, it } from 'vitest';
import { MERCHANT_TYPE_IDS, PARAMS } from '../../src/params/params.ts';
import { steady } from './steady.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import { balance, merchantAccount, trialBalance } from '../../src/sim/ledger.ts';
import { authorisationQueue, dailyCountRange, decisionOutlook, MAX_PAYMENT_ID_LENGTH, RISK_SCORE_MAX } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { queueInputsChanged } from '../../src/ui/panels/auth.ts';

const P = steady(PARAMS);
const DAY_MS = P.clock.realMsPerBusinessDay;
const SEED = 20_261_128;

// mulberry32: a generator independent of the game's own, so the sweep does not share its bugs.
function rand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
const int = (r: () => number, min: number, max: number) => min + Math.floor(r() * (max - min + 1));

/** amount × bps ÷ 10,000, rounded half-up, worked as floor((2·a·bps + 10,000) ÷ 20,000). */
const halfUp = (amount: number, bps: number) => Number((2n * BigInt(amount) * BigInt(bps) + 10_000n) / 20_000n);

describe(`approve margin sweep (seed ${SEED}, 3000 cases)`, () => {
  it('equals the merchant service charge minus the fees, each rounded half-up on its own', () => {
    const r = rand(SEED);
    const base = createInitialState(1, P);
    const template = base.payments.scheduled[0];
    const failures: string[] = [];
    for (let i = 0; i < 3000; i++) {
      const type = MERCHANT_TYPE_IDS[i % MERCHANT_TYPE_IDS.length];
      const merchant = { ...base.merchants[0], type };
      // Boundaries: 1p to £2, amounts ending in 500 (both 0.90% and 1.50% then land on exactly half a
      // penny), everyday amounts, and very large ones.
      const pick = i % 4;
      const whole = pick === 0 ? int(r, 1, 200) : pick === 1 ? int(r, 0, 10_000) * 1000 + 500 : pick === 2 ? int(r, 1, 10_000_000) : int(r, 1, 2 ** 40);
      const payment = { ...template, signals: { ...template.signals, amount: whole } };
      const o = decisionOutlook(payment, merchant, P);
      const expected = halfUp(whole, P.merchants.types[type].mscBps) - halfUp(whole, P.payments.interchangeAndSchemeBps);
      if (o.approveEarns !== expected) failures.push(`${type} ${whole}: ${o.approveEarns} != ${expected}`);
      if (o.approveRiskIfFraud !== whole + P.payments.chargebackFeePence) failures.push(`risk ${whole}`);
      if (o.declineEarns !== 0 || o.declineSatisfactionCostIfGenuine !== P.merchants.falseDeclinePenalty) failures.push(`decline ${whole}`);
      if (!Number.isSafeInteger(o.approveEarns) || o.approveEarns < 0) failures.push(`unsafe or negative margin ${whole}`);
    }
    expect(failures).toEqual([]);
  });
});

/** Ticks `total` ms in random pieces from 0 to `max` ms. */
function tickInPieces(state: GameState, total: number, r: () => number, max: number): { state: GameState; events: SimEvent[] } {
  let s = state;
  const events: SimEvent[] = [];
  let left = total;
  while (left > 0) {
    const piece = Math.min(left, int(r, 0, max));
    const out = tick(s, piece, P);
    s = out.state;
    events.push(...out.events);
    left -= piece;
  }
  return { state: s, events };
}

describe(`tick cutting sweep (seed ${SEED}, 300 runs)`, () => {
  it('reaches the same game and the same events however the same time is cut into ticks', () => {
    const r = rand(SEED + 1);
    const failures: number[] = [];
    for (let run = 0; run < 300; run++) {
      const seed = int(r, 0, 2 ** 32 - 1);
      const start = createInitialState(seed, P);
      const total = int(r, 1, 4 * DAY_MS);
      const whole = tick(start, total, P);
      // Pieces from tiny (0 to 7 ms, so arrivals and cutoffs fall on piece edges) to over a day.
      const cut = tickInPieces(start, total, r, [7, 997, 30_000, 2 * DAY_MS][run % 4]);
      if (JSON.stringify(cut.state) !== JSON.stringify(whole.state) || JSON.stringify(cut.events) !== JSON.stringify(whole.events)) failures.push(seed);
    }
    expect(failures).toEqual([]);
  });

  it('applies decisions the same way whichever tick cutting leads up to them', () => {
    const r = rand(SEED + 2);
    const failures: number[] = [];
    for (let run = 0; run < 100; run++) {
      const seed = int(r, 0, 2 ** 32 - 1);
      // A script of (wait, decide the n-th queued payment with an action) steps, played twice.
      const script = Array.from({ length: 40 }, () => ({ wait: int(r, 0, 20_000), nth: int(r, 0, 9), action: int(r, 0, 2) }));
      const play = (cutMax: number) => {
        const local = rand(seed);
        let s = createInitialState(seed, P);
        for (const [i, stepIn] of script.entries()) {
          s = cutMax === 0 ? tick(s, stepIn.wait, P).state : tickInPieces(s, stepIn.wait, local, cutMax).state;
          const queue = authorisationQueue(s);
          if (queue.length === 0) continue;
          const type = (['approvePayment', 'declinePayment', 'holdPayment'] as const)[stepIn.action];
          s = applyCommand(s, { id: `c${i}`, type, payload: { paymentId: queue[stepIn.nth % queue.length].id } }, P).state;
        }
        return JSON.stringify(s);
      };
      if (play(0) !== play(333)) failures.push(seed);
    }
    expect(failures).toEqual([]);
  });
});

describe(`random play against an independent book (seed ${SEED}, 200 runs)`, () => {
  it('keeps the generated day, the ledger and satisfaction exactly where an events-only model puts them', () => {
    const r = rand(SEED + 3);
    const failures: string[] = [];
    const types = ['approvePayment', 'declinePayment', 'holdPayment'] as const;
    for (let run = 0; run < 200; run++) {
      const seed = int(r, 0, 2 ** 32 - 1);
      let s = createInitialState(seed, P);
      const fail = (what: string) => failures.push(`seed ${seed}: ${what}`);
      // The model: captured pence per merchant, satisfaction per merchant, every id seen.
      const captured = new Map<string, number>();
      // Refunds (R26) and recoveries from unsettled funds (R31) leave a merchant's unsettled funds too.
      const refunded = new Map<string, number>();
      const recovered = new Map<string, number>();
      let refunds = 0;
      const satisfaction = new Map(s.merchants.map((m) => [m.id, m.satisfaction]));
      const truth = new Map<string, boolean>();
      // Nothing here runs settlement, so at every cutoff each merchant with a capture is paid a day
      // later (R35); its penalty lands after the day's abandoned holds, before the next day opens.
      let late: string[] = [];
      const apply = (events: readonly SimEvent[]) => {
        for (const e of events) {
          if (e.type === 'dayEnded') late = [...captured.keys()];
          if (e.type === 'dayStarted') {
            for (const id of late) satisfaction.set(id, Math.max(0, satisfaction.get(id)! - P.merchants.latePayoutPenalty));
            late = [];
          }
          if (e.type === 'paymentCaptured') captured.set(e.merchantId, (captured.get(e.merchantId) ?? 0) + e.amount);
          if (e.type === 'refundMade') {
            refunded.set(e.merchantId, (refunded.get(e.merchantId) ?? 0) + e.amount);
            refunds++;
          }
          if (e.type === 'chargebackRecovered') recovered.set(e.merchantId, (recovered.get(e.merchantId) ?? 0) + e.fromUnsettled);
          if (e.type === 'paymentDeclined' && truth.get(e.paymentId) === false) {
            satisfaction.set(e.merchantId, Math.max(0, satisfaction.get(e.merchantId)! - P.merchants.falseDeclinePenalty));
          }
        }
      };
      const sent: Command[] = [];
      const days = int(r, 2, 6);
      while (s.clock.day <= days) {
        for (const p of [...s.payments.scheduled, ...s.payments.items]) truth.set(p.id, p.truth.fraudulent);
        if (r() < 0.4) {
          const before = s.clock.day;
          const out = tick(s, int(r, 1, 40_000), P);
          s = out.state;
          apply(out.events);
          if (s.clock.day > before && s.payments.items.some((p) => p.status === 'held')) fail('a held payment survived a cutoff');
          continue;
        }
        const queue = authorisationQueue(s);
        // A repeat of an earlier command (a double tap) or a fresh decision on a queued payment.
        const command: Command | undefined =
          sent.length > 0 && r() < 0.2
            ? sent[int(r, 0, sent.length - 1)]
            : queue.length > 0
              ? { id: `c${sent.length}`, type: types[int(r, 0, 2)], payload: { paymentId: queue[int(r, 0, queue.length - 1)].id } }
              : undefined;
        if (command === undefined) continue;
        sent.push(command);
        const out = applyCommand(s, command, P);
        s = out.state;
        apply(out.events);
      }
      if (trialBalance(s.ledger) !== 0n) fail('ledger does not balance');
      const total = [...captured.values()].reduce((a, b) => a + b, 0);
      const refundTotal = [...refunded.values()].reduce((a, b) => a + b, 0);
      if (balance(s.ledger, 'networkSettlement') !== total - refundTotal) fail('network settlement differs from the captures less the refunds');
      for (const m of s.merchants) {
        const owed = (captured.get(m.id) ?? 0) - (refunded.get(m.id) ?? 0) - (recovered.get(m.id) ?? 0);
        if (balance(s.ledger, merchantAccount(m.id, 'unsettled')) !== -owed) fail(`${m.id} unsettled`);
        if (m.satisfaction !== satisfaction.get(m.id)) fail(`${m.id} satisfaction ${m.satisfaction} != ${satisfaction.get(m.id)}`);
      }
      // Each payment captured at most once: one posting per captured payment, none for the rest.
      const postingIds = s.payments.items.flatMap((p) => (p.capturePostingId === null ? [] : [p.capturePostingId]));
      if (new Set(postingIds).size !== postingIds.length || postingIds.length + refunds !== s.ledger.postings.filter((p) => p.lines.some((l) => l.account === 'networkSettlement')).length) fail('capture postings');
      // Generation: ids run in order without gaps, every day's count per merchant is in range, scores in range.
      const all = [...s.payments.items, ...s.payments.scheduled];
      all.forEach((p, i) => p.id !== `pay-${i + 1}` && fail(`id ${p.id} at ${i}`));
      for (const p of all) {
        if (p.arrivalMs < 0 || p.arrivalMs >= DAY_MS) fail(`${p.id} arrives at ${p.arrivalMs}`);
        if (p.signals.riskScore < 0 || p.signals.riskScore > RISK_SCORE_MAX) fail(`${p.id} score`);
        if (p.truth.fraudulent && p.truth.disputed) fail(`${p.id} disputed fraud`);
      }
      for (let day = 1; day <= s.clock.day; day++) {
        for (const m of s.merchants) {
          const n = all.filter((p) => p.day === day && p.merchantId === m.id).length;
          const range = dailyCountRange(P.merchants.types[m.type].paymentsPerDay);
          if (n < range.min || n > range.max) fail(`${m.id} sent ${n} on day ${day}`);
        }
      }
    }
    expect(failures).toEqual([]);
  });
});

describe('a payment id is checked before it is echoed (hardening)', () => {
  it('refuses an empty or over-long id with a short reason and leaves the game unchanged', () => {
    const s = createInitialState(1, P);
    for (const paymentId of ['', 'p'.repeat(MAX_PAYMENT_ID_LENGTH + 1), 'x'.repeat(100_000)]) {
      const out = applyCommand(s, { id: 'c1', type: 'approvePayment', payload: { paymentId } }, P);
      expect(out.state).toBe(s);
      expect(out.events).toEqual([{ type: 'commandRejected', id: 'c1', reason: `payment id must be 1 to ${MAX_PAYMENT_ID_LENGTH} characters` }]);
    }
    expect(applyCommand(s, { id: 'c1', type: 'approvePayment', payload: { paymentId: 'p'.repeat(MAX_PAYMENT_ID_LENGTH) } }, P).events[0]).toMatchObject({
      reason: `no payment ${'p'.repeat(MAX_PAYMENT_ID_LENGTH)} in the queue`,
    });
  });
});

describe('the queue panel redraws only when its inputs change (performance)', () => {
  it('skips frames where only the clock moved, and redraws on an arrival or a decision', () => {
    const s = createInitialState(3, P);
    const first = s.payments.scheduled[0];
    const drawn = { payments: s.payments, merchants: s.merchants };
    expect(queueInputsChanged(null, s)).toBe(true);
    const clockOnly = tick(s, first.arrivalMs, P).state;
    expect(clockOnly.clock).not.toEqual(s.clock);
    expect(queueInputsChanged(drawn, clockOnly)).toBe(false);
    const arrived = tick(clockOnly, 1, P).state;
    expect(queueInputsChanged(drawn, arrived)).toBe(true);
    const at = { payments: arrived.payments, merchants: arrived.merchants };
    const declined = applyCommand(arrived, { id: 'c1', type: 'declinePayment', payload: { paymentId: first.id } }, P).state;
    expect(queueInputsChanged(at, declined)).toBe(true);
  });
});
