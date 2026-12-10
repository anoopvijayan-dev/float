// Incidents and the feed as the player reads them (R53, R57): the incident panel's trace (decision,
// staff member, rule or slip, costs and postings) and its responses, the notice raised with a new
// incident, and the feed's entries for money staff moved: their mistakes, the payments they approved
// and the batches they ran. The DOM is driven in incidents.e2e.ts.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { moneyCauses } from '../../src/sim/explain.ts';
import type { StaffMember } from '../../src/sim/staff/hiring.ts';
import type { Incident } from '../../src/sim/staff/incidents.ts';
import type { RuleSet } from '../../src/sim/staff/rules.ts';
import { setRules } from '../../src/sim/staff/work.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { incidentsBacklogText } from '../../src/ui/desk.ts';
import { feedEntries } from '../../src/ui/feed.ts';
import { costText, incidentNoticeText, incidentRuleText, incidentsModel, mistakeText, totalText } from '../../src/ui/incident.ts';
import { member } from './bank.fixtures.ts';

const P = PARAMS;
const DAY_MS = P.clock.realMsPerBusinessDay;
const EXACT: Params = {
  ...P,
  work: { ...P.work, slipBaseBps: 0, slipPerSkillBps: 0, judgementBaseBps: 0, judgementPerSkillBps: 0, overloadSlipBps: 0 },
  merchants: { ...P.merchants, types: Object.fromEntries(Object.entries(P.merchants.types).map(([k, t]) => [k, { ...t, fraudBps: { minBps: 5_000, maxBps: 5_000 } }])) as Params['merchants']['types'] },
};
const NAME = 'Ada Ashcombe';
const analyst = (over: Partial<StaffMember> = {}) => member({ id: 'staff-1', capacity: 100, ...over });
const CROSS_BORDER_DECLINE: RuleSet = { rules: [{ conditions: [{ signal: 'crossBorder', comparison: 'eq', value: 'yes' }], action: 'decline' }], fallback: { action: 'approve' } };

let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown, p: Params = P) => applyCommand(s, { id: `fd${++ids}`, type, payload } as Command, p);

/** A payments analyst on CROSS_BORDER_DECLINE worked day 1, then had their queue taken back, and day 2 was played: a fraud they approved is charged back. */
function workedDay(seed = 1): GameState {
  let s = createInitialState(seed, EXACT);
  s = { ...s, staff: { ...s.staff, members: [analyst()] } };
  s = setRules(s, 'staff-1', CROSS_BORDER_DECLINE, { day: 1, minute: minuteOfDay(s.clock, EXACT.clock) }).state;
  for (let ms = 0; ms < DAY_MS - 1_000; ms += 1_000) s = tick(s, 1_000, EXACT).state;
  s = { ...s, incidents: { ...s.incidents, benched: ['staff-1'] } };
  while (s.disputes.items.length === 0) s = tick(s, 1_000, EXACT).state;
  return s;
}

describe('the incident panel (R53)', () => {
  it('traces each incident to its decision, staff member, rule or slip, costs and postings', () => {
    const s = workedDay();
    const model = incidentsModel(s, P);
    const charged = s.incidents.items.find((i) => i.costs[0].cause === 'chargedBack')!;
    const cb = s.disputes.items[0];
    const decision = s.work.decisions.find((d) => d.id === charged.costs[0].decisionId)!;
    const view = model.incidents.find((v) => v.id === charged.id)!;
    expect(view.open).toBe(true);
    expect(view.title).toBe(`${charged.id}: your rule at Authorisation queue, ${NAME} (payments analyst)${charged.costs.length > 1 ? ` (${charged.costs.length} costs)` : ''}`);
    expect(view.decision).toBe(`Decided by ${NAME} (payments analyst) at Day ${decision.day} · ${String(Math.floor(decision.minute / 60)).padStart(2, '0')}:${String(decision.minute % 60).padStart(2, '0')} under the fallback: “For any payment no rule matches, approve it.”`);
    expect(view.mistake).toBe('Your rule: the fallback: “For any payment no rule matches, approve it.” did what it said, and that cost money.');
    const merchant = s.merchants.find((m) => m.id === cb.merchantId)!.name;
    expect(view.costs[0].text).toBe(`${cb.paymentId} at ${merchant} was charged back (${cb.id}): £${((cb.amount + cb.fee) / 100).toFixed(2)}, the amount and the chargeback fee, left your cash on Day ${cb.arrivedDay} · 09:00. All of it is out of your cash so far.`);
    expect(view.costs[0].paymentId).toBe(cb.paymentId);
    expect(view.costs[0].postings).toHaveLength(1);
    expect(view.costs[0].postings[0].text).toMatch(new RegExp(`^Posting ${cb.debitPostingId}, Day ${cb.arrivedDay} · 09:00: Chargeback ${cb.id} on ${cb.paymentId}`));
    expect(view.costs[0].postings[0].lines).toEqual([`Chargeback losses: +£${(cb.amount / 100).toFixed(2)} debit`, 'Chargeback fees: +£20.00 debit', `Your cash: −£${((cb.amount + cb.fee) / 100).toFixed(2)} credit`]);
    // Every response is offered, each naming the member; moves list the other stations with a queue.
    expect(view.responses.map((r) => [r.response, r.label, r.station ?? null, r.disabled])).toEqual([
      ['editRule', `Edit ${NAME}’s rules`, null, null],
      ['coach', `Coach ${NAME} (£300.00, skill +1 in 2 business days)`, null, null],
      ['move', `Move ${NAME} to Disputes`, 'disputes', null],
      ['move', `Move ${NAME} to Settlement`, 'settlement', null],
      ['move', `Move ${NAME} to Merchant applications`, 'applications', null],
      ['takeBack', `Take Authorisation queue back from ${NAME}`, null, 'You already took it back.'],
      ['hire', 'Hire more help', null, null],
      ['letGo', `Let ${NAME} go`, null, null],
    ]);
    expect(view.closed).toBeNull();
    expect(model.benched).toEqual([{ staffId: 'staff-1', text: `You took back Authorisation queue from ${NAME}.` }]);
    const open = s.incidents.items.filter((i) => i.status === 'open').length;
    expect(model.summary).toBe(`${open} open incident${open === 1 ? '' : 's'}. Each traces a cost to the decision, the staff member, the rule or slip behind it and the postings. Respond to close it.`);
    expect(incidentsBacklogText(s)).toBe(`${open} open.`);
  });

  it('lists a closed incident after the open ones, with how it was closed and no responses', () => {
    const s = workedDay();
    const first = s.incidents.items[0];
    const closed = run(s, 'respondToIncident', { incidentId: first.id, response: 'hire' }).state;
    const model = incidentsModel(closed, P);
    const view = model.incidents.find((v) => v.id === first.id)!;
    expect(view.open).toBe(false);
    expect(view.responses).toEqual([]);
    expect(view.closed).toBe(`Closed on Day ${closed.clock.day} · ${String(Math.floor(minuteOfDay(closed.clock, P.clock) / 60)).padStart(2, '0')}:${String(minuteOfDay(closed.clock, P.clock) % 60).padStart(2, '0')}. You chose to hire more help.`);
    // All of the member's incidents closed: none open, and the summary says so.
    expect(model.summary).toBe('No open incidents.');
    expect(incidentsBacklogText(closed)).toBe('None open.');
    expect(incidentNoticeText(closed, P)).toBeNull();
    expect(incidentsModel(createInitialState(1, P), P).summary).toBe('No incidents. When a staff decision costs money, it is traced here with the rule or slip behind it.');
  });

  it('disables coaching at the top skill level, with why', () => {
    const s = workedDay();
    const top = { ...s, staff: { ...s.staff, members: s.staff.members.map((m) => ({ ...m, skill: P.staff.maxSkill })) } };
    const coach = incidentsModel(top, P).incidents[0].responses.find((r) => r.response === 'coach')!;
    expect(coach.disabled).toBe(`${NAME} is already at the top skill level`);
  });

  it('says why each kind is a mistake, and what each cost', () => {
    const base: Incident = { id: 'inc-1', staffId: 'staff-1', station: 'authorisation', mistake: 'slip', source: { kind: 'rule', index: 0 }, rule: CROSS_BORDER_DECLINE.rules[0], fallback: null, day: 2, minute: 600, costs: [], status: 'open', response: null };
    const decision = { id: 'dec-1', staffId: 'staff-1', station: 'authorisation', itemId: 'pay-1', day: 2, minute: 600, source: { kind: 'rule', index: 0 }, rule: null, fallback: null, intended: 'decline', done: 'approve', mistake: 'slip', errorBps: 800, queue: 3, capacity: 40 } as const;
    expect(incidentRuleText(base)).toBe('rule 1: “If card country differs from IP country is yes, decline it.”');
    expect(mistakeText(base, decision)).toBe('A slip: rule 1: “If card country differs from IP country is yes, decline it.” said to decline it; they approved it instead, at a 8.00% slip rate.');
    // Overloaded: the queue beyond the capacity is named.
    expect(mistakeText(base, { ...decision, queue: 41 })).toBe('A slip: rule 1: “If card country differs from IP country is yes, decline it.” said to decline it; they approved it instead, at a 8.00% slip rate with 41 items in a queue they can work 40 of a day.');
    expect(mistakeText(base, { ...decision, queue: 40 })).not.toContain('in a queue');
    const judged = { ...base, mistake: 'judgement' as const, source: { kind: 'fallback' as const }, rule: null, fallback: { action: 'judgement' as const } };
    expect(mistakeText(judged, { ...decision, intended: 'judgement', mistake: 'judgement', errorBps: 1_800 })).toBe(
      'Judgement: left to their judgement by the fallback: “For any payment no rule matches, use your judgement.”, they approved it, a wrong call (18.00% of their calls are wrong at their skill).',
    );
    expect(mistakeText({ ...base, source: null, rule: null }, undefined)).toBe('A slip: nobody worked it before its deadline, so it was lost by default.');
    expect(incidentRuleText({ ...base, source: null, rule: null })).toBeNull();
    const s = createInitialState(1, P);
    expect(costText(s, { cause: 'payoutsDelayed', decisionId: 'dec-1', paymentId: null, chargebackId: null, settlementDay: 4, day: 4, minute: 1020, amount: 12_345, fromCash: null, postingIds: [] }, P)).toBe(
      'Day 4’s batch was left unrun, so £123.45 of payouts are paid a business day late and each merchant lost 10 satisfaction points. No money has moved yet.',
    );
    const lost = { cause: 'deadlineMissed' as const, decisionId: null, paymentId: 'pay-x', chargebackId: 'cb-2', settlementDay: null, day: 5, minute: 1020, amount: 5_000, fromCash: 1_250, postingIds: [] };
    expect(costText(s, lost, P)).toBe('cb-2 on pay-x was lost by default: deadline missed. £50.00 lost. £12.50 of it is out of your cash; the merchant’s funds covered the rest.');
    expect(costText(s, { ...lost, cause: 'chargebackAccepted', fromCash: 5_000 }, P)).toBe('cb-2 on pay-x was accepted though the merchant’s evidence would likely have won it: £50.00 lost. All of it is out of your cash so far.');
    expect(totalText({ ...base, costs: [lost, { ...lost, cause: 'falseDecline', amount: 300, fromCash: null }, { ...lost, cause: 'payoutsDelayed', amount: 700, fromCash: null }] })).toBe(
      'Cost so far: £50.00 lost (£12.50 from your cash); £3.00 of margin forgone; £7.00 of payouts delayed.',
    );
    expect(totalText({ ...base, costs: [] })).toBe('Cost so far: nothing yet.');
  });

  it('raises a notice for the newest open incident, counting the others', () => {
    const s = workedDay();
    const open = s.incidents.items.filter((i) => i.status === 'open');
    const newest = open[open.length - 1];
    const text = incidentNoticeText(s, P)!;
    expect(text.startsWith(`${NAME} (payments analyst): ${newest.mistake === 'yourRule' ? 'your rule' : newest.mistake}. `)).toBe(true);
    expect(text.endsWith(open.length > 1 ? `(${open.length - 1} more open incident${open.length === 2 ? '' : 's'}.)` : '.')).toBe(true);
  });
});

describe('the feed lists money staff moved (R57)', () => {
  it('has an entry for every staff mistake that cost money, naming the staff member and the rule', () => {
    const s = workedDay();
    const causes = moneyCauses(s, P.clock);
    const mistakes = causes.filter((c) => c.kind === 'staffMistake');
    const costs = s.incidents.items.flatMap((i) => i.costs.map((_, n) => `${i.id}:${n + 1}`));
    expect(mistakes.map((c) => c.key).sort()).toEqual(costs.sort());
    const entries = feedEntries(s, P);
    const charged = s.incidents.items.find((i) => i.costs[0].cause === 'chargedBack')!;
    const entry = entries.find((e) => e.key === `${charged.id}:1`)!;
    expect(entry.title).toBe(`Staff mistake (your rule): ${NAME}, ${charged.id}`);
    expect(entry.text.endsWith(`${NAME} (payments analyst) made the decision under the fallback: “For any payment no rule matches, approve it.” Respond to ${charged.id} under Incidents.`)).toBe(true);
    expect(entry.paymentId).toBe(charged.costs[0].paymentId);
    const cb = s.disputes.items[0];
    expect(entry.accounts).toEqual([
      { account: 'Chargeback losses', amount: `+£${(cb.amount / 100).toFixed(2)} debit` },
      { account: 'Chargeback fees', amount: '+£20.00 debit' },
      { account: 'Your cash', amount: `−£${((cb.amount + cb.fee) / 100).toFixed(2)} credit` },
    ]);
    // A false decline moved no money: no accounts, but still an entry.
    const declined = entries.find((e) => e.key.startsWith('inc-') && e.accounts.length === 0);
    if (s.incidents.items.some((i) => i.costs.some((c) => c.cause === 'falseDecline'))) expect(declined).toBeDefined();
  });

  it('has one entry a day for each staff member’s approvals, with every capture’s posting summed by account', () => {
    const s = workedDay();
    const approved = s.payments.items.filter((p) => p.decision?.action === 'approve' && p.decision.by === 'staff-1');
    expect(approved.length).toBeGreaterThan(1);
    const causes = moneyCauses(s, P.clock).filter((c) => c.kind === 'staffApproved');
    expect(causes.map((c) => c.key)).toEqual(['staff-1:day-1:approved']);
    const cause = causes[0] as Extract<(typeof causes)[number], { kind: 'staffApproved' }>;
    expect(cause.paymentIds).toEqual(approved.map((p) => p.id));
    expect(cause.postings.map((p) => p.id)).toEqual(approved.map((p) => p.capturePostingId));
    const total = approved.reduce((n, p) => n + p.signals.amount, 0);
    expect(cause.total).toBe(total);
    const entry = feedEntries(s, P).find((e) => e.key === 'staff-1:day-1:approved')!;
    expect(entry.title).toBe(`Approved by ${NAME}: ${approved.length} payments, £${(total / 100).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`);
    expect(entry.accounts[0]).toEqual({ account: 'Owed by the card network', amount: `+£${(total / 100).toLocaleString('en-GB', { minimumFractionDigits: 2 })} debit` });
    expect(entry.accounts).toHaveLength(1 + new Set(approved.map((p) => p.merchantId)).size);
    // The player's own approvals are their choice: no such entry.
    let mine = createInitialState(1, P);
    while (mine.payments.items.length === 0) mine = tick(mine, 1_000, P).state;
    mine = run(mine, 'approvePayment', { paymentId: mine.payments.items[0].id }).state;
    expect(moneyCauses(mine, P.clock).some((c) => c.kind === 'staffApproved')).toBe(false);
  });

  it('has an entry for a batch a settlement analyst ran, and names them on its collateral top-up; a batch the player ran has none', () => {
    let s = createInitialState(1, P);
    for (let ms = 0; ms < DAY_MS / 2; ms += 1_000) {
      for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: p.id }).state;
      s = tick(s, 1_000, P).state;
    }
    s = { ...s, staff: { ...s.staff, members: [analyst({ role: 'settlementAnalyst', capacity: 1 })] } };
    for (let ms = 0; ms < DAY_MS / 2 - 1_000; ms += 1_000) s = tick(s, 1_000, EXACT).state;
    const batch = s.settlement.batches[0];
    expect(batch.by).toBe('staff-1');
    const cause = moneyCauses(s, P.clock).find((c) => c.kind === 'staffSettlement')!;
    expect(cause.key).toBe(`${batch.id}:run`);
    expect(cause.postings.map((p) => p.id)).toEqual(batch.merchants.map((l) => l.postingId).filter((x) => x !== null));
    const entries = feedEntries(s, P);
    const run1 = entries.find((e) => e.key === `${batch.id}:run`)!;
    expect(run1.title).toBe(`Settlement ${batch.id} run by ${NAME}`);
    expect(run1.text.startsWith(`${NAME} (settlement and reconciliation analyst) ran the Day 1 batch: ${batch.paymentIds.length} captures settled`)).toBe(true);
    const topUp = entries.find((e) => e.key === `${batch.id}:collateral`)!;
    expect(topUp.text.startsWith(`At settlement ${batch.id}, which ${NAME} ran: `)).toBe(true);
    // The player's own batch is theirs: no run entry, and its top-up says “you”.
    let mine = createInitialState(1, P);
    for (let ms = 0; ms < DAY_MS / 2; ms += 1_000) {
      for (const p of mine.payments.items.filter((x) => x.status === 'pending')) mine = run(mine, 'approvePayment', { paymentId: p.id }).state;
      mine = tick(mine, 1_000, P).state;
    }
    mine = run(mine, 'runSettlement', {}).state;
    expect(moneyCauses(mine, P.clock).some((c) => c.kind === 'staffSettlement')).toBe(false);
    expect(feedEntries(mine, P).find((e) => e.key.endsWith(':collateral'))!.text.startsWith('At settlement batch-1, which you ran: ')).toBe(true);
  });
});
