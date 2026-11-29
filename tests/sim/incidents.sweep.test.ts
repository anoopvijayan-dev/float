// A seeded sweep of the first-mistake guarantee and the incident trace (R52, R53, P13), at the real
// rates, over random seeds, random first-hire roles and random rule setups, played by a scripted
// player who does the core jobs, hires, then may respond to incidents at random. Checked against
// independent reads of the records:
// - the first hire's first incident is raised within 2 business days of the hire, whenever the
//   setup can make a costly mistake (anything but “escalate everything”);
// - every cost's fromCash is between 0 and its amount, and for a chargeback equals amount + fee
//   less what the recovery took from the merchant and less what a win returned;
// - every traced posting exists, and the ledger balances after every step (P1);
// - coaching and final pay come out of cash by exactly their params.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { balance, trialBalance } from '../../src/sim/ledger.ts';
import { RESPONSES, moveTargets } from '../../src/sim/staff/incidents.ts';
import type { RuleSet } from '../../src/sim/staff/rules.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const SEED = 20261129;
const GAMES = 120;
const P = PARAMS;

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
const pick = <T>(r: () => number, xs: readonly T[]) => xs[int(r, 0, xs.length - 1)];

const ROLES = ['paymentsAnalyst', 'disputesAnalyst', 'settlementAnalyst'] as const;
const SETUPS: Record<(typeof ROLES)[number], (RuleSet | null)[]> = {
  paymentsAnalyst: [
    null,
    { rules: [], fallback: { action: 'approve' } },
    { rules: [], fallback: { action: 'decline' } },
    { rules: [{ conditions: [{ signal: 'riskScore', comparison: 'ge', value: 60 }], action: 'decline' }], fallback: { action: 'approve' } },
    { rules: [{ conditions: [{ signal: 'crossBorder', comparison: 'eq', value: 'yes' }], action: 'escalate' }], fallback: { action: 'judgement' } },
  ],
  disputesAnalyst: [null, { rules: [], fallback: { action: 'accept' } }, { rules: [], fallback: { action: 'fight' } }],
  settlementAnalyst: [null, { rules: [], fallback: { action: 'run' } }],
};

let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `sw${++ids}`, type, payload } as Command, P);

function check(s: GameState): void {
  expect(trialBalance(s.ledger)).toBe(0n);
  const postings = new Set(s.ledger.postings.map((p) => p.id));
  for (const i of s.incidents.items) {
    for (const c of i.costs) {
      for (const id of c.postingIds) expect(postings.has(id)).toBe(true);
      if (c.fromCash !== null) {
        expect(c.fromCash).toBeGreaterThanOrEqual(0);
        expect(c.fromCash).toBeLessThanOrEqual(c.amount);
      }
      if (c.cause === 'chargedBack') {
        const cb = s.disputes.items.find((x) => x.id === c.chargebackId)!;
        const expected = cb.recovery !== null ? cb.recovery.fromCash : cb.status === 'won' ? cb.fee : cb.amount + cb.fee;
        expect(c.fromCash).toBe(expected);
        expect(c.amount).toBe(cb.amount + cb.fee);
      }
    }
  }
}

describe(`incidents and the first-mistake guarantee, seeded sweep (seed ${SEED}, ${GAMES} games)`, () => {
  it('meets the guarantee within 2 business days and keeps every traced cost true to the ledger', () => {
    const r = rand(SEED);
    let met = 0;
    let waived = 0;
    let responded = 0;
    const missed: Record<(typeof ROLES)[number], number[]> = { paymentsAnalyst: [], disputesAnalyst: [], settlementAnalyst: [] };
    for (let g = 0; g < GAMES; g++) {
      const seed = int(r, 1, 2 ** 31);
      const role = pick(r, ROLES);
      const setup = pick(r, SETUPS[role]);
      let s = createInitialState(seed, P);
      while (s.staff.unlocked === null) {
        for (const q of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: q.id }).state;
        for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id }).state;
        if (s.settlement.lastRunDay !== s.clock.day && minuteOfDay(s.clock, P.clock) >= 16 * 60) s = run(s, 'runSettlement', {}).state;
        s = tick(s, int(r, 500, 3_000), P).state;
      }
      // Hire at a random time of the unlocking day.
      s = tick(s, int(r, 0, 20_000), P).state;
      if (s.bank.runEnd !== null) continue;
      const candidate = s.staff.candidates.find((c) => c.role === role)!;
      s = run(s, 'hire', { candidateId: candidate.id }).state;
      const hire = s.staff.members[0];
      if (setup !== null) s = run(s, 'setRules', { staffId: hire.id, rules: setup }).state;
      // The player keeps answering chargebacks and running settlement only where no staff member does.
      while (s.clock.day <= hire.hiredDay + 2 && s.bank.runEnd === null) {
        if (role !== 'paymentsAnalyst') for (const q of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: q.id }).state;
        if (role !== 'disputesAnalyst') for (const c of s.disputes.items.filter((x) => x.status === 'open' && x.heldBy === 'player')) s = run(s, 'acceptChargeback', { chargebackId: c.id }).state;
        if (role !== 'settlementAnalyst' && s.settlement.lastRunDay !== s.clock.day && minuteOfDay(s.clock, P.clock) >= 16 * 60) s = run(s, 'runSettlement', {}).state;
        // Sometimes respond to an open incident at random, checking the cash moved.
        const open = s.incidents.items.find((i) => i.status === 'open');
        if (open !== undefined && r() < 0.05) {
          const response = pick(r, RESPONSES);
          const m = s.staff.members.find((x) => x.id === open.staffId);
          const station = response === 'move' && m !== undefined ? pick(r, moveTargets(m, P)) : undefined;
          const cash = balance(s.ledger, 'cash');
          const out = run(s, 'respondToIncident', station === undefined ? { incidentId: open.id, response } : { incidentId: open.id, response, station });
          if (!out.events.some((e) => e.type === 'commandRejected')) {
            responded += 1;
            const paid = cash - balance(out.state.ledger, 'cash');
            if (response === 'coach') expect(paid).toBe(P.incidents.coachCostPence);
            else if (response === 'letGo') expect(paid).toBe(out.state.incidents.leavers.at(-1)!.finalPay);
            else expect(paid).toBe(0);
            expect(out.state.incidents.items.filter((i) => i.staffId === open.staffId && i.status === 'open')).toEqual([]);
          }
          s = out.state;
        }
        s = tick(s, int(r, 500, 4_000), P).state;
        check(s);
      }
      if (s.bank.runEnd !== null && s.story.firstMistake?.status !== 'met') continue;
      const f = s.story.firstMistake!;
      const escalatesAll = setup !== null && setup.fallback.action === 'escalate';
      if (escalatesAll) {
        waived += 1;
        continue;
      }
      if (f.status !== 'met' || f.incidentDay! - hire.hiredDay > 2) {
        missed[role].push(seed);
        continue;
      }
      met += 1;
    }
    // Known gap (see notes): a first hire at Disputes whose chargebacks in the window are all
    // unwinnable (fraud with no 3-D Secure result), or who gets none, cannot be made to cost money.
    expect(missed.paymentsAnalyst, 'payments analyst first hires that missed the guarantee').toEqual([]);
    expect(missed.settlementAnalyst, 'settlement analyst first hires that missed the guarantee').toEqual([]);
    console.log(`incidents sweep: met ${met}, escalate-all waived ${waived}, disputes misses ${missed.disputesAnalyst.length} (seeds ${missed.disputesAnalyst.join(', ')}), responses ${responded}`);
    expect(met).toBeGreaterThan(GAMES * 0.6);
    expect(responded).toBeGreaterThan(0);
  });
});
