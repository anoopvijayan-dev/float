// A member of staff's desk (R56): walking up to them in the office shows their queue, their rules and
// their recent decisions. States are built by hand so every line has an exact expected value; the
// DOM is driven in tests/e2e/office.spec.ts.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import type { Payment } from '../../src/sim/payments.ts';
import type { StaffMember } from '../../src/sim/staff/hiring.ts';
import type { Rule } from '../../src/sim/staff/rules.ts';
import type { Escalation, StaffDecision } from '../../src/sim/staff/work.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { RECENT_DECISIONS, decisionText, staffDetail } from '../../src/ui/panels/staff-detail.ts';
import { member } from '../sim/bank.fixtures.ts';

const P = PARAMS;
const ADA = member({ id: 'staff-1', name: 'Ada Ashcombe', role: 'paymentsAnalyst', skill: 3, capacity: 40, salaryPence: 60_000 });
const BEN = member({ id: 'staff-2', name: 'Ben Brightwell', role: 'disputesAnalyst', skill: 1, capacity: 1, salaryPence: 45_000 });
const UNA = member({ id: 'staff-3', name: 'Una Underhill', role: 'underwriter' });
const CROSS_BORDER: Rule = { conditions: [{ signal: 'crossBorder', comparison: 'eq', value: 'yes' }], action: 'decline' };

const base = (): GameState => createInitialState(1, P);
const withStaff = (s: GameState, ...members: StaffMember[]): GameState => ({ ...s, staff: { ...s.staff, members } });

let n = 0;
function decision(over: Partial<StaffDecision>): StaffDecision {
  n += 1;
  return {
    id: `dec-${n}`,
    staffId: 'staff-1',
    station: 'authorisation',
    itemId: `pay-${n}`,
    day: 1,
    minute: 600,
    source: { kind: 'fallback' },
    rule: null,
    fallback: { action: 'approve' },
    intended: 'approve',
    done: 'approve',
    mistake: null,
    errorBps: 0,
    queue: 1,
    capacity: 40,
    ...over,
  } as StaffDecision;
}
const withDecisions = (s: GameState, decisions: StaffDecision[]): GameState => ({ ...s, work: { ...s.work, decisions } });
const pending = (s: GameState, count: number, status: Payment['status'] = 'pending'): GameState => {
  const template = s.payments.items[0] as Payment | undefined;
  const items = Array.from({ length: count }, (_, i) => ({ ...(template ?? ({} as Payment)), id: `pay-q${i}`, status }));
  return { ...s, payments: { ...s.payments, items } };
};

describe('who they are (R56)', () => {
  it('names them and their role, with skill, capacity, station and pay', () => {
    const d = staffDetail(withStaff(base(), ADA), 'staff-1', P);
    expect(d?.heading).toBe('Ada Ashcombe, payments analyst');
    expect(d?.about).toBe('Skill 3 of 5. Works up to 40 items a business day. Paid £600.00 a pay period.');
    expect(staffDetail(withStaff(base(), BEN), 'staff-2', P)?.about).toBe('Skill 1 of 5. Works up to 1 item a business day. Paid £450.00 a pay period.');
  });

  it('is null for anyone not on staff, the let-go included', () => {
    const s = withStaff(base(), ADA);
    expect(staffDetail(s, 'staff-9', P)).toBeNull();
    expect(staffDetail({ ...s, staff: { ...s.staff, members: [], former: [ADA] } }, 'staff-1', P)).toBeNull();
  });
});

describe('their queue (R56)', () => {
  it('says what waits at their station, what they have worked today of their capacity, and what they escalated that is open', () => {
    let s = pending(withStaff(base(), ADA), 3);
    s = { ...s, work: { ...s.work, day: s.clock.day, worked: [{ staffId: 'staff-1', count: 7 }] } };
    expect(staffDetail(s, 'staff-1', P)?.queue).toEqual(['Authorisation queue: 3 waiting.', 'Worked today: 7 of 40.', 'Escalated to you and still open: none.']);
  });

  it('counts nothing worked when the count is from another day', () => {
    let s = withStaff(base(), ADA);
    s = { ...s, work: { ...s.work, day: 1, worked: [{ staffId: 'staff-1', count: 7 }] }, clock: { ...s.clock, day: 2 } };
    expect(staffDetail(s, 'staff-1', P)?.queue[1]).toBe('Worked today: 0 of 40.');
  });

  it('says when the player took the queue back', () => {
    const s = withStaff(base(), ADA);
    const benched = { ...s, incidents: { ...s.incidents, benched: ['staff-1' as const] } };
    expect(staffDetail(benched, 'staff-1', P)?.queue).toContain('You took their queue back: they work nothing until you give it back.');
    expect(staffDetail(s, 'staff-1', P)?.queue).not.toContain('You took their queue back: they work nothing until you give it back.');
  });

  it('counts their open escalations, not another member’s', () => {
    // Escalated payments wait held in the player's queue.
    let s = pending(withStaff(base(), ADA, BEN), 2, 'held');
    const esc = (id: string, staffId: 'staff-1' | 'staff-2', itemId: string): Escalation => ({ id, decisionId: `d-${id}`, staffId, station: 'authorisation', itemId, day: 1, minute: 600, deadlineDay: 1, deadlineMinute: P.clock.cutoffMinute });
    s = { ...s, work: { ...s.work, escalations: [esc('e1', 'staff-1', 'pay-q0'), esc('e2', 'staff-2', 'pay-q1')] } };
    expect(staffDetail(s, 'staff-1', P)?.queue.at(-1)).toBe('Escalated to you and still open: 1.');
    // Once the player decides it, it is no longer open.
    const decided = { ...s, payments: { ...s.payments, items: s.payments.items.map((p) => (p.id === 'pay-q0' ? { ...p, status: 'captured' as const } : p)) } };
    expect(staffDetail(decided, 'staff-1', P)?.queue.at(-1)).toBe('Escalated to you and still open: none.');
  });

  it('an underwriter with onboarding off has no queue and no rules', () => {
    const s = withStaff(createInitialState(1, P, { onboarding: false }), UNA);
    const d = staffDetail(s, 'staff-3', P);
    expect(d?.queue).toEqual(['No queue to work: merchants arrive pre-approved in this build.']);
    expect(d?.rules).toEqual(['No rules: they have no queue to work.']);
  });
});

describe('their rules (R56, R48)', () => {
  it('shows the rules they work by now as sentences, the fallback last; with none set, their judgement on everything', () => {
    const s = withStaff(base(), ADA);
    expect(staffDetail(s, 'staff-1', P)?.rules).toEqual(['For every payment, use your judgement.']);
    const ruled = { ...s, work: { ...s.work, rules: [{ staffId: 'staff-1' as const, ruleSet: { rules: [CROSS_BORDER], fallback: { action: 'approve' as const } }, day: 1, minute: 540 }] } };
    expect(staffDetail(ruled, 'staff-1', P)?.rules).toEqual(['1. If card country differs from IP country is yes, decline it.', 'For any payment no rule matches, approve it.']);
  });
});

describe('their recent decisions (R56, R49, R50)', () => {
  it('says when, which item, what they did and by which rule or fallback; a mistake says its kind', () => {
    expect(decisionText(decision({ itemId: 'pay-7', day: 2, minute: 615 }))).toBe('Day 2 · 10:15 · payment pay-7: approved it, by the fallback: “For any payment no rule matches, approve it.”');
    expect(decisionText(decision({ itemId: 'pay-8', day: 3, minute: 540, source: { kind: 'rule', index: 0 }, rule: CROSS_BORDER, fallback: null, intended: 'decline', done: 'decline', mistake: 'yourRule' }))).toBe(
      'Day 3 · 09:00 · payment pay-8: declined it, by rule 1: “If card country differs from IP country is yes, decline it.” A mistake: your rule.',
    );
    expect(decisionText(decision({ itemId: 'pay-9', intended: 'decline', done: 'approve', mistake: 'slip' }))).toBe('Day 1 · 10:00 · payment pay-9: approved it, by the fallback: “For any payment no rule matches, approve it.” A mistake: slip.');
    expect(decisionText(decision({ station: 'disputes', itemId: 'cb-2', fallback: { action: 'judgement' }, intended: 'judgement', done: 'accept', mistake: 'judgement' }))).toBe(
      'Day 1 · 10:00 · chargeback cb-2: accepted it, by the fallback: “For any chargeback no rule matches, use your judgement.” A mistake: judgement.',
    );
  });

  it('lists only their own, newest first, the latest five of many', () => {
    expect(RECENT_DECISIONS).toBe(5);
    const mine = Array.from({ length: 7 }, (_, i) => decision({ itemId: `pay-m${i}`, minute: 600 + i }));
    const theirs = decision({ staffId: 'staff-2', station: 'disputes', itemId: 'cb-x' });
    const s = withDecisions(withStaff(base(), ADA, BEN), [...mine.slice(0, 3), theirs, ...mine.slice(3)]);
    const d = staffDetail(s, 'staff-1', P);
    expect(d?.decisions.map((t) => /pay-m\d/.exec(t)?.[0])).toEqual(['pay-m6', 'pay-m5', 'pay-m4', 'pay-m3', 'pay-m2']);
    expect(d?.decisionsSummary).toBe('The latest 5 of 7 decisions, newest first.');
  });

  it('says all of them when there are five or fewer, one when there is one, and none yet', () => {
    const s = withStaff(base(), ADA);
    expect(staffDetail(s, 'staff-1', P)?.decisions).toEqual([]);
    expect(staffDetail(s, 'staff-1', P)?.decisionsSummary).toBe('No decisions yet.');
    expect(staffDetail(withDecisions(s, [decision({})]), 'staff-1', P)?.decisionsSummary).toBe('All 1 decision, newest first.');
    const five = Array.from({ length: 5 }, () => decision({}));
    expect(staffDetail(withDecisions(s, five), 'staff-1', P)?.decisionsSummary).toBe('All 5 decisions, newest first.');
    expect(staffDetail(withDecisions(s, [...five, decision({})]), 'staff-1', P)?.decisionsSummary).toBe('The latest 5 of 6 decisions, newest first.');
  });
});
