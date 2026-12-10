// The work grows with the merchants (R44), and the applications panel (R42, R8). The station list
// shows each station's backlog, applications included, and a day's work against what one person can
// clear. Every merchant taken on adds its payments, until a day's work is more than one person can
// clear. The applications panel shows each waiting application's signals in words, and starts its
// reserve picker on the type's standard reserve.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { pendingApplications, type Application } from '../../src/sim/onboarding.ts';
import type { Merchant } from '../../src/sim/merchants.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { boardModel } from '../../src/ui/panels/board.ts';
import { DIRECTOR_TEXT, WEBSITE_TEXT, applicationRow, applicationsBacklogText, applicationsModel } from '../../src/ui/panels/applications.ts';
import { backlogTotal, beyondOnePerson, dailyWorkload, stationsBacklog, workloadText } from '../../src/ui/stations.ts';
import { member } from './bank.fixtures.ts';
import { steady, withoutBank } from './steady.ts';

const P = steady(withoutBank(PARAMS));
const DAY_MS = P.clock.realMsPerBusinessDay;
let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown, p: Params = P) => applyCommand(s, { id: `wk${++ids}`, type, payload } as Command, p).state;

const merchantLike = (s: GameState, over: Partial<Merchant>): Merchant => ({ ...s.merchants[0], ...over });

describe('the backlog at each station (R44)', () => {
  it('counts the applications waiting, and the Stations control adds them to the total', () => {
    const s = createInitialState(3, P);
    expect(stationsBacklog(s).applications).toBe(0);
    let day2 = tick(s, DAY_MS, P).state;
    expect(stationsBacklog(day2).applications).toBe(1);
    const before = backlogTotal(stationsBacklog(day2));
    day2 = run(day2, 'declineApplication', { applicationId: 'app-1' });
    expect(stationsBacklog(day2).applications).toBe(0);
    expect(backlogTotal(stationsBacklog(day2))).toBe(before - 1);
  });

  it('says how many wait and when the first is withdrawn', () => {
    const s = createInitialState(3, P);
    expect(applicationsBacklogText(s, P)).toBe('Nothing waiting.');
    const day4 = tick(tick(tick(s, DAY_MS, P).state, DAY_MS, P).state, DAY_MS, P).state;
    expect(applicationsBacklogText(day4, P)).toBe('2 waiting; first withdrawn Day 5 · 17:00.');
  });

  it('shows on the staff board for a staffed applications station', () => {
    let s = tick(createInitialState(3, P), DAY_MS, P).state;
    s = { ...s, staff: { ...s.staff, members: [member({ id: 'staff-1', role: 'underwriter', capacity: 1, hiredDay: 2 })] }, incidents: { ...s.incidents, benched: ['staff-1'] } };
    const row = boardModel(s, P)?.rows.find((r) => r.station === 'applications');
    expect(row).toMatchObject({ backlog: 1, backlogText: '1 waiting' });
  });
});

describe('a day’s work grows with the merchants taken on (R44)', () => {
  it('is the payments the trading merchants send on an average day, the batch, and what waits', () => {
    const s = createInitialState(3, P);
    // A café sends 6 a day and the electronics shop 4; the batch is one more.
    expect(dailyWorkload(s, P)).toBe(11);
    const withApp = tick(s, DAY_MS, P).state;
    expect(dailyWorkload(withApp, P)).toBe(11 + 1 + withApp.disputes.items.filter((c) => c.status === 'open').length);
  });

  it('counts a merchant starting tomorrow but not one starting later, nor one that has left or failed', () => {
    const s = createInitialState(3, P);
    const add = (over: Partial<Merchant>) => ({ ...s, merchants: [...s.merchants, merchantLike(s, { id: 'm9', type: 'subscriptions', ...over })] });
    expect(dailyWorkload(add({ firstPaymentDay: 2 }), P)).toBe(15);
    expect(dailyWorkload(add({ firstPaymentDay: 3 }), P)).toBe(11);
    expect(dailyWorkload(add({ firstPaymentDay: 1, status: 'left' }), P)).toBe(11);
    expect(dailyWorkload(add({ firstPaymentDay: 1, status: 'failed' }), P)).toBe(11);
  });

  it('is beyond one person once it is more than onePersonItemsPerDay, not at it', () => {
    const s = createInitialState(3, P);
    const at = (n: number): Params => ({ ...P, onboarding: { ...P.onboarding, onePersonItemsPerDay: n } });
    expect(beyondOnePerson(s, at(11))).toBe(false);
    expect(beyondOnePerson(s, at(10))).toBe(true);
    expect(workloadText(s, at(11))).toBe('A day’s work: about 11 items from 2 merchants; one person clears about 11.');
    expect(workloadText(s, at(10))).toBe('A day’s work: about 11 items from 2 merchants, more than the 10 or so one person can clear: hire help.');
    expect(workloadText(s, P)).toBe('A day’s work: about 11 items from 2 merchants; one person clears about 30.');
  });

  it('grows, in a game where the player approves every application, until one person cannot clear a day’s work', () => {
    let s = createInitialState(6, P);
    const arrivedOn = new Map<number, number>();
    const start = beyondOnePerson(s, P);
    let firstBeyond: number | null = null;
    while (s.clock.day <= 16) {
      for (const a of pendingApplications(s)) s = run(s, 'approveApplication', { applicationId: a.id, reserve: P.reserves.starting[a.type] });
      for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: p.id });
      for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id });
      if (s.clock.msIntoDay >= DAY_MS - 10_000 && s.settlement.lastRunDay !== s.clock.day) s = run(s, 'runSettlement', {});
      if (firstBeyond === null && beyondOnePerson(s, P)) firstBeyond = s.clock.day;
      s = tick(s, 5_000, P).state;
    }
    for (const p of s.payments.items) if (p.decision !== null) arrivedOn.set(p.decision.day, (arrivedOn.get(p.decision.day) ?? 0) + 1);
    expect(start).toBe(false);
    expect(firstBeyond).not.toBeNull();
    expect(s.merchants.filter((m) => m.status === 'active').length).toBe(P.onboarding.maxMerchants);
    // The payments that actually arrived: under one person's day at the start, over it by the end.
    expect(arrivedOn.get(1)).toBeLessThan(P.onboarding.onePersonItemsPerDay);
    expect(Math.max(...[13, 14, 15].map((d) => arrivedOn.get(d) ?? 0))).toBeGreaterThan(P.onboarding.onePersonItemsPerDay);
  });

  it('stays flat when the player declines every application', () => {
    let s = createInitialState(6, P);
    while (s.clock.day <= 10) {
      for (const a of pendingApplications(s)) s = run(s, 'declineApplication', { applicationId: a.id });
      s = tick(s, 10_000, P).state;
    }
    expect(s.merchants).toHaveLength(2);
    expect(dailyWorkload(s, P) - s.disputes.items.filter((c) => c.status === 'open').length).toBe(11);
  });
});

describe('the applications panel (R42)', () => {
  const app = (s: GameState, over: Partial<Omit<Application, 'signals'>> & { signals?: Partial<Application['signals']> } = {}): Application => {
    const a = pendingApplications(s)[0];
    return { ...a, ...over, signals: { ...a.signals, ...over.signals } };
  };

  it('shows each signal in words: type and risk, months trading, both checks, expected monthly volume and average ticket', () => {
    const s = tick(createInitialState(3, P), DAY_MS, P).state;
    const a = app(s, { type: 'electronics', name: 'Marlow Tech Outlet', signals: { monthsTrading: 1, websiteCheck: 'concerns', directorCheck: 'flagged', expectedMonthlyVolumePence: 1_512_000, averageTicketPence: 18_000 } });
    expect(applicationRow(s, a, P)).toEqual({
      applicationId: a.id,
      title: 'Marlow Tech Outlet, online electronics shop',
      fields: [
        { label: 'Business type', value: 'Online electronics shop, high risk' },
        { label: 'Months trading', value: 'Trading for 1 month' },
        { label: 'Website and stock check', value: 'Raised concerns: the website does not match the stock or the business described' },
        { label: 'Director check', value: 'Flagged: a director is linked to a failed or flagged business' },
        { label: 'Expected monthly volume', value: '£15,120.00' },
        { label: 'Average ticket', value: '£180.00' },
      ],
      status: `Withdrawn at Day ${a.expiresDay} · 17:00 unless you decide it first.`,
      choices: ['No reserve', 'Rolling 5.00%', 'Rolling 10.00%', 'Rolling 20.00%', 'Fixed, up to £250.00', 'Fixed, up to £1,000.00', 'Fixed, up to £5,000.00'],
      startChoice: 2,
    });
    expect(WEBSITE_TEXT.consistent).toBe('Consistent: the website matches the stock and the business described');
    expect(DIRECTOR_TEXT.clear).toBe('Clear');
    expect(applicationRow(s, app(s, { signals: { monthsTrading: 14 } }), P).fields[1].value).toBe('Trading for 14 months');
  });

  it('starts the reserve picker on each type’s standard reserve', () => {
    const s = tick(createInitialState(3, P), DAY_MS, P).state;
    expect(applicationRow(s, app(s, { type: 'cafe' }), P).startChoice).toBe(4);
    expect(applicationRow(s, app(s, { type: 'electronics' }), P).startChoice).toBe(2);
    expect(applicationRow(s, app(s, { type: 'subscriptions' }), P).startChoice).toBe(1);
  });

  it('lists only applications waiting, oldest first, and says who escalated one', () => {
    let s = tick(tick(tick(createInitialState(3, P), DAY_MS, P).state, DAY_MS, P).state, DAY_MS, P).state;
    expect(applicationsModel(s, P).map((r) => r.applicationId)).toEqual(['app-1', 'app-2']);
    s = {
      ...s,
      staff: { ...s.staff, members: [member({ id: 'staff-1', name: 'Ada Ashcombe', role: 'underwriter' })] },
      work: { ...s.work, escalations: [{ id: 'esc-1', decisionId: 'dec-1', staffId: 'staff-1', station: 'applications', itemId: 'app-2', day: 4, minute: 600, deadlineDay: 7, deadlineMinute: 1020 }] },
    };
    expect(applicationsModel(s, P)[1].status).toBe('Withdrawn at Day 7 · 17:00 unless you decide it first. Escalated to you by Ada Ashcombe (underwriter).');
    s = run(s, 'declineApplication', { applicationId: 'app-1' });
    expect(applicationsModel(s, P).map((r) => r.applicationId)).toEqual(['app-2']);
  });

  it('never shows the hidden truth or rates', () => {
    const s = tick(createInitialState(3, P), DAY_MS, P).state;
    const text = JSON.stringify(applicationsModel(s, P));
    for (const hidden of ['sound', 'unsound', 'fraudBps', 'failureBps', 'profile', 'truth']) expect(text).not.toContain(hidden);
  });
});
