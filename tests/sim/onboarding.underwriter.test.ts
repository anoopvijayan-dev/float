// The underwriter (R47, R48–R50, P6): hired for merchant applications, sat at that station, works its
// queue at a daily capacity by the player's rules over the signals the applications panel shows, and
// is paid on payday. Each decision records the rule or fallback behind it and whether it was a
// mistake; a sound application declined by mistake raises an incident for the margin forgone, and
// the chargebacks of an unsound merchant approved by mistake join an incident traced to the approval.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params, type WorkParams } from '../../src/params/params.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command, type SimEvent } from '../../src/sim/core.ts';
import { findApplication, onboardingOf, pendingApplications, setOnboardingEnabled, type Application } from '../../src/sim/onboarding.ts';
import { unlockHiring, type StaffMember } from '../../src/sim/staff/hiring.ts';
import { COST_KIND, monthlyMargin } from '../../src/sim/staff/incidents.ts';
import { payLines } from '../../src/sim/staff/payroll.ts';
import { STATION_SIGNALS, evaluate, ruleSentence, type RuleSet } from '../../src/sim/staff/rules.ts';
import { APPLICATIONS_WORK, applicationSignals } from '../../src/sim/staff/stations/applications.ts';
import { openEscalations, setRules, stationOf } from '../../src/sim/staff/work.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { startFirstMistake } from '../../src/sim/story.ts';
import { member } from './bank.fixtures.ts';
import { steady, withoutBank } from './steady.ts';
import { UI_FORMAT } from '../../src/ui/rules-builder.ts';
import { costText } from '../../src/ui/incident.ts';
import { compactState } from '../../src/save/compact.ts';
import { formatGameTime, formatMoney } from '../../src/ui/format.ts';

const BASE = steady(withoutBank(PARAMS));
const DAY_MS = BASE.clock.realMsPerBusinessDay;
const withWork = (over: Partial<WorkParams>, p: Params = BASE): Params => ({ ...p, work: { ...p.work, ...over } });
/** No slips and no wrong calls: every decision does what its rule or fallback says, or the right call. */
const EXACT = withWork({ slipBaseBps: 0, slipPerSkillBps: 0, judgementBaseBps: 0, judgementPerSkillBps: 0 });
/** Every rule slips and every judgement call is wrong. */
const ALWAYS = withWork({ slipBaseBps: 10_000, slipPerSkillBps: 0, judgementBaseBps: 10_000, judgementPerSkillBps: 0, maxSlipBps: 10_000 });

const underwriter = (over: Partial<StaffMember> = {}): StaffMember => member({ id: 'staff-1', role: 'underwriter', skill: 3, capacity: 100, salaryPence: 0, ...over });
const withStaff = (s: GameState, ...members: StaffMember[]): GameState => ({ ...s, staff: { ...s.staff, members: [...s.staff.members, ...members] } });
const ruled = (s: GameState, ruleSet: RuleSet, p: Params = BASE): GameState => setRules(s, 'staff-1', ruleSet, { day: s.clock.day, minute: minuteOfDay(s.clock, p.clock) }).state;

let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown, p: Params = BASE) => applyCommand(s, { id: `uw${++ids}`, type, payload } as Command, p);
const rejection = (r: { events: readonly SimEvent[] }) => (r.events.find((e) => e.type === 'commandRejected') as { reason: string } | undefined)?.reason ?? null;

/** The open of day 2, with app-1 waiting and its hidden truth and checks set as given; nobody on staff yet. */
function waiting(seed: number, over: { sound?: boolean; signals?: Partial<Application['signals']>; type?: Application['type'] } = {}, p: Params = BASE): GameState {
  let s = createInitialState(seed, p);
  s = tick(s, DAY_MS, p).state;
  const o = s.onboarding!;
  const a = o.applications[0];
  const type = over.type ?? a.type;
  const t = p.merchants.types[type];
  const changed: Application = {
    ...a,
    type,
    truth: { sound: over.sound ?? a.truth.sound },
    signals: { ...a.signals, averageTicketPence: t.averageTicketPence, expectedMonthlyVolumePence: t.paymentsPerDay * t.averageTicketPence * p.onboarding.businessDaysPerMonth, ...over.signals },
  };
  return { ...s, onboarding: { ...o, applications: [changed] } };
}

/** Plays `ms` in one-second steps. */
function play(s: GameState, ms: number, p: Params): { state: GameState; events: SimEvent[] } {
  const events: SimEvent[] = [];
  let state = s;
  for (let left = ms; left > 0; left -= 1_000) {
    const r = tick(state, Math.min(1_000, left), p);
    state = r.state;
    events.push(...r.events);
  }
  return { state, events };
}

const FLAGGED_DECLINE: RuleSet = { rules: [{ conditions: [{ signal: 'directorCheck', comparison: 'eq', value: 'flagged' }], action: 'decline' }], fallback: { action: 'approve' } };

describe('hiring an underwriter (R47)', () => {
  it('offers 2 or 3 underwriters with skill, salary and capacity, and seats the hire at the applications station', () => {
    const s = unlockHiring(createInitialState(4, BASE), { day: 1, minute: 600 }, 'coreJobs', BASE).state;
    const slate = s.staff.candidates.filter((c) => c.role === 'underwriter');
    expect(slate.length).toBeGreaterThanOrEqual(2);
    expect(slate.length).toBeLessThanOrEqual(3);
    const role = BASE.staff.roles.underwriter;
    for (const c of slate) {
      expect(c.capacity).toBe(role.capacityBase + role.capacityPerSkill * (c.skill - 1));
      expect(Math.abs(c.salaryPence - (role.salaryBasePence + role.salaryPerSkillPence * (c.skill - 1)))).toBeLessThanOrEqual(BASE.staff.salaryNoisePence);
    }
    const hired = run(s, 'hire', { candidateId: slate[0].id });
    expect(rejection(hired)).toBeNull();
    const m = hired.state.staff.members[0];
    expect(m.role).toBe('underwriter');
    expect(stationOf(m, BASE)).toBe('applications');
    // Paid from cash on payday, as every hire is.
    expect(payLines(hired.state, BASE.staff.payPeriodDays, BASE).find((l) => l.staffId === m.id)?.amount).toBeGreaterThan(0);
  });
});

describe('the underwriter’s rule signals (R48)', () => {
  it('are the ones the applications panel shows, with an application’s values', () => {
    expect(STATION_SIGNALS.applications.map((s) => s.id)).toEqual(['businessType', 'riskCategory', 'monthsTrading', 'websiteCheck', 'directorCheck', 'expectedMonthlyVolume', 'averageTicket']);
    const s = waiting(2, { type: 'electronics', signals: { monthsTrading: 7, websiteCheck: 'concerns', directorCheck: 'clear' } });
    expect(applicationSignals(pendingApplications(s)[0], BASE)).toEqual({
      businessType: 'electronics',
      riskCategory: 'high',
      monthsTrading: 7,
      websiteCheck: 'concerns',
      directorCheck: 'clear',
      expectedMonthlyVolume: 1_512_000,
      averageTicket: 18_000,
    });
  });

  it('read as plain sentences', () => {
    const rule = { conditions: [{ signal: 'riskCategory', comparison: 'eq' as const, value: 'high' }, { signal: 'monthsTrading', comparison: 'lt' as const, value: 12 }], action: 'decline' as const };
    expect(ruleSentence(rule, 'applications', UI_FORMAT)).toBe('If the risk category is high and the months trading is less than 12 months, decline it.');
    expect(ruleSentence({ ...rule, action: 'approve' }, 'applications', UI_FORMAT)).toBe(
      'If the risk category is high and the months trading is less than 12 months, approve it with its type’s standard reserve.',
    );
  });

  it('decide by the first rule that matches, at the boundary of each comparison', () => {
    const set: RuleSet = {
      rules: [
        { conditions: [{ signal: 'monthsTrading', comparison: 'lt', value: 12 }], action: 'decline' },
        { conditions: [{ signal: 'expectedMonthlyVolume', comparison: 'ge', value: 1_000_000 }], action: 'escalate' },
      ],
      fallback: { action: 'approve' },
    };
    const values = (months: number, volume: number) => ({ ...applicationSignals(pendingApplications(waiting(2))[0], BASE), monthsTrading: months, expectedMonthlyVolume: volume });
    expect(evaluate(set, values(11, 0))).toEqual({ source: { kind: 'rule', index: 0 }, action: 'decline' });
    expect(evaluate(set, values(12, 1_000_000))).toEqual({ source: { kind: 'rule', index: 1 }, action: 'escalate' });
    expect(evaluate(set, values(12, 999_999))).toEqual({ source: { kind: 'fallback' }, action: 'approve' });
  });

  it('refuse a rule that tests another station’s signal or action', () => {
    const s = withStaff(waiting(2), underwriter());
    expect(rejection(run(s, 'setRules', { staffId: 'staff-1', rules: { rules: [{ conditions: [{ signal: 'riskScore', comparison: 'ge', value: 50 }], action: 'decline' }], fallback: { action: 'approve' } } }))).toBe(
      'rule 1, condition 1, tests a signal the applications station does not show',
    );
    expect(rejection(run(s, 'setRules', { staffId: 'staff-1', rules: { rules: [], fallback: { action: 'fight' } } }))).toBe('the fallback has an action the applications station does not offer');
    expect(rejection(run(s, 'setRules', { staffId: 'staff-1', rules: FLAGGED_DECLINE }))).toBeNull();
  });
});

describe('the underwriter works the applications queue (R47, R49, P6)', () => {
  it('approves by its rule with the type’s standard reserve, recording the rule, and the merchant starts the next business day', () => {
    const s = ruled(withStaff(waiting(2, { sound: true, signals: { directorCheck: 'clear' } }, EXACT), underwriter()), FLAGGED_DECLINE, EXACT);
    const out = play(s, 10_000, EXACT);
    const a = findApplication(out.state, 'app-1') as Application;
    expect(a).toMatchObject({ status: 'approved', decision: { by: 'staff-1', action: 'approve', reserve: BASE.reserves.starting[a.type], merchantId: 'm3' } });
    expect(out.state.merchants.find((m) => m.id === 'm3')).toMatchObject({ firstPaymentDay: 3, reserve: BASE.reserves.starting[a.type] });
    const d = out.state.work.decisions[0];
    expect(d).toMatchObject({ staffId: 'staff-1', station: 'applications', itemId: 'app-1', source: { kind: 'fallback' }, fallback: { action: 'approve' }, intended: 'approve', done: 'approve', mistake: null });
    expect(out.events).toContainEqual({ type: 'applicationApproved', applicationId: 'app-1', merchantId: 'm3', by: 'staff-1', firstPaymentDay: 3 });
  });

  it('declines by its rule, and a declined unsound applicant is no mistake', () => {
    const s = ruled(withStaff(waiting(2, { sound: false, signals: { directorCheck: 'flagged' } }, EXACT), underwriter()), FLAGGED_DECLINE, EXACT);
    const out = play(s, 10_000, EXACT);
    expect(findApplication(out.state, 'app-1')).toMatchObject({ status: 'declined', decision: { by: 'staff-1', action: 'decline' } });
    expect(out.state.merchants).toHaveLength(2);
    expect(out.state.work.decisions[0]).toMatchObject({ source: { kind: 'rule', index: 0 }, rule: FLAGGED_DECLINE.rules[0], intended: 'decline', done: 'decline', mistake: null });
    expect(out.state.incidents.items).toEqual([]);
  });

  it('records “your rule” when its rule approves an unsound applicant, and when it declines a sound one, with an incident for the margin forgone', () => {
    const approveAll: RuleSet = { rules: [], fallback: { action: 'approve' } };
    const bad = play(ruled(withStaff(waiting(2, { sound: false }, EXACT), underwriter()), approveAll, EXACT), 10_000, EXACT).state;
    expect(bad.work.decisions[0]).toMatchObject({ done: 'approve', mistake: 'yourRule' });
    const declineAll: RuleSet = { rules: [], fallback: { action: 'decline' } };
    const good = play(ruled(withStaff(waiting(2, { sound: true, type: 'electronics' }, EXACT), underwriter()), declineAll, EXACT), 10_000, EXACT);
    expect(good.state.work.decisions[0]).toMatchObject({ done: 'decline', mistake: 'yourRule' });
    expect(good.state.incidents.items).toHaveLength(1);
    expect(good.state.incidents.items[0]).toMatchObject({ staffId: 'staff-1', station: 'applications', mistake: 'yourRule', fallback: { action: 'decline' } });
    expect(good.state.incidents.items[0].costs).toEqual([
      { cause: 'soundDeclined', decisionId: 'dec-1', paymentId: null, chargebackId: null, settlementDay: null, day: 2, minute: good.state.work.decisions[0].minute, amount: 22_680, fromCash: null, postingIds: [] },
    ]);
  });

  it('values a sound applicant’s forgone month exactly: expected volume times its service charge less interchange and scheme fees, half up', () => {
    // Café: £819.00 × (1.50% − 0.90%) = £4.914 → £4.91.
    expect(monthlyMargin('cafe', BASE)).toBe(491);
    expect(monthlyMargin('electronics', BASE)).toBe(22_680);
    expect(monthlyMargin('subscriptions', BASE)).toBe(3_234);
    // £819.00 × 0.65% = £5.3235 → £5.32; × 0.75% = £6.1425 → £6.14.
    expect(monthlyMargin('cafe', { ...BASE, payments: { ...BASE.payments, interchangeAndSchemeBps: 85 } })).toBe(532);
    expect(monthlyMargin('cafe', { ...BASE, payments: { ...BASE.payments, interchangeAndSchemeBps: 75 } })).toBe(614);
  });

  it('slips at its rate: a rule’s approval becomes a decline, recorded as a slip', () => {
    const approveAll: RuleSet = { rules: [], fallback: { action: 'approve' } };
    const out = play(ruled(withStaff(waiting(2, { sound: true }, ALWAYS), underwriter()), approveAll, ALWAYS), 10_000, ALWAYS);
    expect(out.state.work.decisions[0]).toMatchObject({ intended: 'approve', done: 'decline', mistake: 'slip', errorBps: 10_000 });
    expect(out.state.incidents.items[0]).toMatchObject({ mistake: 'slip', station: 'applications' });
  });

  it('raises no incident when a slip turns an unsound applicant away: declining it cost nothing', () => {
    const approveAll: RuleSet = { rules: [], fallback: { action: 'approve' } };
    const out = play(ruled(withStaff(waiting(2, { sound: false }, ALWAYS), underwriter()), approveAll, ALWAYS), 10_000, ALWAYS);
    expect(out.state.work.decisions[0]).toMatchObject({ intended: 'approve', done: 'decline', mistake: 'slip' });
    expect(out.state.incidents.items).toEqual([]);
  });

  it('left to judgement, takes on the sound and turns away the unsound, except at its wrong-call rate', () => {
    for (const sound of [true, false]) {
      const right = play(withStaff(waiting(2, { sound }, EXACT), underwriter()), 10_000, EXACT).state.work.decisions[0];
      expect(right).toMatchObject({ intended: 'judgement', done: sound ? 'approve' : 'decline', mistake: null });
      const wrong = play(withStaff(waiting(2, { sound }, ALWAYS), underwriter()), 10_000, ALWAYS).state.work.decisions[0];
      expect(wrong).toMatchObject({ intended: 'judgement', done: sound ? 'decline' : 'approve', mistake: 'judgement' });
    }
    expect(APPLICATIONS_WORK.rightCall(waiting(2, { sound: true }), 'app-1', BASE)).toBe('approve');
    expect(APPLICATIONS_WORK.rightCall(waiting(2, { sound: false }), 'app-1', BASE)).toBe('decline');
  });

  it('escalates to the player, who has until the application is withdrawn; the underwriter leaves it be', () => {
    const escalateAll: RuleSet = { rules: [], fallback: { action: 'escalate' } };
    const out = play(ruled(withStaff(waiting(2, {}, EXACT), underwriter()), escalateAll, EXACT), 20_000, EXACT).state;
    expect(out.work.decisions).toHaveLength(1);
    expect(findApplication(out, 'app-1')?.status).toBe('pending');
    expect(openEscalations(out)).toEqual([expect.objectContaining({ station: 'applications', itemId: 'app-1', deadlineDay: 5, deadlineMinute: BASE.clock.cutoffMinute })]);
    expect(APPLICATIONS_WORK.queue(out, underwriter(), BASE)).toEqual([]);
    const decided = run(out, 'declineApplication', { applicationId: 'app-1' }, EXACT).state;
    expect(openEscalations(decided)).toEqual([]);
  });

  it('works no more than its capacity in a day', () => {
    // Four waiting at the open of day 2; capacity 2 works one by midday, two by the cutoff, and leaves two.
    let s = withStaff(waiting(2, {}, EXACT), underwriter({ capacity: 2 }));
    const o = s.onboarding!;
    const extra = [2, 3, 4].map((n) => ({ ...o.applications[0], id: `app-${n}`, name: `Applicant ${n}` }));
    s = { ...s, onboarding: { ...o, applications: [...o.applications, ...extra], nextId: 5 } };
    const half = play(s, DAY_MS / 2, EXACT).state;
    expect(half.work.decisions).toHaveLength(1);
    // The second comes at the cutoff, as the day's allowance reaches 2; then the day is over.
    const end = play(s, DAY_MS, EXACT).state;
    expect(end.clock).toEqual({ day: 3, msIntoDay: 0 });
    expect(end.work.decisions).toHaveLength(2);
    expect(end.work.decisions.map((d) => d.itemId)).toEqual(['app-1', 'app-2']);
    expect(pendingApplications(end).map((a) => a.id)).toEqual(['app-3', 'app-4']);
  });
});

describe('an underwriter as the first hire (R52)', () => {
  it('makes a costly mistake on their first application: a sound one declined, traced in an incident', () => {
    const s = withStaff(waiting(2, { sound: false }, BASE), underwriter());
    const started = startFirstMistake(s, s.staff.members[0]);
    const approveAll: RuleSet = { rules: [], fallback: { action: 'approve' } };
    const out = play(ruled(started, approveAll), 10_000, BASE);
    expect(findApplication(out.state, 'app-1')).toMatchObject({ status: 'declined', truth: { sound: true } });
    expect(out.state.work.decisions[0]).toMatchObject({ intended: 'approve', done: 'decline', mistake: 'slip' });
    expect(out.state.story.firstMistake).toMatchObject({ status: 'met', incidentDay: 2 });
    expect(out.events.some((e) => e.type === 'firstMistakeMet')).toBe(true);
  });
});

describe('the cost of an unsound merchant an underwriter approved by mistake (R53)', () => {
  const approveAll: RuleSet = { rules: [], fallback: { action: 'approve' } };
  const judge: RuleSet = { rules: [], fallback: { action: 'judgement' } };

  /** Day 2 with app-1 (sound as given) worked by staff-1's rules, then `days` more days with the player approving every payment. */
  function approvedAndPlayed(sound: boolean, rules: RuleSet, days: number, p: Params = EXACT) {
    // A hidden fraud rate high enough that its chargebacks arrive within the days played.
    const w = waiting(2, { sound }, p);
    const o = w.onboarding!;
    const risky = { ...w, onboarding: { ...o, applications: [{ ...o.applications[0], profile: { ...o.applications[0].profile, fraudBps: 3_000 } }] } };
    let s = play(ruled(withStaff(risky, underwriter()), rules, p), 10_000, p).state;
    const events: SimEvent[] = [];
    const until = s.clock.day + days;
    while (s.clock.day < until) {
      for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: p.id }, EXACT).state;
      if (s.settlement.lastRunDay !== s.clock.day && minuteOfDay(s.clock, EXACT.clock) >= 16 * 60) s = run(s, 'runSettlement', {}, EXACT).state;
      const r = play(s, 10_000, EXACT);
      s = r.state;
      events.push(...r.events);
    }
    return { state: s, events };
  }

  it('traces every chargeback on its payments to the approval, with the amount and fee and the cash they took', () => {
    const { state, events } = approvedAndPlayed(false, approveAll, 12);
    const approval = state.work.decisions[0];
    expect(approval).toMatchObject({ station: 'applications', itemId: 'app-1', done: 'approve', mistake: 'yourRule' });
    const merchantId = findApplication(state, 'app-1')!.decision!.merchantId!;
    const arrived = events.filter((e): e is Extract<SimEvent, { type: 'chargebackArrived' }> => e.type === 'chargebackArrived');
    const theirs = arrived.filter((e) => e.merchantId === merchantId);
    expect(theirs.length).toBeGreaterThan(1);
    const incidents = state.incidents.items;
    expect(incidents).toHaveLength(1);
    expect(incidents[0]).toMatchObject({ staffId: 'staff-1', station: 'applications', mistake: 'yourRule', source: { kind: 'fallback' }, fallback: { action: 'approve' } });
    // Only its own: a chargeback on another merchant is nobody's mistake here.
    expect(incidents[0].costs.map((c) => c.chargebackId)).toEqual(theirs.map((e) => e.chargebackId));
    const recovered = new Map(events.filter((e): e is Extract<SimEvent, { type: 'chargebackRecovered' }> => e.type === 'chargebackRecovered').map((e) => [e.chargebackId, e]));
    for (const [i, c] of incidents[0].costs.entries()) {
      const e = theirs[i];
      const posting = state.ledger.postings.find((p) => p.id === e.postingId)!;
      const r = recovered.get(e.chargebackId);
      expect(c).toEqual({
        cause: 'unsoundApproved',
        decisionId: approval.id,
        paymentId: e.paymentId,
        chargebackId: e.chargebackId,
        settlementDay: null,
        day: posting.day,
        minute: posting.minute,
        amount: e.amount + e.fee,
        fromCash: r === undefined ? e.amount + e.fee : r.fromCash,
        postingIds: r === undefined || r.postingId === null ? [e.postingId] : [e.postingId, r.postingId],
      });
    }
    // Lost money, on the board's “lost” line.
    expect(COST_KIND.unsoundApproved).toBe('lost');
  });

  it('raises none for a sound merchant, approved by rule or by a slip, or an unsound one turned away', () => {
    const sound = approvedAndPlayed(true, approveAll, 12);
    expect(sound.state.work.decisions[0]).toMatchObject({ done: 'approve', mistake: null });
    expect(sound.events.some((e) => e.type === 'chargebackArrived' && e.merchantId === findApplication(sound.state, 'app-1')!.decision!.merchantId)).toBe(true);
    expect(sound.state.incidents.items).toEqual([]);
    // A slip that approves a sound applicant its rule would decline is a mistake, but it cost nothing.
    const slipped = approvedAndPlayed(true, { rules: [], fallback: { action: 'decline' } }, 12, ALWAYS);
    expect(slipped.state.work.decisions[0]).toMatchObject({ intended: 'decline', done: 'approve', mistake: 'slip' });
    expect(slipped.events.some((e) => e.type === 'chargebackArrived' && e.merchantId === findApplication(slipped.state, 'app-1')!.decision!.merchantId)).toBe(true);
    // Later applicants the rule declines raise their own incidents; none traces a chargeback to app-1.
    expect(slipped.state.incidents.items.flatMap((i) => i.costs).filter((c) => c.cause === 'unsoundApproved')).toEqual([]);
    // Left to judgement with no wrong calls, the underwriter turns the unsound applicant away.
    expect(approvedAndPlayed(false, judge, 1).state.work.decisions[0]).toMatchObject({ done: 'decline', mistake: null });
  });

  it('describes the cost in the incident: which approval, which chargeback, and what it took', () => {
    const { state } = approvedAndPlayed(false, approveAll, 12);
    const cost = state.incidents.items[0].costs[0];
    const a = findApplication(state, 'app-1')!;
    const merchant = state.merchants.find((m) => m.id === a.decision!.merchantId)!;
    expect(costText(state, cost, EXACT)).toBe(
      `${cost.chargebackId} on ${cost.paymentId} at ${merchant.name}, the merchant approved from ${a.id} though it was not sound: ${formatMoney(cost.amount)}, the amount and the chargeback fee, left your cash on ${formatGameTime(cost.day, cost.minute)}.${cost.fromCash === cost.amount ? ' All of it is out of your cash so far.' : ` ${formatMoney(cost.fromCash!)} of it is out of your cash; the merchant’s funds covered the rest.`}`,
    );
  });
});

describe('a save keeps an application approved by mistake, so its merchant’s later chargebacks are still traced (R53, R73)', () => {
  const approveAll: RuleSet = { rules: [], fallback: { action: 'approve' } };
  /** Decided on day 2, then the clock moved past the fold horizon. */
  function compactedAfter(sound: boolean, p: Params) {
    const s = play(ruled(withStaff(waiting(2, { sound }, p), underwriter()), approveAll, p), 10_000, p).state;
    const keptDays = Math.max(p.disputes.windowDays, p.bank.collateralVolumeDays, p.bank.monitoringPeriodDays);
    const later = { ...s, clock: { ...s.clock, day: s.clock.day + keptDays + 3 } };
    return { decided: s.work.decisions[0], compacted: compactState(later, p) };
  }

  it('keeps the decision and its application when an unsound applicant was approved by mistake', () => {
    const { decided, compacted } = compactedAfter(false, EXACT);
    expect(decided).toMatchObject({ done: 'approve', mistake: 'yourRule' });
    expect(compacted.work.decisions.map((d) => d.id)).toEqual([decided.id]);
    expect(findApplication(compacted, 'app-1')).toMatchObject({ status: 'approved' });
  });

  it('folds an approval that was no mistake, and a mistaken decline that cost nothing', () => {
    const right = compactedAfter(true, EXACT);
    expect(right.decided).toMatchObject({ done: 'approve', mistake: null });
    expect(right.compacted.work.decisions).toEqual([]);
    expect(findApplication(right.compacted, 'app-1')).toBeUndefined();
    const slipped = compactedAfter(false, ALWAYS);
    expect(slipped.decided).toMatchObject({ done: 'decline', mistake: 'slip' });
    expect(slipped.compacted.work.decisions).toEqual([]);
    expect(findApplication(slipped.compacted, 'app-1')).toBeUndefined();
  });
});

describe('an underwriter in a game continued under a build with onboarding off (R81)', () => {
  const ruleSet: RuleSet = { rules: [{ conditions: [{ signal: 'monthsTrading', comparison: 'ge', value: 12 }], action: 'approve' }], fallback: { action: 'decline' } };

  it('moves to the authorisation queue, with their rules for applications dropped, so nobody is paid with no queue to work', () => {
    const analyst = member({ id: 'staff-2', role: 'paymentsAnalyst', skill: 2, capacity: 30, salaryPence: 100 });
    let s = ruled(withStaff(waiting(3), underwriter({ salaryPence: 5_000 }), analyst), ruleSet);
    s = { ...s, incidents: { ...s.incidents, benched: ['staff-1'] } };
    expect(s.work.rules.map((r) => r.staffId)).toEqual(['staff-1']);
    const off = setOnboardingEnabled(s, false, BASE);
    const moved = off.state.staff.members.find((m) => m.id === 'staff-1') as StaffMember;
    expect(moved).toEqual({ ...s.staff.members[0], role: 'paymentsAnalyst' });
    expect(stationOf(moved, BASE)).toBe('authorisation');
    expect(off.state.staff.members.find((m) => m.id === 'staff-2')).toEqual(analyst);
    expect(off.state.work.rules).toEqual([]);
    expect(off.state.incidents.benched).toEqual([]);
    expect(off.events).toContainEqual({ type: 'underwriterMoved', staffId: 'staff-1', role: 'paymentsAnalyst' });
    expect(off.events.filter((e) => e.type === 'underwriterMoved')).toHaveLength(1);
    // Still paid as before, now for a queue they can work.
    expect(off.state.staff.members.map((m) => m.salaryPence)).toEqual([5_000, 100]);
  });

  it('leaves everyone where they are when onboarding stays on, and changes nothing when it stays off with no underwriter', () => {
    const s = withStaff(waiting(3), underwriter());
    const on = setOnboardingEnabled(s, true, BASE);
    expect(on.state).toBe(s);
    const off = setOnboardingEnabled(s, false, BASE).state;
    const still = setOnboardingEnabled(off, false, BASE);
    expect(still.state).toBe(off);
    expect(still.events).toEqual([]);
  });

  it('moves an underwriter in a save that was already off: nobody stays on payroll with no queue (R47, R81)', () => {
    const analyst = member({ id: 'staff-2', role: 'paymentsAnalyst', skill: 2, capacity: 30, salaryPence: 100 });
    const off = setOnboardingEnabled(withStaff(waiting(3), analyst), false, BASE).state;
    expect(onboardingOf(off).enabled).toBe(false);
    const saved = ruled({ ...off, staff: { ...off.staff, members: [underwriter({ salaryPence: 5_000 }), analyst] } }, ruleSet);
    expect(saved.work.rules.map((r) => r.staffId)).toEqual(['staff-1']);
    const again = setOnboardingEnabled(saved, false, BASE);
    expect(again.state.staff.members.map((m) => m.role)).toEqual(['paymentsAnalyst', 'paymentsAnalyst']);
    expect(stationOf(again.state.staff.members[0], BASE)).toBe('authorisation');
    expect(again.state.work.rules).toEqual([]);
    expect(again.events).toEqual([{ type: 'underwriterMoved', staffId: 'staff-1', role: 'paymentsAnalyst' }]);
    expect(again.state.onboarding).toBe(saved.onboarding);
    // On payroll as before, now for a queue they can work; the analyst is untouched.
    expect(again.state.staff.members.map((m) => m.salaryPence)).toEqual([5_000, 100]);
    expect(again.state.staff.members[1]).toBe(analyst);
  });

  it('moves nobody else: a game with no underwriter keeps its staff and rules as they were', () => {
    const analyst = member({ id: 'staff-1', role: 'paymentsAnalyst', skill: 2, capacity: 30, salaryPence: 100 });
    const s = ruled(withStaff(waiting(3), analyst), { rules: [], fallback: { action: 'approve' } });
    const off = setOnboardingEnabled(s, false, BASE);
    expect(off.state.staff).toBe(s.staff);
    expect(off.state.work).toBe(s.work);
    expect(off.events.some((e) => e.type === 'underwriterMoved')).toBe(false);
  });
});
