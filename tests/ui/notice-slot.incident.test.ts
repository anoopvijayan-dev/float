// A further cost joined to an incident already open (R53, R57, R86). The incident notice raises a staff
// mistake only with a new incident, so the event feed entry for a later cost (`<incident>:2`) must be
// raised in the notice slot by the feed's item, while the first cost stays left to the incident notice.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { noteIncidents } from '../../src/sim/staff/incidents.ts';
import type { StaffDecision } from '../../src/sim/staff/work.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { feedEntries } from '../../src/ui/feed.ts';
import { feedNoticeView } from '../../src/ui/notice.ts';
import { member } from '../sim/bank.fixtures.ts';

const P = PARAMS;

const skip = (n: number, day: number): StaffDecision => ({
  id: `dec-${n}`,
  staffId: 'staff-1',
  station: 'settlement',
  itemId: `settlement-day-${day}`,
  day,
  minute: 960,
  source: { kind: 'fallback' },
  rule: null,
  fallback: { action: 'run' },
  intended: 'run',
  done: 'skip',
  mistake: 'slip',
  errorBps: 800,
  queue: 1,
  capacity: 1,
});
const delayed = (day: number, total: number) => ({ type: 'payoutsDelayed', day, earliestPayoutDay: day + 2, merchants: [], total });

function start(): GameState {
  const s = createInitialState(1, P);
  const staffed = { ...s, staff: { ...s.staff, members: [member({ id: 'staff-1', role: 'settlementAnalyst', skill: 3, capacity: 100, salaryPence: 60_000 })] } };
  return { ...staffed, work: { ...staffed.work, decisions: [skip(1, 1), skip(2, 2), skip(3, 3)] } };
}

const keysOf = (s: GameState) => new Set(feedEntries(s, P).map((e) => e.key));
const mistakes = (s: GameState) => feedEntries(s, P).filter((e) => e.kind === 'staffMistake').map((e) => e.key);

describe('a further cost joined to an open incident reaches the notice slot (R86)', () => {
  it('leaves the first cost to the incident notice and raises the second as the feed item', () => {
    const before = start();
    const one = noteIncidents(before, [delayed(1, 1_000)], P);
    expect(one.events.map((e) => e.type)).toEqual(['incidentRaised']);
    expect(mistakes(one.state)).toEqual(['inc-1:1']);
    // The new incident is the incident notice's to raise: the feed's item does not raise it again.
    expect(feedNoticeView(feedEntries(one.state, P), keysOf(before))).toBeNull();

    // The player put the incident off (nextId stays 2, so the incident notice stays hidden); a second cost joins it.
    const two = noteIncidents(one.state, [delayed(2, 2_000)], P);
    expect(two.events.map((e) => e.type)).toEqual(['incidentCostAdded']);
    expect(two.state.incidents.nextId).toBe(one.state.incidents.nextId);
    expect(mistakes(two.state).sort()).toEqual(['inc-1:1', 'inc-1:2']);
    const entry = feedEntries(two.state, P).find((e) => e.key === 'inc-1:2')!;
    expect(feedNoticeView(feedEntries(two.state, P), keysOf(one.state))).toEqual({ heading: entry.title, text: entry.text });
    // Seen once, it is not raised again.
    expect(feedNoticeView(feedEntries(two.state, P), keysOf(two.state))).toBeNull();
  });
});
