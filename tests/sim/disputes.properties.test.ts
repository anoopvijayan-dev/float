// Hardening probes on chargebacks, each against a simple independent check (R20, R25, R27, R28, R30, P3):
// - the same seed and commands give the same game, and splitting time into different ticks does not
//   change it (time is the only input besides commands);
// - each arrival delay lies in its own reason's range, not just in the window, and non-fraud reasons
//   follow their weights;
// - fights win at the rate their win chances promise, summed over many fights;
// - the order evidence is given in does not change a fight;
// - one long tick that passes arrival and deadline still loses by default on the deadline day.
import { describe, expect, it } from 'vitest';
import { NON_FRAUD_REASONS, PARAMS } from '../../src/params/params.ts';
import { steady, withoutBank } from './steady.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const P = withoutBank(steady(PARAMS));
const D = P.disputes;
const DAY_MS = P.clock.realMsPerBusinessDay;
const SEED = 4_242_026;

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

/** A bot that approves nearly everything and answers chargebacks with all the evidence half the time; commands only, no ticks. */
function botCommand(s: GameState, r: () => number, n: number): Command | null {
  const queue = authorisationQueue(s);
  if (queue.length > 0) return { id: `b${n}`, type: r() < 0.9 ? 'approvePayment' : 'declinePayment', payload: { paymentId: queue[0].id } };
  const open = disputesQueue(s);
  if (open.length > 0 && r() < 0.5) {
    const c = open[0];
    return c.available.length > 0 && r() < 0.7
      ? { id: `b${n}`, type: 'fightChargeback', payload: { chargebackId: c.id, evidence: [...c.available] } }
      : { id: `b${n}`, type: 'acceptChargeback', payload: { chargebackId: c.id } };
  }
  return null;
}

/** Plays `days` business days in ticks of `step` ms, letting the bot act between ticks. */
function play(seed: number, days: number, step: (r: () => number) => number): { state: GameState; events: SimEvent[] } {
  const r = rand(seed);
  let s = createInitialState(seed, P);
  const events: SimEvent[] = [];
  let n = 0;
  while (s.clock.day <= days && s.bank.runEnd === null) {
    for (let c = botCommand(s, r, n); c !== null; c = botCommand(s, r, ++n)) {
      const out = applyCommand(s, c, P);
      s = out.state;
      events.push(...out.events);
    }
    const out = tick(s, step(r), P);
    s = out.state;
    events.push(...out.events);
  }
  return { state: s, events };
}

describe(`chargeback properties (seed ${SEED})`, () => {
  it('replays the same game from the same seed and commands (R20)', () => {
    const r = rand(SEED);
    for (let g = 0; g < 20; g++) {
      const seed = Math.floor(r() * 2 ** 32);
      const a = play(seed, 15, () => 20_000);
      const b = play(seed, 15, () => 20_000);
      expect(JSON.stringify(b.state)).toBe(JSON.stringify(a.state));
      expect(a.state.disputes.items.length).toBeGreaterThan(0);
    }
  });

  it('gives the same game however time is split into ticks, with no commands between', () => {
    const r = rand(SEED + 1);
    for (let g = 0; g < 30; g++) {
      const seed = Math.floor(r() * 2 ** 32);
      // Approve every payment of days 1 and 2 up front, so chargebacks are due, then only time passes.
      let s = createInitialState(seed, P);
      let n = 0;
      for (let day = 1; day <= 2; day++) {
        for (const p of [...s.payments.scheduled]) {
          s = tick(s, Math.max(0, p.arrivalMs + 1 - s.clock.msIntoDay), P).state;
          if (authorisationQueue(s).some((q) => q.id === p.id)) s = applyCommand(s, { id: `s${n++}`, type: 'approvePayment', payload: { paymentId: p.id } }, P).state;
        }
        s = tick(s, DAY_MS - s.clock.msIntoDay, P).state;
      }
      const total = 16 * DAY_MS + Math.floor(r() * DAY_MS);
      const whole = tick(s, total, P).state;
      let split = s;
      let left = total;
      while (left > 0) {
        const ms = Math.min(left, 1 + Math.floor(r() * 3 * DAY_MS));
        split = tick(split, ms, P).state;
        left -= ms;
      }
      expect(JSON.stringify(split)).toBe(JSON.stringify(whole));
      expect(whole.disputes.items.every((c) => c.status === 'lostByDefault')).toBe(true);
      for (const c of whole.disputes.items) expect(c.outcome?.day).toBe(c.deadlineDay);
    }
  });

  it('draws each delay from its own reason’s range and non-fraud reasons by their weights', () => {
    const r = rand(SEED + 2);
    const reasons = new Map<string, number>();
    let nonFraud = 0;
    let checked = 0;
    for (let g = 0; g < 400; g++) {
      const { state } = play(Math.floor(r() * 2 ** 32), 20, () => 40_000);
      const captured = new Map(state.payments.items.filter((p) => p.decision !== null && p.status === 'captured').map((p) => [p.id, p]));
      for (const c of state.disputes.items) {
        const p = captured.get(c.paymentId)!;
        const delay = c.arrivedDay - p.decision!.day;
        const range = p.truth.fraudulent ? D.fraudDelayDays : D.nonFraudDelayDays;
        expect(delay).toBeGreaterThanOrEqual(range.min);
        expect(delay).toBeLessThanOrEqual(range.max);
        expect(c.reason === 'fraud').toBe(p.truth.fraudulent);
        expect(c.amount).toBe(p.signals.amount);
        expect(c.approvedBy).toEqual({ by: p.decision!.by, day: p.decision!.day, minute: p.decision!.minute });
        checked++;
        if (c.reason !== 'fraud') {
          nonFraud++;
          reasons.set(c.reason, (reasons.get(c.reason) ?? 0) + 1);
        }
      }
    }
    expect(checked).toBeGreaterThan(2_000);
    console.log(`disputes properties seed ${SEED}: ${checked} chargebacks, ${nonFraud} non-fraud ${JSON.stringify(Object.fromEntries(reasons))}`);
    expect(nonFraud).toBeGreaterThan(200);
    const weightTotal = NON_FRAUD_REASONS.reduce((a, k) => a + D.nonFraudReasonWeights[k], 0);
    for (const k of NON_FRAUD_REASONS) {
      const expected = (nonFraud * D.nonFraudReasonWeights[k]) / weightTotal;
      const sd = Math.sqrt(expected * (1 - D.nonFraudReasonWeights[k] / weightTotal));
      expect(Math.abs((reasons.get(k) ?? 0) - expected)).toBeLessThan(4 * sd + 1);
    }
  });

  it('wins fights at the rate their win chances promise', () => {
    const r = rand(SEED + 3);
    let expected = 0;
    let variance = 0;
    let wins = 0;
    let fights = 0;
    for (let g = 0; g < 150; g++) {
      const { state } = play(Math.floor(r() * 2 ** 32), 20, () => 40_000);
      for (const c of state.disputes.items) {
        if (c.status !== 'won' && c.status !== 'lost') continue;
        const q = c.response!.winBps / 10_000;
        expected += q;
        variance += q * (1 - q);
        fights++;
        if (c.status === 'won') wins++;
      }
    }
    expect(fights).toBeGreaterThan(300);
    expect(Math.abs(wins - expected)).toBeLessThan(4 * Math.sqrt(variance) + 1);
  });

  it('fights the same whatever order the evidence is given in', () => {
    const r = rand(SEED + 4);
    let compared = 0;
    for (let g = 0; g < 60; g++) {
      const { state } = play(Math.floor(r() * 2 ** 32), 6, () => 40_000);
      const c = disputesQueue(state).find((x) => x.available.length > 1);
      if (c === undefined) continue;
      const forward = applyCommand(state, { id: 'f', type: 'fightChargeback', payload: { chargebackId: c.id, evidence: [...c.available] } }, P);
      const backward = applyCommand(state, { id: 'f', type: 'fightChargeback', payload: { chargebackId: c.id, evidence: [...c.available].reverse() } }, P);
      expect(JSON.stringify(backward.state)).toBe(JSON.stringify(forward.state));
      expect(backward.events).toEqual(forward.events);
      compared++;
    }
    expect(compared).toBeGreaterThan(10);
  });
});
