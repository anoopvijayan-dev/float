// The hiring screen's content (R45, R47): what it says before and after hiring unlocks, each role
// with its station and candidates (skill, salary, capacity), the staff on the books, the next
// payday, and the first-hire prompt's words. The DOM is driven in hiring.e2e.ts.
import { onboardingOf } from '../../src/sim/onboarding.ts';
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { noteJob, unlockHiring } from '../../src/sim/staff/hiring.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { hiringStatusText } from '../../src/ui/desk.ts';
import { capacityText, hirePromptText, hiringModel, paydayText, salaryText, skillText } from '../../src/ui/hiring.ts';
import { member } from './bank.fixtures.ts';

const P = PARAMS;
const start = createInitialState(1, P);
const at = { day: 1, minute: 600 };
const open = unlockHiring(start, at, 'coreJobs', P).state;
const withStaff = (s: GameState, members: ReturnType<typeof member>[], day = s.clock.day): GameState => ({ ...s, clock: { day, msIntoDay: 0 }, staff: { ...s.staff, members } });

describe('the hiring screen before hiring unlocks', () => {
  it('says what unlocks it and what is done so far', () => {
    expect(hiringModel(start, P)).toEqual({
      unlocked: false,
      status: 'Hiring opens once you review a payment, respond to a chargeback, run a settlement, or at the end of Day 3 at the latest.',
      roles: [],
      staff: [],
      payday: 'No staff yet, so no payroll.',
    });
    const one = noteJob(start, 'respondChargeback', at, P).state;
    expect(hiringModel(one, P).status).toBe('Hiring opens once you review a payment, run a settlement, or at the end of Day 3 at the latest. Done so far: respond to a chargeback.');
    expect(hiringStatusText(start)).toBe('Not open yet.');
  });
});

describe('the hiring screen once open', () => {
  it('lists every role with its station, and each open role’s candidates with skill, salary and capacity', () => {
    const model = hiringModel(open, P);
    expect(model.unlocked).toBe(true);
    expect(model.status).toContain('Until your first hire the company cannot go under: a founder loan covers any shortfall.');
    expect(model.roles.map((r) => [r.name, r.station, r.closed])).toEqual([
      ['Payments analyst', 'Authorisation queue', null],
      ['Disputes analyst', 'Disputes', null],
      ['Settlement and reconciliation analyst', 'Settlement', null],
      ['Underwriter', 'Merchant applications', null],
    ]);
    // With onboarding off there is nothing for an underwriter to work (R81).
    const off = hiringModel({ ...open, onboarding: { ...onboardingOf(open), enabled: false } }, P);
    expect(off.roles[3]).toMatchObject({ name: 'Underwriter', closed: 'Merchant applications has no queue: merchants arrive pre-approved.', candidates: [] });
    const c = open.staff.candidates.find((x) => x.role === 'paymentsAnalyst')!;
    expect(model.roles[0].candidates[0]).toEqual({
      id: c.id,
      name: c.name,
      skill: `Skill ${c.skill} of 5`,
      salary: salaryText(c.salaryPence, P),
      capacity: `${c.capacity} items a business day`,
      hireLabel: `Hire ${c.name} as payments analyst`,
    });
    expect(model.roles[3].candidates.length).toBeGreaterThanOrEqual(2);
    expect(model.staff).toEqual([]);
    expect(hiringStatusText(open)).toBe('Open: nobody on staff yet.');
  });

  it('words skill, salary and capacity exactly', () => {
    expect(skillText(3, P)).toBe('Skill 3 of 5');
    expect(salaryText(70_000, P)).toBe('£700.00 a pay period (every 3 business days)');
    expect(salaryText(1, { ...P, staff: { ...P.staff, payPeriodDays: 1 } })).toBe('£0.01 a pay period (every 1 business day)');
    expect(capacityText(1)).toBe('1 item a business day');
    expect(capacityText(40)).toBe('40 items a business day');
  });

  it('lists the staff on the books at their desks, and counts them', () => {
    const s = withStaff(open, [member({ name: 'Ada Ashcombe', role: 'disputesAnalyst', skill: 2, capacity: 6, salaryPence: 60_000, hiredDay: 2 })], 2);
    const model = hiringModel(s, P);
    expect(model.staff).toEqual(['Ada Ashcombe, disputes analyst at the Disputes desk since Day 2: skill 2 of 5, 6 items a business day, £600.00 a pay period (every 3 business days).']);
    expect(model.status).toBe('1 person on staff. Hire more to take on more queues.');
    expect(hiringStatusText(s)).toBe('1 person on staff.');
    const two = withStaff(open, [member({ id: 'a' }), member({ id: 'b', name: 'Bilal Brindlow' })]);
    expect(hiringModel(two, P).status).toBe('2 people on staff. Hire more to take on more queues.');
    expect(hiringStatusText(two)).toBe('2 people on staff.');
  });
});

describe('the next payday', () => {
  it('names the next payday on or after today and what it would pay', () => {
    const m = member({ salaryPence: 60_000, hiredDay: 2 });
    // Day 2: the payday is day 3, for 2 of its 3 days.
    expect(paydayText(withStaff(open, [m], 2), P)).toBe('Next payday: Day 3 · 17:00, £400.00 in salaries from your cash.');
    // Day 3 is itself a payday.
    expect(paydayText(withStaff(open, [m], 3), P)).toBe('Next payday: Day 3 · 17:00, £400.00 in salaries from your cash.');
    expect(paydayText(withStaff(open, [m], 4), P)).toBe('Next payday: Day 6 · 17:00, £600.00 in salaries from your cash.');
  });
});

describe('the first-hire prompt', () => {
  it('says why hiring unlocked', () => {
    expect(hirePromptText(open, P)).toBe(
      'You have done each job once: reviewed a payment, answered a chargeback and run settlement. Hire someone to work one station’s queue: pick a role and one of its candidates.',
    );
    const byDay = unlockHiring(start, { day: 3, minute: 1020 }, 'dayEnd', P).state;
    expect(hirePromptText(byDay, P)).toBe('Day 3 is over and you have been doing every job alone. Hire someone to work one station’s queue: pick a role and one of its candidates.');
  });
});
