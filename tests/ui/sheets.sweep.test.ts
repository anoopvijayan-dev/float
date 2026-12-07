// Seeded sweeps for the compact layout's pure parts (R85, R86), each against a simple check written
// here: the Stations control's total against the backlogs the station list shows, the notice
// order against a bucket-by-kind sort, and the visual viewport's bottom inset against its geometry.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { batchItemId } from '../../src/sim/staff/stations/settlement.ts';
import { openEscalations } from '../../src/sim/staff/work.ts';
import { backlogText, disputesBacklogText, incidentsBacklogText } from '../../src/ui/desk.ts';
import { escalationsBacklogText } from '../../src/ui/panels/escalations.ts';
import { visualViewportInset } from '../../src/ui/layout.ts';
import { NOTICE_KINDS, noticeOrder, type NoticeKind } from '../../src/ui/notice.ts';
import { backlogTotal, stationsBacklog } from '../../src/ui/stations.ts';

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const base = createInitialState(7, PARAMS);
const leading = (text: string) => Number(/^(\d+) /.exec(text)?.[1] ?? 0);

/** A state with a random mix of payments, chargebacks, incidents, batches and escalations. */
function generate(r: () => number): GameState {
  const day = base.clock.day + Math.floor(r() * 5);
  const n = (max: number) => Math.floor(r() * (max + 1));
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  const payments = Array.from({ length: n(12) }, (_, i) => {
    const status = pick(['pending', 'held', 'captured', 'captured', 'declined']);
    return { id: `pay-${i + 1}`, status, capturePostingId: status === 'captured' ? `p${i + 1}` : null };
  });
  const captured = payments.filter((p) => p.status === 'captured').map((p) => p.id);
  const batched = captured.filter(() => r() < 0.5);
  const disputes = Array.from({ length: n(6) }, (_, i) => ({ id: `cb-${i + 1}`, status: pick(['open', 'open', 'fighting', 'lost', 'won', 'accepted']), deadlineDay: day + n(3) - 1 }));
  const incidents = Array.from({ length: n(4) }, (_, i) => ({ id: `inc-${i + 1}`, status: pick(['open', 'closed']) }));
  const lastRunDay = r() < 0.4 ? day : r() < 0.5 ? day - 1 : null;
  const escalations: object[] = [];
  const escalate = (station: string, itemId: string) => escalations.push({ id: `esc-${escalations.length + 1}`, decisionId: 'd', staffId: 'staff-1', station, itemId, day, minute: 600, deadlineDay: day, deadlineMinute: 1020 });
  for (const p of payments) if (p.status === 'held' && r() < 0.5) escalate('authorisation', p.id);
  for (const c of disputes) if (r() < 0.3) escalate('disputes', c.id);
  // The settlement analyst hands back the day's batch, which can be due for refunds alone.
  if (r() < 0.35) escalate('settlement', batchItemId(r() < 0.8 ? day : day - 1));
  return {
    ...base,
    clock: { ...base.clock, day },
    payments: { ...base.payments, items: payments },
    disputes: { ...base.disputes, items: disputes },
    incidents: { ...base.incidents, items: incidents },
    settlement: { ...base.settlement, lastRunDay, batches: batched.length === 0 ? [] : [{ id: 'batch-1', paymentIds: batched }] },
    work: { ...base.work, escalations },
  } as unknown as GameState;
}

describe('stationsBacklog over generated states (R86)', () => {
  it('totals each item of work once, and never less than any backlog the list shows (seed 8686, 3000 states)', () => {
    const r = rng(8686);
    const failures: string[] = [];
    let escalatedOnly = 0;
    for (let i = 0; i < 3000; i++) {
      const s = generate(r);
      const total = backlogTotal(stationsBacklog(s));
      // The work, as distinct items: payments to decide, chargebacks to answer, incidents to answer,
      // and today's batch while it has not run and either captures wait or it was handed back.
      const items = new Set<string>();
      for (const p of s.payments.items) if (p.status === 'pending' || p.status === 'held') items.add(p.id);
      for (const c of s.disputes.items) if (c.status === 'open') items.add(c.id);
      for (const inc of s.incidents.items) if (inc.status === 'open') items.add(inc.id);
      const inBatch = new Set(s.settlement.batches.flatMap((b) => b.paymentIds));
      const capturesWaiting = s.payments.items.some((p) => p.status === 'captured' && !inBatch.has(p.id));
      const escalatedBatch = openEscalations(s).some((e) => e.station === 'settlement');
      if (escalatedBatch && !capturesWaiting) escalatedOnly++;
      if (s.settlement.lastRunDay !== s.clock.day && (capturesWaiting || escalatedBatch)) items.add('batch');
      if (total !== items.size) failures.push(`state ${i}: total ${total}, expected ${items.size}`);
      // Each line of the list the total stands for.
      for (const text of [backlogText(s.payments.items.filter((p) => p.status === 'pending' || p.status === 'held').length), disputesBacklogText(s, PARAMS), incidentsBacklogText(s), escalationsBacklogText(s)]) {
        if (leading(text) > total) failures.push(`state ${i}: the list says "${text}" but the total is ${total}`);
      }
      if (failures.length > 5) break;
    }
    expect(failures).toEqual([]);
    // The sweep reached the case where only the handed-back batch makes settlement due.
    expect(escalatedOnly).toBeGreaterThan(10);
  });
});

describe('noticeOrder over generated queues (R86)', () => {
  it('matches a bucket-by-kind, newest-first sort for any order of input (seed 8687, 2000 queues)', () => {
    const r = rng(8687);
    for (let i = 0; i < 2000; i++) {
      const length = Math.floor(r() * 12);
      const seqs = [...Array(40).keys()].sort(() => r() - 0.5).slice(0, length);
      const items = seqs.map((seq) => ({ kind: NOTICE_KINDS[Math.floor(r() * 4)] as NoticeKind, seq }));
      const expected = NOTICE_KINDS.flatMap((k) => items.filter((x) => x.kind === k).sort((a, b) => b.seq - a.seq));
      const copy = items.map((x) => ({ ...x }));
      expect(noticeOrder(items), `queue ${i}`).toEqual(expected);
      expect(items).toEqual(copy);
    }
  });
});

describe('visualViewportInset over generated geometry (R85)', () => {
  it('is the layout viewport below the visual one, rounded, never negative (seed 8588, 3000 cases)', () => {
    const r = rng(8588);
    for (let i = 0; i < 3000; i++) {
      const layout = 280 + Math.floor(r() * 1000) + (r() < 0.3 ? r() : 0);
      const height = Math.max(1, layout - Math.floor(r() * 500) + (r() < 0.2 ? 2 : 0) + r());
      const top = r() < 0.5 ? 0 : r() * 300;
      const got = visualViewportInset(layout, top, height);
      const below = layout - (top + height);
      expect(got, `case ${i}: ${layout} ${top} ${height}`).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(got)).toBe(true);
      expect(Math.abs(got - Math.max(0, below)), `case ${i}`).toBeLessThanOrEqual(0.5);
    }
  });
});
