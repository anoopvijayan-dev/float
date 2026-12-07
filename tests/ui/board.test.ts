// The staff board (R55): for each staffed station, its backlog, the items worked today, the
// decisions by rule, the money lost by mistake kind and the open incidents; offered only while at
// least one station is staffed. The same model draws the 2D panel and the board on the garage wall.
// States are built by hand so every figure has an exact expected value; the DOM is driven in
// board.e2e.ts.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import type { Payment } from '../../src/sim/payments.ts';
import type { StaffMember } from '../../src/sim/staff/hiring.ts';
import type { Incident, IncidentCost } from '../../src/sim/staff/incidents.ts';
import type { Rule } from '../../src/sim/staff/rules.ts';
import type { StaffDecision } from '../../src/sim/staff/work.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { boardModel, boardRowLines } from '../../src/ui/panels/board.ts';
import { BOARD_SPOT, WALL_ROWS_MAX, wallLines } from '../../src/view3d/board.ts';
import { PLACEMENTS, ROOM } from '../../src/view3d/stations.ts';
import { seatFor } from '../../src/view3d/staff.ts';
import { member } from '../sim/bank.fixtures.ts';

const P = PARAMS;
const ADA = member({ id: 'staff-1', name: 'Ada Ashcombe', role: 'paymentsAnalyst' });
const BEN = member({ id: 'staff-2', name: 'Ben Brightwell', role: 'disputesAnalyst' });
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

const lostCost = (amount: number, fromCash: number): IncidentCost => ({ cause: 'chargedBack', decisionId: null, paymentId: null, chargebackId: null, settlementDay: null, day: 1, minute: 600, amount, fromCash, postingIds: [] });
const forgoneCost = (amount: number): IncidentCost => ({ cause: 'falseDecline', decisionId: null, paymentId: null, chargebackId: null, settlementDay: null, day: 1, minute: 600, amount, fromCash: null, postingIds: [] });

function incident(over: Partial<Incident>): Incident {
  return { id: 'inc-1', staffId: 'staff-1', station: 'authorisation', mistake: 'slip', source: null, rule: null, fallback: null, day: 1, minute: 600, costs: [], status: 'open', response: null, ...over } as Incident;
}

const withDecisions = (s: GameState, decisions: StaffDecision[]): GameState => ({ ...s, work: { ...s.work, decisions } });
const withIncidents = (s: GameState, items: Incident[]): GameState => ({ ...s, incidents: { ...s.incidents, items } });
const atDay = (s: GameState, day: number): GameState => ({ ...s, clock: { ...s.clock, day } });
const pending = (s: GameState, count: number): GameState => {
  const template = s.payments.items[0] as Payment | undefined;
  const items = Array.from({ length: count }, (_, i) => ({ ...(template ?? ({} as Payment)), id: `pay-q${i}`, status: 'pending' as const }));
  return { ...s, payments: { ...s.payments, items } };
};

describe('when the board is offered (R55)', () => {
  it('is not offered while no station is staffed', () => {
    expect(boardModel(base(), P)).toBeNull();
  });

  it('is offered once one station is staffed, with a row for that station only', () => {
    const model = boardModel(withStaff(base(), ADA), P);
    expect(model?.rows.map((r) => r.station)).toEqual(['authorisation']);
    expect(model?.rows[0].name).toBe('Authorisation queue');
    expect(model?.rows[0].staff).toBe('Ada Ashcombe (payments analyst)');
  });

  it('lists each staffed station once, in the stations’ order, whoever was hired first', () => {
    const ada2 = member({ id: 'staff-3', name: 'Cal Carrow', role: 'paymentsAnalyst' });
    const model = boardModel(withStaff(base(), BEN, ADA, ada2), P);
    expect(model?.rows.map((r) => r.station)).toEqual(['authorisation', 'disputes']);
    expect(model?.rows[0].staff).toBe('Ada Ashcombe (payments analyst), Cal Carrow (payments analyst)');
  });

  it('says when a member’s queue was taken back', () => {
    const s = withStaff(base(), ADA);
    const model = boardModel({ ...s, incidents: { ...s.incidents, benched: ['staff-1'] } }, P);
    expect(model?.rows[0].staff).toBe('Ada Ashcombe (payments analyst), queue taken back');
  });
});

describe('backlog (R55)', () => {
  it('counts the authorisation queue’s waiting payments, pending and held', () => {
    let s = pending(withStaff(base(), ADA), 3);
    s = { ...s, payments: { ...s.payments, items: [...s.payments.items, { ...s.payments.items[0], id: 'pay-h', status: 'held' }, { ...s.payments.items[0], id: 'pay-c', status: 'captured' }] } };
    const row = boardModel(s, P)!.rows[0];
    expect(row.backlog).toBe(4);
    expect(row.backlogText).toBe('4 waiting');
  });

  it('says nothing waits with an empty queue, and one with one', () => {
    expect(boardModel(pending(withStaff(base(), ADA), 0), P)!.rows[0].backlogText).toBe('nothing waiting');
    expect(boardModel(pending(withStaff(base(), ADA), 1), P)!.rows[0].backlogText).toBe('1 waiting');
  });

  it('counts the settlement batch as waiting until it has run today', () => {
    const setter = member({ id: 'staff-4', name: 'Dee Dunmore', role: 'settlementAnalyst' });
    let s = withStaff(atDay(base(), 3), setter);
    s = { ...s, settlement: { ...s.settlement, lastRunDay: 2 } };
    expect(boardModel(s, P)!.rows[0].backlog).toBe(1);
    expect(boardModel(s, P)!.rows[0].backlogText).toMatch(/^today’s batch not run/);
    s = { ...s, settlement: { ...s.settlement, lastRunDay: 3 } };
    expect(boardModel(s, P)!.rows[0].backlog).toBe(0);
    expect(boardModel(s, P)!.rows[0].backlogText).toMatch(/^today’s batch run/);
  });
});

describe('items worked today (R55)', () => {
  it('counts the decisions made at the station today, not yesterday’s and not other stations’', () => {
    let s = atDay(withStaff(base(), ADA, BEN), 2);
    s = withDecisions(s, [
      decision({ day: 1 }),
      decision({ day: 2 }),
      decision({ day: 2, done: 'escalate', intended: 'escalate' }),
      decision({ day: 2, staffId: 'staff-2', station: 'disputes', intended: 'fight', done: 'fight' }),
      decision({ day: 3 }),
    ]);
    const [auth, disputes] = boardModel(s, P)!.rows;
    expect(auth.workedToday).toBe(2);
    expect(disputes.workedToday).toBe(1);
  });
});

describe('decisions by rule (R55)', () => {
  it('tallies each rule and the fallback, per staff member, with how many were mistakes', () => {
    let s = withStaff(base(), ADA);
    s = withDecisions(s, [
      decision({ source: { kind: 'fallback' }, fallback: { action: 'approve' } }),
      decision({ source: { kind: 'rule', index: 0 }, rule: CROSS_BORDER, fallback: null, intended: 'decline', done: 'decline', mistake: 'yourRule' }),
      decision({ source: { kind: 'rule', index: 0 }, rule: CROSS_BORDER, fallback: null, intended: 'decline', done: 'approve', mistake: 'slip' }),
      decision({ source: { kind: 'rule', index: 0 }, rule: CROSS_BORDER, fallback: null, intended: 'decline', done: 'decline' }),
      decision({ source: { kind: 'fallback' }, fallback: { action: 'approve' }, mistake: null }),
    ]);
    const row = boardModel(s, P)!.rows[0];
    expect(row.byRule).toEqual([
      { short: 'Rule 1', label: 'Ada Ashcombe, rule 1: “If card country differs from IP country is yes, decline it.”', decisions: 3, mistakes: 2 },
      { short: 'Fallback', label: 'Ada Ashcombe, the fallback: “For any payment no rule matches, approve it.”', decisions: 2, mistakes: 0 },
    ]);
  });

  it('keeps a rule’s decisions apart from those made after it was edited', () => {
    const edited: Rule = { ...CROSS_BORDER, action: 'approve' };
    let s = withStaff(base(), ADA);
    s = withDecisions(s, [
      decision({ source: { kind: 'rule', index: 0 }, rule: CROSS_BORDER, fallback: null }),
      decision({ source: { kind: 'rule', index: 0 }, rule: edited, fallback: null }),
    ]);
    expect(boardModel(s, P)!.rows[0].byRule.map((r) => r.decisions)).toEqual([1, 1]);
  });

  it('counts “use your judgement” and “escalate to me” fallbacks under their own sentences', () => {
    let s = withStaff(base(), ADA);
    s = withDecisions(s, [
      decision({ fallback: { action: 'judgement' }, intended: 'judgement', mistake: 'judgement', done: 'decline' }),
      decision({ fallback: { action: 'escalate' }, intended: 'escalate', done: 'escalate' }),
    ]);
    expect(boardModel(s, P)!.rows[0].byRule).toEqual([
      { short: 'Fallback', label: 'Ada Ashcombe, the fallback: “For any payment no rule matches, use your judgement.”', decisions: 1, mistakes: 1 },
      { short: 'Fallback', label: 'Ada Ashcombe, the fallback: “For any payment no rule matches, escalate it to me.”', decisions: 1, mistakes: 0 },
    ]);
  });

  it('lists rules in their order before the fallback, and each staff member in hiring order', () => {
    const cal = member({ id: 'staff-3', name: 'Cal Carrow', role: 'paymentsAnalyst' });
    const second: Rule = { conditions: [{ signal: 'crossBorder', comparison: 'eq', value: 'no' }], action: 'approve' };
    let s = withStaff(base(), ADA, cal);
    s = withDecisions(s, [
      decision({ staffId: 'staff-3' }),
      decision({ source: { kind: 'fallback' } }),
      decision({ source: { kind: 'rule', index: 1 }, rule: second, fallback: null }),
      decision({ source: { kind: 'rule', index: 0 }, rule: CROSS_BORDER, fallback: null }),
    ]);
    const labels = boardModel(s, P)!.rows[0].byRule.map((r) => r.label.replace(/: “.*$/, ''));
    expect(labels).toEqual(['Ada Ashcombe, rule 1', 'Ada Ashcombe, rule 2', 'Ada Ashcombe, the fallback', 'Cal Carrow, the fallback']);
  });

  it('keeps the decisions of someone let go, under their name', () => {
    let s = withStaff(base(), ADA);
    const gone = member({ id: 'staff-9', name: 'Gil Gorse', role: 'paymentsAnalyst' });
    s = { ...s, staff: { ...s.staff, former: [gone] } };
    s = withDecisions(s, [decision({ staffId: 'staff-9' })]);
    expect(boardModel(s, P)!.rows[0].byRule[0].label).toBe('Gil Gorse, the fallback: “For any payment no rule matches, approve it.”');
  });
});

describe('money lost by mistake kind (R55)', () => {
  it('sums each kind’s money lost at the station, with what came from cash, open and closed incidents alike', () => {
    let s = withStaff(base(), ADA, BEN);
    s = withIncidents(s, [
      incident({ id: 'inc-1', mistake: 'yourRule', costs: [lostCost(12_345, 10_000), lostCost(55, 55)], status: 'closed' }),
      incident({ id: 'inc-2', mistake: 'slip', costs: [lostCost(1_000, 0)] }),
      incident({ id: 'inc-3', mistake: 'yourRule', costs: [lostCost(100, 100)] }),
      incident({ id: 'inc-4', mistake: 'judgement', costs: [forgoneCost(250)] }),
      incident({ id: 'inc-5', staffId: 'staff-2', station: 'disputes', mistake: 'slip', costs: [lostCost(7_000, 7_000)] }),
    ]);
    const [auth, disputes] = boardModel(s, P)!.rows;
    expect(auth.losses).toEqual([
      { kind: 'yourRule', name: 'your rule', lost: 12_500, fromCash: 10_155, forgone: 0 },
      { kind: 'slip', name: 'slip', lost: 1_000, fromCash: 0, forgone: 0 },
      { kind: 'judgement', name: 'judgement', lost: 0, fromCash: 0, forgone: 250 },
    ]);
    expect(disputes.losses.map((l) => l.lost)).toEqual([0, 7_000, 0]);
  });
});

describe('open incidents (R55)', () => {
  it('lists the station’s open incidents, newest first, leaving out closed ones and other stations’', () => {
    let s = withStaff(base(), ADA, BEN);
    s = withIncidents(s, [
      incident({ id: 'inc-1' }),
      incident({ id: 'inc-2', status: 'closed' }),
      incident({ id: 'inc-3', staffId: 'staff-2', station: 'disputes' }),
      incident({ id: 'inc-4' }),
    ]);
    const [auth, disputes] = boardModel(s, P)!.rows;
    expect(auth.openIncidents).toEqual(['inc-4', 'inc-1']);
    expect(disputes.openIncidents).toEqual(['inc-3']);
  });
});

describe('the board as text (R55)', () => {
  it('reads each row as plain sentences, money in pounds and pence', () => {
    let s = pending(withStaff(atDay(base(), 2), ADA), 2);
    s = withDecisions(s, [decision({ day: 2, mistake: 'yourRule' })]);
    s = withIncidents(s, [incident({ id: 'inc-1', mistake: 'yourRule', costs: [lostCost(124_000, 100_000)] }), incident({ id: 'inc-2', mistake: 'judgement', costs: [forgoneCost(250)] })]);
    expect(boardRowLines(boardModel(s, P)!.rows[0])).toEqual([
      'Staffed by Ada Ashcombe (payments analyst).',
      'Backlog: 2 waiting.',
      'Worked today: 1 item.',
      'Decisions by rule: Ada Ashcombe, the fallback: “For any payment no rule matches, approve it.”: 1 decision, 1 mistake.',
      'Money lost by mistake kind: your rule £1,240.00 (£1,000.00 from your cash); slip £0.00; judgement £0.00 (£2.50 of margin forgone).',
      'Open incidents: 2 (inc-2, inc-1).',
    ]);
  });

  it('says when nothing has been decided or is open yet', () => {
    expect(boardRowLines(boardModel(pending(withStaff(base(), ADA), 0), P)!.rows[0])).toEqual([
      'Staffed by Ada Ashcombe (payments analyst).',
      'Backlog: nothing waiting.',
      'Worked today: 0 items.',
      'Decisions by rule: none yet.',
      'Money lost by mistake kind: your rule £0.00; slip £0.00; judgement £0.00.',
      'Open incidents: none.',
    ]);
  });
});

describe('the board on the garage wall (R55)', () => {
  it('draws nothing while no station is staffed', () => {
    expect(wallLines(null)).toEqual([]);
  });

  it('shows each staffed station’s five figures in short lines', () => {
    let s = pending(withStaff(atDay(base(), 2), ADA), 2);
    s = withDecisions(s, [decision({ day: 2 }), decision({ day: 2, source: { kind: 'rule', index: 0 }, rule: CROSS_BORDER, fallback: null, mistake: 'yourRule' })]);
    s = withIncidents(s, [incident({ id: 'inc-1', mistake: 'yourRule', costs: [lostCost(124_000, 100_000)] })]);
    expect(wallLines(boardModel(s, P))).toEqual([
      { text: 'Authorisation queue', heading: true },
      { text: 'Backlog 2 · worked today 2 · open incidents 1', heading: false },
      { text: 'Rule 1: 1 (1 mistake) · fallback: 1', heading: false },
      { text: 'Lost: your rule £1,240.00 · slip £0.00 · judgement £0.00', heading: false },
    ]);
  });

  it('keeps to the rows that fit the wall', () => {
    const all = [ADA, BEN, member({ id: 'staff-4', role: 'settlementAnalyst' }), member({ id: 'staff-5', role: 'underwriter' })];
    const lines = wallLines(boardModel(withStaff(base(), ...all), P));
    expect(lines.filter((l) => l.heading)).toHaveLength(Math.min(4, WALL_ROWS_MAX));
  });

  it('hangs on a wall inside the room, clear of every station’s screen and every first staff desk', () => {
    const { x, y, z, width, height } = BOARD_SPOT;
    // On the right-hand wall.
    expect(x).toBe(ROOM.maxX);
    expect(z + width / 2).toBeLessThan(ROOM.maxZ);
    expect(y - height / 2).toBeGreaterThan(1.2);
    expect(y + height / 2).toBeLessThan(ROOM.height);
    for (const p of PLACEMENTS) {
      const sameWall = Math.abs(p.target.x - x) < 0.5;
      if (sameWall) expect(Math.abs(p.target.z - z), p.id).toBeGreaterThan(width / 2 + 0.5);
    }
    const seat = seatFor('settlement', 0);
    expect(Math.abs(seat.z - z)).toBeGreaterThan(width / 2);
  });
});
