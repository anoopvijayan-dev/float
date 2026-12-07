// A seeded sweep over the tutorial (R61, R16, P3): random players (approve, decline, hold, settle,
// accept, fight, dismiss, skip, and ticks of any length) on many seeds, checked each step against
// simple independent rules. Fixed seed: a failure names the game seed and the step.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { trialBalance } from '../../src/sim/ledger.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { tutorialPaused } from '../../src/sim/tutorial.ts';

const P = PARAMS;
const DAY_MS = P.clock.realMsPerBusinessDay;
const SWEEP_SEED = 0x7716;
const GAMES = 300;
const STEPS = 160;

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

function checkP3(s: GameState, where: string): void {
  for (const cb of s.disputes.items) {
    const p = s.payments.items.find((x) => x.id === cb.paymentId);
    expect(p?.status, where).toBe('captured');
    if (p?.decision == null) throw new Error(`${where}: chargeback on undecided payment`);
    expect(p.decision.action, where).toBe('approve');
    expect(cb.arrivedDay, where).toBeGreaterThan(p.decision.day);
    expect(cb.arrivedDay - p.decision.day, where).toBeLessThanOrEqual(P.disputes.windowDays);
    if (cb.reason === 'fraud') expect(p.truth.fraudulent, where).toBe(true);
    else expect(p.truth.fraudulent, where).toBe(false);
  }
}

describe(`tutorial sweep (seed ${SWEEP_SEED}, ${GAMES} games × ${STEPS} steps)`, () => {
  it('holds R16, R61 and P3 for random players', () => {
    const rand = mulberry32(SWEEP_SEED);
    let promptedTotal = 0;
    let broughtForward = 0;
    let skipped = 0;
    for (let g = 0; g < GAMES; g++) {
      const seed = Math.floor(rand() * 2 ** 32);
      let s = createInitialState(seed, P, { tutorial: true });
      const prompted = new Map<string, number>();
      let n = 0;
      for (let i = 0; i < STEPS && s.bank.runEnd === null; i++) {
        const where = `game seed ${seed}, step ${i}`;
        const r = rand();
        let events: readonly SimEvent[] = [];
        const before = s;
        if (r < 0.45) {
          // A tick of any length, from 1 ms to over a business day.
          const ms = rand() < 0.2 ? 1 + Math.floor(rand() * DAY_MS * 1.5) : 1 + Math.floor(rand() * 5_000);
          const res = tick(s, ms, P);
          events = res.events;
          s = res.state;
          if (tutorialPaused(before)) {
            // R16: no game time passes while a prompt shows.
            expect(s, where).toBe(before);
          } else {
            const advanced = (s.clock.day - before.clock.day) * DAY_MS + s.clock.msIntoDay - before.clock.msIntoDay;
            expect(advanced, where).toBeLessThanOrEqual(ms);
            // A tick stops short only when a prompt is raised (or the run ends).
            if (advanced < ms && s.bank.runEnd === null) expect(tutorialPaused(s), where).toBe(true);
          }
        } else {
          let c: Omit<Command, 'id'> | null = null;
          const q = authorisationQueue(s);
          const d = disputesQueue(s);
          if (r < 0.62 && s.tutorial.prompt !== null) c = { type: 'dismissTutorialPrompt', payload: { step: s.tutorial.prompt } };
          else if (r < 0.75 && q.length > 0) {
            const type = (['approvePayment', 'approvePayment', 'declinePayment', 'holdPayment'] as const)[Math.floor(rand() * 4)];
            c = { type, payload: { paymentId: q[Math.floor(rand() * q.length)].id } };
          } else if (r < 0.82) c = { type: 'runSettlement', payload: {} };
          else if (r >= 0.82 && r < 0.92) {
            if (d.length === 0) continue;
            const cb = d[0];
            c = cb.available.length > 0 && rand() < 0.5 ? { type: 'fightChargeback', payload: { chargebackId: cb.id, evidence: cb.available } } : { type: 'acceptChargeback', payload: { chargebackId: cb.id } };
          } else if (r >= 0.92 && r < 0.923) c = { type: 'skipTutorial', payload: {} };
          if (c !== null) {
            const res = applyCommand(s, { id: `sw${++n}`, ...c } as Command, P);
            events = res.events;
            s = res.state;
            // A command never plays time.
            expect(s.clock, where).toEqual(before.clock);
            if (c.type === 'skipTutorial' && events.some((e) => e.type === 'tutorialSkipped')) skipped++;
          }
        }
        for (const e of events) {
          if (e.type === 'tutorialPrompted') {
            prompted.set(e.step, (prompted.get(e.step) ?? 0) + 1);
            promptedTotal++;
          }
        }
        // Each job's prompt shows at most once.
        for (const [step, count] of prompted) expect(count, `${where}: ${step}`).toBeLessThanOrEqual(1);
        // A prompt showing is always one the tutorial raised, on an active tutorial.
        if (s.tutorial.prompt !== null) {
          expect(s.tutorial.active, where).toBe(true);
          if (s.tutorial.prompt !== 'welcome') expect(s.tutorial.steps[s.tutorial.prompt], where).toBe('prompted');
        }
        // The brought-forward chargeback arrives exactly delay days after approval, at the open.
        const id = s.tutorial.chargebackPaymentId;
        if (id !== null) {
          const p = s.payments.items.find((x) => x.id === id);
          const approvedDay = p?.decision?.day ?? 0;
          const due = approvedDay + P.tutorial.chargebackDelayDays;
          if (s.clock.day >= due) {
            const cb = s.disputes.items.find((x) => x.paymentId === id);
            expect(cb?.arrivedDay, where).toBe(due);
          }
        }
        checkP3(s, where);
        expect(trialBalance(s.ledger), where).toBe(0n);
      }
      if (s.tutorial.chargebackPaymentId !== null) broughtForward++;
    }
    // The sweep reached every branch it claims to test.
    expect(promptedTotal).toBeGreaterThan(GAMES);
    expect(broughtForward).toBeGreaterThan(GAMES / 4);
    expect(skipped).toBeGreaterThan(0);
  });
});
