// A seeded sweep of random play, under hostile parameters (little starting cash, much fraud, low
// thresholds), checked against independent reads of the records (P14, R41, R45, R47):
// - before the first hire the run never ends, cash is never left below zero, and the founder loan
//   account holds exactly the loans recorded;
// - hiring has unlocked by the time the clock passes the cutoff of day 3, and never before either
//   every core job is done or that cutoff;
// - after a hire, every payday pays each member salary × days ÷ period, half-up, from cash, and the
//   run can end again;
// - the ledger balances after every step (P1).
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { balance, trialBalance } from '../../src/sim/ledger.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { CORE_JOBS, firstHireMade } from '../../src/sim/staff/hiring.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const SEED = 20261129;
const GAMES = 160;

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

function hostile(r: () => number): Params {
  const types = Object.fromEntries(
    Object.entries(PARAMS.merchants.types).map(([k, t]) => [k, { ...t, startingCount: int(r, 1, 3), fraudBps: { minBps: 1_000, maxBps: 4_000 }, refundBps: { minBps: 500, maxBps: 2_000 } }]),
  ) as unknown as Params['merchants']['types'];
  return {
    ...PARAMS,
    money: { ...PARAMS.money, startingCashPence: [1, 2, 5_000, 60_000, 500_000][int(r, 0, 4)] },
    merchants: { ...PARAMS.merchants, types },
    bank: { ...PARAMS.bank, minChargebacks: int(r, 1, 5), terminateAfterExcessive: int(r, 1, 2), finePence: [100_000, 5_000_000][int(r, 0, 1)] },
  };
}

/** salary × days ÷ period, rounded half-up, worked in BigInt. */
const proRata = (salary: number, days: number, period: number) => Number((2n * BigInt(salary) * BigInt(days) + BigInt(period)) / (2n * BigInt(period)));

describe(`hiring, payroll and the founder loan over random play (seed ${SEED}, ${GAMES} games)`, () => {
  it('never ends the run before the first hire, unlocks hiring by day 3, and pays payroll to the penny', () => {
    const r = rand(SEED);
    const failures: string[] = [];
    const reach = { loans: 0, deferred: 0, unlockedByJobs: 0, unlockedByDay: 0, hires: 0, paydays: 0, endsAfterHire: 0, garbage: 0 };
    for (let g = 0; g < GAMES && failures.length < 5; g++) {
      const seed = int(r, 0, 2 ** 32 - 1);
      const p = hostile(r);
      const fail = (what: string) => failures.push(`game ${g} seed ${seed}: ${what}`);
      let s: GameState = createInitialState(seed, p, { tutorial: r() < 0.5 });
      let n = 0;
      // Some games hire as soon as they can; some never do.
      const hireAfterDay = r() < 0.6 ? int(r, 1, 8) : Number.POSITIVE_INFINITY;
      const act = (c: Omit<Command, 'id'>) => {
        s = applyCommand(s, { id: `w${n++}`, ...c } as Command, p).state;
      };
      const check = (before: GameState) => {
        if (trialBalance(s.ledger) !== 0n) fail('ledger does not balance');
        const hiredBefore = firstHireMade(before);
        if (!firstHireMade(s)) {
          if (s.bank.runEnd !== null) fail(`run ended before the first hire on day ${s.clock.day}`);
          if (balance(s.ledger, 'cash') < 0) fail(`cash ${balance(s.ledger, 'cash')} left below zero before the hire`);
        }
        const lent = s.bank.founderLoans.reduce((sum, l) => sum + l.amount, 0);
        if (-balance(s.ledger, 'founderLoan') !== lent) fail('founder loan account differs from the loans recorded');
        if (hiredBefore && s.bank.founderLoans.length !== before.bank.founderLoans.length) fail('a loan after the hire');
        const u = s.staff.unlocked;
        if (u === null && (s.clock.day > p.staff.unlockByDay || CORE_JOBS.every((j) => s.staff.jobs[j]))) fail(`locked on day ${s.clock.day} with jobs ${JSON.stringify(s.staff.jobs)}`);
        if (u !== null && u.why === 'dayEnd' && u.day < p.staff.unlockByDay) fail(`unlocked by day end on day ${u.day}`);
        // Each new payday against the oracle.
        for (const d of s.payroll.paydays.slice(before.payroll.paydays.length)) {
          const from = d.day - p.staff.payPeriodDays + 1;
          const want = s.staff.members
            .filter((m) => m.hiredDay <= d.day)
            .map((m) => ({ staffId: m.id, days: d.day - Math.max(m.hiredDay, from) + 1, amount: proRata(m.salaryPence, d.day - Math.max(m.hiredDay, from) + 1, p.staff.payPeriodDays) }))
            .filter((l) => l.amount > 0);
          if (JSON.stringify(d.lines) !== JSON.stringify(want)) fail(`payday ${d.day} lines ${JSON.stringify(d.lines)} want ${JSON.stringify(want)}`);
          if (d.total !== want.reduce((sum, l) => sum + l.amount, 0)) fail(`payday ${d.day} total`);
          if (d.day % p.staff.payPeriodDays !== 0) fail(`payday on day ${d.day}`);
        }
      };
      const days = int(r, 4, 14);
      for (let step = 0; step < days * 5 && s.bank.runEnd === null; step++) {
        let before = s;
        s = tick(s, int(r, 1, p.clock.realMsPerBusinessDay / 3), p).state;
        check(before);
        before = s;
        if (s.tutorial.prompt !== null && r() < 0.8) act({ type: 'dismissTutorialPrompt', payload: { step: s.tutorial.prompt } });
        if (s.tutorial.active && r() < 0.02) act({ type: 'skipTutorial', payload: {} });
        for (const pay of authorisationQueue(s)) {
          const roll = r();
          if (roll < 0.85) act({ type: roll < 0.7 ? 'approvePayment' : roll < 0.8 ? 'declinePayment' : 'holdPayment', payload: { paymentId: pay.id } } as Omit<Command, 'id'>);
        }
        for (const c of disputesQueue(s)) {
          const roll = r();
          if (roll < 0.3) act({ type: 'acceptChargeback', payload: { chargebackId: c.id } });
          else if (roll < 0.5 && c.available.length > 0) act({ type: 'fightChargeback', payload: { chargebackId: c.id, evidence: [c.available[0]] } });
        }
        if (r() < 0.3) act({ type: 'runSettlement', payload: {} });
        if (r() < 0.05) {
          reach.garbage += 1;
          act([{ type: 'hire', payload: { candidateId: 'staff-0' } }, { type: 'dismissHirePrompt', payload: { x: 1 } }, { type: 'hire', payload: null }][int(r, 0, 2)] as unknown as Omit<Command, 'id'>);
        }
        if (s.staff.prompt && r() < 0.2) act({ type: 'dismissHirePrompt', payload: {} });
        if (s.staff.unlocked !== null && s.clock.day >= hireAfterDay && s.staff.candidates.length > 0 && r() < (firstHireMade(s) ? 0.05 : 0.5)) {
          act({ type: 'hire', payload: { candidateId: s.staff.candidates[int(r, 0, s.staff.candidates.length - 1)].id } });
        }
        check(before);
      }
      reach.loans += s.bank.founderLoans.length;
      reach.deferred += s.bank.reviews.filter((v) => v.outcome === 'terminationDeferred').length;
      reach.unlockedByJobs += s.staff.unlocked?.why === 'coreJobs' ? 1 : 0;
      reach.unlockedByDay += s.staff.unlocked?.why === 'dayEnd' ? 1 : 0;
      reach.hires += s.staff.members.length;
      reach.paydays += s.payroll.paydays.length;
      reach.endsAfterHire += s.bank.runEnd !== null ? 1 : 0;
    }
    console.log(`hiring sweep seed ${SEED}, ${GAMES} games:`, JSON.stringify(reach));
    expect(failures).toEqual([]);
    for (const k of Object.keys(reach) as (keyof typeof reach)[]) expect(reach[k], k).toBeGreaterThan(0);
  });
});
