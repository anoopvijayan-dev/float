// Hiring (R45, R47): it unlocks once the player has done each core job, or at the cutoff of day 3
// at the latest, and prompts the first hire; each open role offers 2–3 fictional candidates with a
// skill, a salary and a daily capacity; a hire sits at their station and is paid from cash on each
// payday, pro rata, half-up to the penny (R18); a payroll cash cannot cover ends the run (R40).
import { describe, expect, it } from 'vitest';
import { PARAMS, STAFF_ROLES, type Params } from '../../src/params/params.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { balance } from '../../src/sim/ledger.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { CORE_JOBS, createStaff, firstHireMade, hireError, noteJob, rateFor, staffAt, staffParamsErrors, unlockAtDayEnd, unlockHiring, type Candidate } from '../../src/sim/staff/hiring.ts';
import { isPayday, payLines, runPayroll } from '../../src/sim/staff/payroll.ts';
import { roleOpen } from '../../src/sim/staff/roles.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { member, setCash } from './bank.fixtures.ts';

const P = PARAMS;
const DAY_MS = P.clock.realMsPerBusinessDay;
const CUTOFF = P.clock.cutoffMinute;

let ids = 0;
function run(s: GameState, c: Omit<Command, 'id'>, p: Params = P): { state: GameState; events: readonly SimEvent[] } {
  return applyCommand(s, { id: `hi${++ids}`, ...c } as Command, p);
}
function applied(s: GameState, c: Omit<Command, 'id'>, p: Params = P): GameState {
  const result = run(s, c, p);
  const rejected = result.events.find((e) => e.type === 'commandRejected');
  if (rejected !== undefined) throw new Error(`rejected: ${JSON.stringify(rejected)}`);
  return result.state;
}
const rejection = (r: { events: readonly SimEvent[] }) => {
  const e = r.events.find((x) => x.type === 'commandRejected');
  return e === undefined ? null : (e as { reason: string }).reason;
};
const at = (day: number, minute = 600) => ({ day, minute });

/** Ticks a game with no tutorial until `until` holds, approving nothing. */
function tickUntil(s: GameState, until: (s: GameState) => boolean, stepMs = 500): GameState {
  let state = s;
  for (let i = 0; i < 20_000 && !until(state); i++) state = tick(state, stepMs, P).state;
  if (!until(state)) throw new Error('never reached');
  return state;
}

/** A game on day 1 with a payment waiting in the authorisation queue. */
const withPayment = (seed = 1) => tickUntil(createInitialState(seed, P), (s) => authorisationQueue(s).length > 0);

/** A game with a chargeback waiting, reached by approving every payment. */
function withChargeback(seed = 1): GameState {
  let s = createInitialState(seed, P);
  for (let i = 0; i < 20_000 && disputesQueue(s).length === 0; i++) {
    for (const p of authorisationQueue(s)) s = applied(s, { type: 'approvePayment', payload: { paymentId: p.id } });
    s = tick(s, 500, P).state;
  }
  if (disputesQueue(s).length === 0) throw new Error('no chargeback');
  return s;
}

/** A game with hiring unlocked at 10:00 on day 1. */
const unlocked = (seed = 1) => unlockHiring(createInitialState(seed, P), at(1), 'coreJobs', P).state;

const slate = (s: GameState, role: string) => s.staff.candidates.filter((c) => c.role === role);

describe('before hiring unlocks', () => {
  it('starts locked, with no candidates, no staff and no prompt', () => {
    const s = createInitialState(1, P);
    expect(s.staff.unlocked).toBeNull();
    expect(s.staff.prompt).toBe(false);
    expect(s.staff.candidates).toEqual([]);
    expect(s.staff.members).toEqual([]);
    expect(s.staff.jobs).toEqual({ reviewPayment: false, respondChargeback: false, runSettlement: false });
    expect(firstHireMade(s)).toBe(false);
    expect(s.payroll.paydays).toEqual([]);
  });

  it('refuses a hire', () => {
    const s = createInitialState(1, P);
    expect(rejection(run(s, { type: 'hire', payload: { candidateId: 'staff-1' } }))).toBe('hiring has not unlocked yet');
    expect(hireError(s, 'staff-1', P)).toBe('hiring has not unlocked yet');
  });

  it('draws candidates from a stream of its own, by seed', () => {
    expect(createStaff(1).rng).toEqual(createStaff(1).rng);
    expect(createStaff(1).rng).not.toEqual(createStaff(2).rng);
    expect(createStaff(1).rng).not.toEqual(createInitialState(1, P).rng);
  });
});

describe('unlocking after each core job (R45)', () => {
  for (const type of ['approvePayment', 'declinePayment', 'holdPayment'] as const) {
    it(`${type} counts as reviewing a payment`, () => {
      const s = withPayment();
      const r = run(s, { type, payload: { paymentId: authorisationQueue(s)[0].id } });
      expect(r.state.staff.jobs).toEqual({ reviewPayment: true, respondChargeback: false, runSettlement: false });
      expect(r.state.staff.unlocked).toBeNull();
    });
  }

  it('running settlement counts as running a settlement', () => {
    const s = applied(createInitialState(1, P), { type: 'runSettlement', payload: {} });
    expect(s.staff.jobs).toEqual({ reviewPayment: false, respondChargeback: false, runSettlement: true });
  });

  for (const type of ['acceptChargeback', 'fightChargeback'] as const) {
    it(`${type} counts as responding to a chargeback`, () => {
      const s = withChargeback();
      const c = disputesQueue(s)[0];
      const payload = type === 'acceptChargeback' ? { chargebackId: c.id } : { chargebackId: c.id, evidence: c.available.slice(0, 1) };
      expect(applied(s, { type, payload } as Omit<Command, 'id'>).staff.jobs.respondChargeback).toBe(true);
    });
  }

  it('a rejected command does no job', () => {
    const s = createInitialState(1, P);
    const r = run(s, { type: 'approvePayment', payload: { paymentId: 'nope' } });
    expect(r.state.staff.jobs.reviewPayment).toBe(false);
  });

  it('unlocks with the third job, whatever the order, and prompts the first hire', () => {
    const s = createInitialState(1, P);
    for (const order of [CORE_JOBS, [...CORE_JOBS].reverse()]) {
      let state = s;
      for (const [i, job] of order.entries()) {
        const r = noteJob(state, job, at(2, 700 + i), P);
        state = r.state;
        if (i < 2) {
          expect(state.staff.unlocked).toBeNull();
          expect(state.staff.prompt).toBe(false);
          expect(r.events).toEqual([]);
        } else {
          expect(state.staff.unlocked).toEqual({ day: 2, minute: 702, why: 'coreJobs' });
          expect(state.staff.prompt).toBe(true);
          expect(r.events).toEqual([{ type: 'hiringUnlocked', why: 'coreJobs', day: 2, minute: 702 }]);
        }
      }
    }
  });

  it('a job done twice counts once and changes nothing more', () => {
    const once = noteJob(createInitialState(1, P), 'reviewPayment', at(1), P).state;
    expect(noteJob(once, 'reviewPayment', at(1), P).state).toBe(once);
  });

  it('unlocks once: later jobs and day ends change nothing', () => {
    const s = unlocked();
    expect(noteJob(s, 'runSettlement', at(1), P).state.staff.unlocked).toEqual(s.staff.unlocked);
    expect(unlockAtDayEnd(s, 3, P)).toEqual({ state: s, events: [] });
  });

  it('unlocks through play the moment the last job is done, in the command’s events', () => {
    let s = withPayment();
    s = noteJob(noteJob(s, 'respondChargeback', at(1), P).state, 'runSettlement', at(1), P).state;
    const r = run(s, { type: 'declinePayment', payload: { paymentId: authorisationQueue(s)[0].id } });
    const minute = minuteOfDay(s.clock, P.clock);
    expect(r.events.filter((e) => e.type === 'hiringUnlocked')).toEqual([{ type: 'hiringUnlocked', why: 'coreJobs', day: 1, minute }]);
    expect(r.state.staff.unlocked).toEqual({ day: 1, minute, why: 'coreJobs' });
    expect(r.state.staff.prompt).toBe(true);
  });
});

describe('unlocking at the end of day 3 at the latest (R45)', () => {
  /** A game with no job done, a millisecond before day 3's cutoff. */
  const beforeDay3Cutoff = () => {
    let s = tickUntil(createInitialState(1, P), (x) => x.clock.day === 3, 1_000);
    s = tick(s, DAY_MS - 1, P).state;
    expect(s.clock).toEqual({ day: 3, msIntoDay: DAY_MS - 1 });
    return s;
  };

  it('stays locked through day 2 and up to a millisecond before day 3’s cutoff', () => {
    const s = beforeDay3Cutoff();
    expect(s.staff.unlocked).toBeNull();
    expect(s.staff.prompt).toBe(false);
  });

  it('unlocks at day 3’s cutoff with the prompt, saying why', () => {
    const r = tick(beforeDay3Cutoff(), 1, P);
    expect(r.state.staff.unlocked).toEqual({ day: 3, minute: CUTOFF, why: 'dayEnd' });
    expect(r.state.staff.prompt).toBe(true);
    expect(r.events.filter((e) => e.type === 'hiringUnlocked')).toEqual([{ type: 'hiringUnlocked', why: 'dayEnd', day: 3, minute: CUTOFF }]);
  });

  it('unlocks at the cutoff of the day the parameters name, not before', () => {
    const p: Params = { ...P, staff: { ...P.staff, unlockByDay: 2 } };
    const s = createInitialState(1, p);
    expect(unlockAtDayEnd(s, 1, p).state.staff.unlocked).toBeNull();
    expect(unlockAtDayEnd(s, 2, p).state.staff.unlocked).toEqual({ day: 2, minute: CUTOFF, why: 'dayEnd' });
    // A day past it unlocks too, should one be reached still locked.
    expect(unlockAtDayEnd(s, 3, p).state.staff.unlocked).toEqual({ day: 3, minute: CUTOFF, why: 'dayEnd' });
    expect(unlockAtDayEnd(s, 3, P).state.staff.unlocked?.day).toBe(3);
    expect(unlockAtDayEnd(s, 2, P).state.staff.unlocked).toBeNull();
  });

  it('does not prompt when someone is already on staff', () => {
    const s = createInitialState(1, P);
    const staffed = { ...s, staff: { ...s.staff, members: [member()] } };
    expect(unlockHiring(staffed, at(1), 'dayEnd', P).state.staff.prompt).toBe(false);
  });
});

describe('the candidates (R47)', () => {
  it('offers 2 to 3 for each of the four roles, the underwriter included while applications have a queue', () => {
    const seen = new Set<number>();
    for (let seed = 1; seed <= 60; seed++) {
      const s = unlocked(seed);
      for (const role of STAFF_ROLES) {
        const n = slate(s, role).length;
        expect(n).toBeGreaterThanOrEqual(2);
        expect(n).toBeLessThanOrEqual(3);
        seen.add(n);
      }
    }
    expect([...seen].sort()).toEqual([2, 3]);
    const on = createInitialState(1, P);
    for (const role of STAFF_ROLES) expect(roleOpen(on, role, P)).toBe(true);
  });

  it('offers no underwriter when onboarding is off, as no application waits for one (R81)', () => {
    const off = createInitialState(1, P, { onboarding: false });
    expect(roleOpen(off, 'underwriter', P)).toBe(false);
    expect(roleOpen(off, 'paymentsAnalyst', P)).toBe(true);
    const s = unlockHiring(off, at(1), 'coreJobs', P).state;
    expect(slate(s, 'underwriter')).toEqual([]);
    expect(slate(s, 'paymentsAnalyst').length).toBeGreaterThanOrEqual(2);
  });

  it('gives each a skill from 1 to 5, a salary at its skill’s rate within the spread, and its skill’s capacity', () => {
    const skills = new Set<number>();
    let spread = 0;
    for (let seed = 1; seed <= 80; seed++) {
      for (const c of unlocked(seed).staff.candidates) {
        expect(Number.isSafeInteger(c.skill) && c.skill >= 1 && c.skill <= P.staff.maxSkill).toBe(true);
        skills.add(c.skill);
        const rate = rateFor(c.role, c.skill, P);
        expect(c.capacity).toBe(rate.capacity);
        expect(Number.isSafeInteger(c.salaryPence)).toBe(true);
        expect(Math.abs(c.salaryPence - rate.salaryPence)).toBeLessThanOrEqual(P.staff.salaryNoisePence);
        spread = Math.max(spread, Math.abs(c.salaryPence - rate.salaryPence));
      }
    }
    expect([...skills].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(spread).toBeGreaterThan(P.staff.salaryNoisePence / 2);
  });

  it('works out each skill’s rate exactly from the parameters', () => {
    expect(rateFor('paymentsAnalyst', 1, P)).toEqual({ salaryPence: 40_000, capacity: 20 });
    expect(rateFor('paymentsAnalyst', 3, P)).toEqual({ salaryPence: 70_000, capacity: 40 });
    expect(rateFor('disputesAnalyst', 5, P)).toEqual({ salaryPence: 105_000, capacity: 12 });
    expect(rateFor('settlementAnalyst', 2, P)).toEqual({ salaryPence: 60_000, capacity: 2 });
    expect(rateFor('underwriter', 4, P)).toEqual({ salaryPence: 110_000, capacity: 5 });
  });

  it('gives every candidate a unique id and a unique fictional name', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const all = unlocked(seed).staff.candidates;
      expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
      expect(new Set(all.map((c) => c.name)).size).toBe(all.length);
      for (const c of all) expect(c.name).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/);
    }
  });

  it('draws the same slates from the same seed (R20), and other slates from another', () => {
    expect(unlocked(9).staff).toEqual(unlocked(9).staff);
    expect(unlocked(9).staff.candidates).not.toEqual(unlocked(10).staff.candidates);
  });

  it('takes the slate size from the parameters', () => {
    const p: Params = { ...P, staff: { ...P.staff, candidatesPerRole: { min: 3, max: 3 } } };
    const s = unlockHiring(createInitialState(1, p), at(1), 'coreJobs', p).state;
    expect(slate(s, 'paymentsAnalyst')).toHaveLength(3);
  });
});

describe('making a hire (R47)', () => {
  it('puts the candidate on staff at their station, closes the prompt and draws their role a new slate', () => {
    const s = unlocked(4);
    const pick = slate(s, 'disputesAnalyst')[1];
    const r = run({ ...s, clock: { day: 2, msIntoDay: DAY_MS / 2 } }, { type: 'hire', payload: { candidateId: pick.id } });
    expect(rejection(r)).toBeNull();
    const minute = 540 + 240;
    expect(r.state.staff.members).toEqual([{ ...pick, hiredDay: 2, hiredMinute: minute }]);
    expect(r.events.filter((e) => e.type === 'staffHired')).toEqual([{ type: 'staffHired', staffId: pick.id, role: 'disputesAnalyst', salaryPence: pick.salaryPence }]);
    expect(r.state.staff.prompt).toBe(false);
    expect(firstHireMade(r.state)).toBe(true);
    expect(staffAt(r.state, 'disputes', P).map((m) => m.id)).toEqual([pick.id]);
    expect(staffAt(r.state, 'authorisation', P)).toEqual([]);
    // The role's slate is drawn afresh: new ids, none of them the hire's name; the others are untouched.
    const fresh = slate(r.state, 'disputesAnalyst');
    expect(fresh.length).toBeGreaterThanOrEqual(2);
    for (const c of fresh) {
      expect(slate(s, 'disputesAnalyst').map((x) => x.id)).not.toContain(c.id);
      expect(c.name).not.toBe(pick.name);
    }
    expect(slate(r.state, 'paymentsAnalyst')).toEqual(slate(s, 'paymentsAnalyst'));
    expect(slate(r.state, 'settlementAnalyst')).toEqual(slate(s, 'settlementAnalyst'));
  });

  it('moves no money: a hire costs nothing until payday', () => {
    const s = unlocked();
    const r = applied(s, { type: 'hire', payload: { candidateId: s.staff.candidates[0].id } });
    expect(r.ledger).toBe(s.ledger);
  });

  it('hires once for a repeated command id (R21)', () => {
    const s = unlocked();
    const c = { id: 'same-hire', type: 'hire', payload: { candidateId: s.staff.candidates[0].id } } as Command;
    const once = applyCommand(s, c, P).state;
    const twice = applyCommand(once, c, P);
    expect(twice.state).toBe(once);
    expect(twice.state.staff.members).toHaveLength(1);
  });

  it('hires a second person from the new slate, at the same station or another', () => {
    let s = unlocked();
    s = applied(s, { type: 'hire', payload: { candidateId: slate(s, 'paymentsAnalyst')[0].id } });
    s = applied(s, { type: 'hire', payload: { candidateId: slate(s, 'paymentsAnalyst')[0].id } });
    s = applied(s, { type: 'hire', payload: { candidateId: slate(s, 'settlementAnalyst')[0].id } });
    expect(s.staff.members.map((m) => m.role)).toEqual(['paymentsAnalyst', 'paymentsAnalyst', 'settlementAnalyst']);
    expect(new Set(s.staff.members.map((m) => m.name)).size).toBe(3);
    expect(staffAt(s, 'authorisation', P)).toHaveLength(2);
  });

  it('refuses a candidate no longer on offer, an unknown id, a closed role and a bad payload', () => {
    const s = unlocked();
    const first = slate(s, 'paymentsAnalyst')[0];
    const after = applied(s, { type: 'hire', payload: { candidateId: first.id } });
    expect(rejection(run(after, { type: 'hire', payload: { candidateId: first.id } }))).toBe(`no candidate ${first.id}`);
    expect(rejection(run(s, { type: 'hire', payload: { candidateId: 'staff-999' } }))).toBe('no candidate staff-999');
    expect(rejection(run(s, { type: 'hire', payload: { candidateId: 7 } } as unknown as Omit<Command, 'id'>))).toBe('candidate id must be text');
    expect(rejection(run(s, { type: 'hire', payload: null } as unknown as Omit<Command, 'id'>))).toBe('candidate id must be text');
    const underwriter: Candidate = { id: 'staff-uw', role: 'underwriter', name: 'Ada Ivelton', skill: 2, salaryPence: 70_000, capacity: 3 };
    const off = unlockHiring(createInitialState(1, P, { onboarding: false }), at(1), 'coreJobs', P).state;
    const offered = { ...off, staff: { ...off.staff, candidates: [...off.staff.candidates, underwriter] } };
    expect(rejection(run(offered, { type: 'hire', payload: { candidateId: 'staff-uw' } }))).toBe('the Underwriter role has no queue: merchants arrive pre-approved');
  });
});

describe('the first-hire prompt (R45)', () => {
  it('closes when the player puts it off, and hiring stays open', () => {
    const s = unlocked();
    const r = run(s, { type: 'dismissHirePrompt', payload: {} });
    expect(r.state.staff.prompt).toBe(false);
    expect(r.state.staff.unlocked).toEqual(s.staff.unlocked);
    expect(r.events.filter((e) => e.type === 'hirePromptDismissed')).toHaveLength(1);
    expect(rejection(run(r.state, { type: 'dismissHirePrompt', payload: {} }))).toBe('no hiring prompt is showing');
    expect(rejection(run(createInitialState(1, P), { type: 'dismissHirePrompt', payload: {} }))).toBe('no hiring prompt is showing');
    expect(rejection(run(s, { type: 'dismissHirePrompt', payload: { now: true } } as unknown as Omit<Command, 'id'>))).toBe('closing the hiring prompt takes no options');
  });
});

describe('payroll (R47)', () => {
  /** On day `day` at the open, with these staff on the books and cash at `cash`. */
  const staffed = (day: number, members: ReturnType<typeof member>[], cash = 500_000, p: Params = P): GameState => {
    const s = setCash(createInitialState(1, p), cash);
    return { ...s, clock: { day, msIntoDay: 0 }, staff: { ...s.staff, members } };
  };

  it('is due at the cutoff of every third business day', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 9].filter((d) => isPayday(d, P))).toEqual([3, 6, 9]);
    expect([1, 2, 3, 4].filter((d) => isPayday(d, { ...P, staff: { ...P.staff, payPeriodDays: 2 } }))).toEqual([2, 4]);
  });

  it('pays a full period, and a part period pro rata for the days on the books, the hire day included', () => {
    const s = staffed(3, [member({ id: 'a', hiredDay: 1, salaryPence: 60_000 }), member({ id: 'b', hiredDay: 2, salaryPence: 60_001 }), member({ id: 'c', hiredDay: 3, salaryPence: 60_002 })]);
    expect(payLines(s, 3, P)).toEqual([
      { staffId: 'a', days: 3, amount: 60_000 },
      // 60,001 × 2 ÷ 3 = 40,000.67 → 40,001; 60,002 ÷ 3 = 20,000.67 → 20,001.
      { staffId: 'b', days: 2, amount: 40_001 },
      { staffId: 'c', days: 1, amount: 20_001 },
    ]);
    // The next period is a full one for everyone.
    expect(payLines(s, 6, P).map((l) => [l.days, l.amount])).toEqual([
      [3, 60_000],
      [3, 60_001],
      [3, 60_002],
    ]);
  });

  it('rounds a half penny up, once per line (R18)', () => {
    const p: Params = { ...P, staff: { ...P.staff, payPeriodDays: 2 } };
    const s = staffed(2, [member({ id: 'h', hiredDay: 2, salaryPence: 3 }), member({ id: 'l', hiredDay: 2, salaryPence: 1 })], 500_000, p);
    // 3 ÷ 2 = 1.5 → 2; 1 ÷ 2 = 0.5 → 1.
    expect(payLines(s, 2, p)).toEqual([
      { staffId: 'h', days: 1, amount: 2 },
      { staffId: 'l', days: 1, amount: 1 },
    ]);
    // A line that rounds to nothing is left out.
    const tiny = staffed(3, [member({ id: 't', hiredDay: 3, salaryPence: 1 })]);
    expect(payLines(tiny, 3, P)).toEqual([]);
  });

  it('leaves out anyone hired after the payday', () => {
    const s = staffed(3, [member({ id: 'later', hiredDay: 4 })]);
    expect(payLines(s, 3, P)).toEqual([]);
    expect(runPayroll(s, 3, P)).toEqual({ state: s, events: [] });
  });

  it('posts the payroll from cash to salaries at the cutoff and records it', () => {
    const s = staffed(3, [member({ id: 'a', hiredDay: 1, salaryPence: 60_000 }), member({ id: 'b', hiredDay: 2, salaryPence: 30_000 })], 100_000);
    const r = runPayroll(s, 3, P);
    expect(balance(r.state.ledger, 'cash')).toBe(100_000 - 80_000);
    expect(balance(r.state.ledger, 'salaries')).toBe(80_000);
    const posting = r.state.ledger.postings.at(-1);
    expect(posting).toMatchObject({ day: 3, minute: CUTOFF, memo: 'Payroll for business days 1–3: 2 on staff' });
    expect(r.state.payroll.paydays).toEqual([
      {
        day: 3,
        minute: CUTOFF,
        fromDay: 1,
        toDay: 3,
        lines: [
          { staffId: 'a', days: 3, amount: 60_000 },
          { staffId: 'b', days: 2, amount: 20_000 },
        ],
        total: 80_000,
        postingId: posting?.id,
      },
    ]);
    expect(r.events).toEqual([{ type: 'payrollPaid', day: 3, total: 80_000, postingId: posting?.id }]);
  });

  it('does nothing on a day that is not payday', () => {
    const s = staffed(4, [member()]);
    expect(runPayroll(s, 4, P)).toEqual({ state: s, events: [] });
    expect(runPayroll(s, 5, P)).toEqual({ state: s, events: [] });
  });

  it('pays when cash exactly covers it, and ends the run, taking nothing, when cash is a penny short (R40)', () => {
    const exact = runPayroll(staffed(3, [member({ salaryPence: 60_000 })], 60_000), 3, P);
    expect(balance(exact.state.ledger, 'cash')).toBe(0);
    expect(exact.state.bank.runEnd).toBeNull();
    const short = staffed(3, [member({ salaryPence: 60_000 })], 59_999);
    const r = runPayroll(short, 3, P);
    expect(r.state.ledger).toBe(short.ledger);
    expect(r.state.payroll.paydays.map((d) => d.postingId)).toEqual([null]);
    expect(r.state.bank.runEnd).toMatchObject({
      day: 3,
      minute: CUTOFF,
      cause: 'cashShortfall',
      debit: { what: 'payroll', memo: 'Payroll for business days 1–3: 1 on staff', amount: 60_000, cashBefore: 59_999, postingId: null },
    });
    expect(r.events.map((e) => e.type)).toEqual(['runEnded']);
  });

  it('runs at the cutoff in play, before the sponsor bank’s review, and a payroll that ends the run leaves no review', () => {
    const s = { ...staffed(3, [member({ salaryPence: 60_000 })], 59_999), clock: { day: 3, msIntoDay: DAY_MS - 1 } };
    const r = tick(s, 1, P);
    expect(r.state.bank.runEnd?.debit?.what).toBe('payroll');
    expect(r.state.bank.reviews).toEqual([]);
    const paid = tick({ ...s, ledger: setCash(s, 500_000).ledger }, 1, P);
    expect(paid.state.bank.runEnd).toBeNull();
    const types = paid.events.map((e) => e.type);
    expect(types.indexOf('payrollPaid')).toBeGreaterThan(-1);
    expect(types.indexOf('payrollPaid')).toBeLessThan(types.indexOf('bankReviewed'));
  });
});

describe('the staff parameters', () => {
  it('are sound as shipped', () => {
    expect(staffParamsErrors(P.staff)).toEqual([]);
  });

  it('name each way they could break hiring or payroll', () => {
    const s = P.staff;
    expect(staffParamsErrors({ ...s, unlockByDay: 0 })).toEqual(['unlockByDay must be a whole business day from 1']);
    expect(staffParamsErrors({ ...s, unlockByDay: 1 })).toEqual([]);
    expect(staffParamsErrors({ ...s, candidatesPerRole: { min: 0, max: 2 } })).toEqual(['candidatesPerRole must be whole numbers from 1 with min <= max']);
    expect(staffParamsErrors({ ...s, candidatesPerRole: { min: 3, max: 2 } })).toEqual(['candidatesPerRole must be whole numbers from 1 with min <= max']);
    expect(staffParamsErrors({ ...s, candidatesPerRole: { min: 1, max: 1 } })).toEqual([]);
    expect(staffParamsErrors({ ...s, maxSkill: 0 })).toEqual(['maxSkill must be a whole number from 1']);
    expect(staffParamsErrors({ ...s, salaryNoisePence: -1 })).toEqual(['salaryNoisePence must be whole pence, 0 or more']);
    expect(staffParamsErrors({ ...s, payPeriodDays: 0 })).toEqual(['payPeriodDays must be whole business days from 1']);
    expect(staffParamsErrors({ ...s, payPeriodDays: 1.5 })).toEqual(['payPeriodDays must be whole business days from 1']);
    const roles = (over: Partial<(typeof s.roles)['paymentsAnalyst']>) => ({ ...s, roles: { ...s.roles, paymentsAnalyst: { ...s.roles.paymentsAnalyst, ...over } } });
    // The lowest salary the noise can draw must still be above zero.
    expect(staffParamsErrors(roles({ salaryBasePence: s.salaryNoisePence }))).toEqual(['paymentsAnalyst salary must be whole pence, always above zero']);
    expect(staffParamsErrors(roles({ salaryBasePence: s.salaryNoisePence + 1 }))).toEqual([]);
    expect(staffParamsErrors(roles({ salaryPerSkillPence: -1 }))).toEqual(['paymentsAnalyst salary must be whole pence, always above zero']);
    expect(staffParamsErrors(roles({ capacityBase: 0 }))).toEqual(['paymentsAnalyst capacity must be whole items, from 1']);
    expect(staffParamsErrors(roles({ capacityPerSkill: -1 }))).toEqual(['paymentsAnalyst capacity must be whole items, from 1']);
  });
});
