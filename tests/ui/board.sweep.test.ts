// A seeded sweep of the staff board (R55) over real staffed games: random seeds, one or two hires
// of random roles, random rule setups changed part-way, random incident responses. After every step
// the board is checked against independent reads of the records (not the board's own helpers):
// - a row for exactly the staffed stations, in station order; null while nobody is on staff;
// - backlog = pending or held payments / open chargebacks / 1 if today's batch is not run;
// - worked today = the station's decisions dated today;
// - decisions by rule add up, per staff member and rule number or fallback, to the decisions made
//   and the mistakes recorded;
// - money lost per mistake kind = the sum of that kind's lost costs (and their fromCash, and the
//   forgone margin) over the station's incidents;
// - open incidents = the station's open incidents, newest first;
// - the wall lines change only when one of the inputs main.ts memoises the board on changes, so the
//   memo never shows a stale board.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { RESPONSES, moveTargets } from '../../src/sim/staff/incidents.ts';
import type { RuleSet } from '../../src/sim/staff/rules.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { boardModel, boardRowLines } from '../../src/ui/panels/board.ts';
import { wallLines } from '../../src/view3d/board.ts';

const SEED = 20261129;
const GAMES = 60;
const P = PARAMS;

function rand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
const int = (r: () => number, min: number, max: number) => min + Math.floor(r() * (max - min + 1));
const pick = <T>(r: () => number, xs: readonly T[]) => xs[int(r, 0, xs.length - 1)];

const ROLES = ['paymentsAnalyst', 'disputesAnalyst', 'settlementAnalyst', 'underwriter'] as const;
const SETUPS: Record<(typeof ROLES)[number], (RuleSet | null)[]> = {
  paymentsAnalyst: [
    null,
    { rules: [], fallback: { action: 'approve' } },
    { rules: [{ conditions: [{ signal: 'riskScore', comparison: 'ge', value: 60 }], action: 'decline' }], fallback: { action: 'approve' } },
    {
      rules: [
        { conditions: [{ signal: 'crossBorder', comparison: 'eq', value: 'yes' }], action: 'escalate' },
        { conditions: [{ signal: 'riskScore', comparison: 'ge', value: 40 }], action: 'decline' },
      ],
      fallback: { action: 'judgement' },
    },
  ],
  disputesAnalyst: [null, { rules: [], fallback: { action: 'accept' } }, { rules: [], fallback: { action: 'fight' } }],
  settlementAnalyst: [null, { rules: [], fallback: { action: 'run' } }],
  underwriter: [
    null,
    { rules: [], fallback: { action: 'approve' } },
    { rules: [{ conditions: [{ signal: 'directorCheck', comparison: 'eq', value: 'flagged' }], action: 'decline' }], fallback: { action: 'approve' } },
    { rules: [{ conditions: [{ signal: 'riskCategory', comparison: 'eq', value: 'high' }], action: 'escalate' }], fallback: { action: 'judgement' } },
  ],
};
const STATION_OF = { paymentsAnalyst: 'authorisation', disputesAnalyst: 'disputes', settlementAnalyst: 'settlement', underwriter: 'applications' } as const;
const ORDER = ['authorisation', 'disputes', 'settlement', 'applications'] as const;
const LOST = new Set(['chargedBack', 'chargebackAccepted', 'deadlineMissed', 'unsoundApproved']);

let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `bsw${++ids}`, type, payload } as Command, P).state;

/** The board's figures read straight off the records. */
function independent(s: GameState) {
  if (s.staff.members.length === 0) return null;
  const staffed = new Set(s.staff.members.map((m) => STATION_OF[m.role]));
  return ORDER.filter((st) => staffed.has(st)).map((st) => {
    const decisions = s.work.decisions.filter((d) => d.station === st);
    const byRule: Record<string, [number, number]> = {};
    for (const d of decisions) {
      const key = `${d.staffId}|${d.source.kind === 'rule' && d.rule !== null ? `Rule ${d.source.index + 1}` : 'Fallback'}`;
      byRule[key] ??= [0, 0];
      byRule[key][0] += 1;
      if (d.mistake !== null) byRule[key][1] += 1;
    }
    const incidents = s.incidents.items.filter((i) => i.station === st);
    const losses = (['yourRule', 'slip', 'judgement'] as const).map((kind) => {
      const costs = incidents.filter((i) => i.mistake === kind).flatMap((i) => i.costs);
      return {
        lost: costs.filter((c) => LOST.has(c.cause)).reduce((a, c) => a + c.amount, 0),
        fromCash: costs.filter((c) => LOST.has(c.cause)).reduce((a, c) => a + (c.fromCash ?? 0), 0),
        forgone: costs.filter((c) => c.cause === 'falseDecline' || c.cause === 'soundDeclined').reduce((a, c) => a + c.amount, 0),
      };
    });
    const backlog =
      st === 'authorisation'
        ? s.payments.items.filter((p) => p.status === 'pending' || p.status === 'held').length
        : st === 'disputes'
          ? s.disputes.items.filter((c) => c.status === 'open').length
          : st === 'settlement'
            ? s.settlement.lastRunDay === s.clock.day
              ? 0
              : 1
            : s.onboarding?.applications.filter((a) => a.status === 'pending').length ?? 0;
    return {
      station: st,
      backlog,
      workedToday: decisions.filter((d) => d.day === s.clock.day).length,
      byRule,
      losses,
      openIncidents: incidents.filter((i) => i.status === 'open').map((i) => i.id).reverse(),
    };
  });
}

function boardFigures(s: GameState) {
  const model = boardModel(s, P);
  if (model === null) return null;
  return model.rows.map((row) => {
    // The board tallies per staff member and rule sentence; sum them back to staff and rule number.
    const byRule: Record<string, [number, number]> = {};
    const members = [...s.staff.members, ...s.staff.former];
    for (const t of row.byRule) {
      const who = members.find((m) => t.label.startsWith(`${m.name},`));
      const key = `${who?.id ?? '?'}|${t.short}`;
      byRule[key] ??= [0, 0];
      byRule[key][0] += t.decisions;
      byRule[key][1] += t.mistakes;
    }
    return {
      station: row.station,
      backlog: row.backlog,
      workedToday: row.workedToday,
      byRule,
      losses: row.losses.map((l) => ({ lost: l.lost, fromCash: l.fromCash, forgone: l.forgone })),
      openIncidents: [...row.openIncidents],
    };
  });
}

/** What main.ts memoises the wall board on. */
const memoKey = (s: GameState) => [s.staff, s.work.decisions, s.incidents, s.payments.items, s.disputes.items, s.settlement, s.clock.day, s.onboarding];

describe(`staff board, seeded sweep (seed ${SEED}, ${GAMES} games)`, () => {
  it('matches independent reads of the records at every step, and the wall memo is never stale', () => {
    const r = rand(SEED);
    let steps = 0;
    let withDecisions = 0;
    let withLoss = 0;
    let withOpen = 0;
    let twoRows = 0;
    for (let g = 0; g < GAMES; g++) {
      const seed = int(r, 1, 2 ** 31);
      let s = createInitialState(seed, P);
      while (s.staff.unlocked === null && s.bank.runEnd === null) {
        for (const q of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: q.id });
        for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id });
        if (s.settlement.lastRunDay !== s.clock.day && minuteOfDay(s.clock, P.clock) >= 16 * 60) s = run(s, 'runSettlement', {});
        s = tick(s, int(r, 500, 3_000), P).state;
      }
      expect(boardModel(s, P)).toBeNull();
      expect(wallLines(boardModel(s, P))).toEqual([]);
      if (s.bank.runEnd !== null) continue;
      const roles = r() < 0.4 ? [pick(r, ROLES), pick(r, ROLES)] : [pick(r, ROLES)];
      for (const role of roles) {
        const candidate = s.staff.candidates.find((c) => c.role === role);
        if (candidate === undefined) continue;
        s = run(s, 'hire', { candidateId: candidate.id });
        const hire = s.staff.members.at(-1);
        const setup = pick(r, SETUPS[role]);
        if (hire !== undefined && setup !== null) s = run(s, 'setRules', { staffId: hire.id, rules: setup });
      }
      const until = s.clock.day + int(r, 2, 4);
      let prev: { key: unknown[]; wall: string } | null = null;
      while (s.clock.day <= until && s.bank.runEnd === null) {
        const staffed = new Set(s.staff.members.map((m) => STATION_OF[m.role]));
        if (!staffed.has('authorisation')) for (const q of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: q.id });
        if (!staffed.has('disputes')) for (const c of s.disputes.items.filter((x) => x.status === 'open' && x.heldBy === 'player')) s = run(s, 'acceptChargeback', { chargebackId: c.id });
        if (!staffed.has('settlement') && s.settlement.lastRunDay !== s.clock.day && minuteOfDay(s.clock, P.clock) >= 16 * 60) s = run(s, 'runSettlement', {});
        // Now and then change a member's rules part-way, so old decisions keep the rule they used.
        if (r() < 0.03 && s.staff.members.length > 0) {
          const m = pick(r, s.staff.members);
          const setup = pick(r, SETUPS[m.role as (typeof ROLES)[number]] ?? [null]);
          if (setup !== null) s = run(s, 'setRules', { staffId: m.id, rules: setup });
        }
        const open = s.incidents.items.find((i) => i.status === 'open');
        if (open !== undefined && r() < 0.04) {
          const response = pick(r, RESPONSES);
          const m = s.staff.members.find((x) => x.id === open.staffId);
          const station = response === 'move' && m !== undefined ? pick(r, moveTargets(s, m, P)) : undefined;
          s = run(s, 'respondToIncident', station === undefined ? { incidentId: open.id, response } : { incidentId: open.id, response, station });
        }
        s = tick(s, int(r, 300, 3_000), P).state;

        steps += 1;
        expect(boardFigures(s)).toEqual(independent(s));
        const model = boardModel(s, P);
        for (const row of model?.rows ?? []) expect(boardRowLines(row)).toHaveLength(6);
        if ((model?.rows.length ?? 0) > 1) twoRows += 1;
        if (model?.rows.some((row) => row.byRule.length > 0)) withDecisions += 1;
        if (model?.rows.some((row) => row.losses.some((l) => l.lost > 0))) withLoss += 1;
        if (model?.rows.some((row) => row.openIncidents.length > 0)) withOpen += 1;
        const key = memoKey(s);
        const wall = JSON.stringify(wallLines(model));
        if (prev !== null && key.every((x, i) => x === prev!.key[i])) expect(wall).toBe(prev.wall);
        prev = { key, wall };
      }
    }
    console.log(`board sweep: ${steps} steps, decisions ${withDecisions}, losses ${withLoss}, open incidents ${withOpen}, two+ rows ${twoRows}`);
    // The sweep reached every figure the board shows.
    expect(steps).toBeGreaterThan(GAMES * 5);
    expect(withDecisions).toBeGreaterThan(0);
    expect(withLoss).toBeGreaterThan(0);
    expect(withOpen).toBeGreaterThan(0);
    expect(twoRows).toBeGreaterThan(0);
  });
});
