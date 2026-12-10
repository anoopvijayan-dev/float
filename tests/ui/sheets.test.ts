// The Stations control in the compact 3D layout (R86) shows the total of the backlogs the station
// list shows: payments waiting in the authorisation queue, chargebacks to answer, today's settlement
// batch while it is due, and open incidents. Escalated items are already in those queues, so they
// are not counted twice. Each count is tested on both sides of its condition.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { visualViewportInset } from '../../src/ui/layout.ts';
import { backlogTotal, stationsBacklog, stationsCountText } from '../../src/ui/stations.ts';

const start = createInitialState(3, PARAMS);

const payment = (id: string, status: string, capture: string | null = null) => ({ id, status, capturePostingId: capture }) as unknown as GameState['payments']['items'][number];
const chargeback = (id: string, status: string) => ({ id, status }) as unknown as GameState['disputes']['items'][number];
const incident = (id: string, status: string) => ({ id, status }) as unknown as GameState['incidents']['items'][number];

function withItems(parts: {
  payments?: GameState['payments']['items'];
  disputes?: GameState['disputes']['items'];
  incidents?: GameState['incidents']['items'];
  lastRunDay?: number | null;
  batches?: GameState['settlement']['batches'];
}): GameState {
  return {
    ...start,
    payments: { ...start.payments, items: parts.payments ?? [] },
    disputes: { ...start.disputes, items: parts.disputes ?? [] },
    incidents: { ...start.incidents, items: parts.incidents ?? [] },
    settlement: { ...start.settlement, lastRunDay: parts.lastRunDay ?? null, batches: parts.batches ?? [] },
  } as GameState;
}

describe('stationsBacklog (R86)', () => {
  it('is nothing at all in a new game', () => {
    expect(stationsBacklog(withItems({}))).toEqual({ authorisation: 0, disputes: 0, settlement: 0, applications: 0, incidents: 0 });
  });

  it('counts pending and held payments, and not decided ones', () => {
    const s = withItems({ payments: [payment('a', 'pending'), payment('b', 'held'), payment('c', 'captured', 'p1'), payment('d', 'declined'), payment('e', 'pending')] });
    expect(stationsBacklog(s).authorisation).toBe(3);
  });

  it('counts open chargebacks only', () => {
    const s = withItems({ disputes: [chargeback('cb-1', 'open'), chargeback('cb-2', 'fighting'), chargeback('cb-3', 'open'), chargeback('cb-4', 'lost')] });
    expect(stationsBacklog(s).disputes).toBe(2);
  });

  it('counts open incidents only', () => {
    const s = withItems({ incidents: [incident('i1', 'open'), incident('i2', 'closed'), incident('i3', 'open')] });
    expect(stationsBacklog(s).incidents).toBe(2);
  });

  it('counts the settlement batch as one while it is due: not run today, with captures waiting', () => {
    const day = start.clock.day;
    const captured = [payment('a', 'captured', 'p1'), payment('b', 'captured', 'p2')];
    // Not run today and captures wait: one batch to run, however many captures.
    expect(stationsBacklog(withItems({ payments: captured })).settlement).toBe(1);
    expect(stationsBacklog(withItems({ payments: captured, lastRunDay: day - 1 })).settlement).toBe(1);
    // Run today: nothing due, even with captures for the next batch.
    expect(stationsBacklog(withItems({ payments: captured, lastRunDay: day })).settlement).toBe(0);
    // Not run, but nothing waiting: nothing due.
    expect(stationsBacklog(withItems({ payments: [payment('c', 'pending')] })).settlement).toBe(0);
    // Every capture already in a batch: nothing waiting, so nothing due.
    const batched = [{ id: 'b1', paymentIds: ['a', 'b'] }] as unknown as GameState['settlement']['batches'];
    expect(stationsBacklog(withItems({ payments: captured, batches: batched })).settlement).toBe(0);
  });

  it('counts the batch as due when it was handed back with no captures waiting, as the escalations line shows it', () => {
    const day = start.clock.day;
    const escalation = (itemDay: number) => ({ id: 'esc-1', decisionId: 'd', staffId: 'staff-1', station: 'settlement', itemId: `settlement-day-${itemDay}`, day, minute: 600, deadlineDay: day, deadlineMinute: 1020 });
    const handedBack = (lastRunDay: number | null, itemDay = day) => ({ ...withItems({ lastRunDay }), work: { ...start.work, escalations: [escalation(itemDay)] } }) as unknown as GameState;
    expect(stationsBacklog(handedBack(null)).settlement).toBe(1);
    // Run today, or yesterday's batch: nothing due.
    expect(stationsBacklog(handedBack(day)).settlement).toBe(0);
    expect(stationsBacklog(handedBack(null, day - 1)).settlement).toBe(0);
  });
});

describe('backlogTotal and stationsCountText (R86)', () => {
  it('adds every station’s backlog', () => {
    expect(backlogTotal({ authorisation: 0, disputes: 0, settlement: 0, applications: 0, incidents: 0 })).toBe(0);
    expect(backlogTotal({ authorisation: 5, disputes: 0, settlement: 0, applications: 0, incidents: 0 })).toBe(5);
    expect(backlogTotal({ authorisation: 0, disputes: 3, settlement: 0, applications: 0, incidents: 0 })).toBe(3);
    expect(backlogTotal({ authorisation: 0, disputes: 0, settlement: 1, applications: 0, incidents: 0 })).toBe(1);
    expect(backlogTotal({ authorisation: 0, disputes: 0, settlement: 0, applications: 0, incidents: 2 })).toBe(2);
    expect(backlogTotal({ authorisation: 0, disputes: 0, settlement: 0, applications: 4, incidents: 0 })).toBe(4);
    expect(backlogTotal({ authorisation: 7, disputes: 3, settlement: 1, applications: 0, incidents: 2 })).toBe(13);
    expect(backlogTotal({ authorisation: 7, disputes: 3, settlement: 1, applications: 2, incidents: 2 })).toBe(15);
  });

  it('says how many wait, in words', () => {
    expect(stationsCountText(0)).toBe('0 waiting');
    expect(stationsCountText(1)).toBe('1 waiting');
    expect(stationsCountText(1500)).toBe('1,500 waiting');
  });
});

describe('visualViewportInset (R85)', () => {
  it('is how much of the layout viewport’s bottom the visual viewport leaves out, never negative', () => {
    // The whole viewport visible.
    expect(visualViewportInset(664, 0, 664)).toBe(0);
    // A toolbar or keyboard covering the bottom 120 px.
    expect(visualViewportInset(664, 0, 544)).toBe(120);
    // Scrolled down inside a zoomed visual viewport: what lies below its bottom edge.
    expect(visualViewportInset(664, 100, 500)).toBe(64);
    expect(visualViewportInset(664, 100, 563)).toBe(1);
    expect(visualViewportInset(664, 100, 564)).toBe(0);
    // A visual viewport reported a touch taller than the layout one does not push the strip down.
    expect(visualViewportInset(664, 0, 665)).toBe(0);
    expect(visualViewportInset(664, 0.4, 600)).toBe(64);
  });
});
