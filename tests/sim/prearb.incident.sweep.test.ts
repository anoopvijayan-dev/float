// From hardening (R29, R53): a seeded sweep of how incidents name what a disputes analyst got wrong.
// A hired analyst works chargebacks and pre-arbitration cases by a random rule set, sometimes with
// too little capacity to reach them, so cases are accepted by mistake and lost by default in their
// name. For every incident cost, the independent check is the ledger: a cost is the case's when its
// postings include the posting that charged the case. Such a cost must read as the case's (naming
// pa-N and that the chargeback was won), for the amount the case charged; any other cost must never
// mention pre-arbitration.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { unlockHiring } from '../../src/sim/staff/hiring.ts';
import type { RuleSet } from '../../src/sim/staff/rules.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { costText } from '../../src/ui/incident.ts';

const SEED = 31_0611;
const GAMES = 300;
const DAYS = 20;
const P: Params = { ...PARAMS, prearb: { ...PARAMS.prearb, contestBps: 8_000 } };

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

const RULES: readonly RuleSet[] = [
  { rules: [], fallback: { action: 'accept' } },
  { rules: [], fallback: { action: 'fight' } },
  { rules: [], fallback: { action: 'judgement' } },
  { rules: [{ conditions: [{ signal: 'winChance', comparison: 'ge', value: 7_000 }], action: 'fight' }], fallback: { action: 'accept' } },
];

let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `pis${++ids}`, type, payload } as Command, P).state;

describe(`incident wording for pre-arbitration (seed ${SEED}, ${GAMES} games of ${DAYS} days)`, () => {
  it('names the case exactly when the cost is the case’s, by the ledger', () => {
    const r = rand(SEED);
    const seen = { caseCosts: 0, caseMissed: 0, caseAccepted: 0, otherDisputeCosts: 0 };
    for (let g = 0; g < GAMES; g++) {
      const seed = 1 + Math.floor(r() * 2 ** 30);
      const rules = RULES[Math.floor(r() * RULES.length)];
      const capacity = r() < 0.4 ? 0 : 1 + Math.floor(r() * 4);
      let s = createInitialState(seed, P, { preArbitration: true });
      while (s.clock.day <= DAYS && s.bank.runEnd === null) {
        const day = s.clock.day;
        for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, r() < 0.9 ? 'approvePayment' : 'declinePayment', { paymentId: p.id });
        // Until the hire, the player fights what they can, so wins (and cases) come.
        if (s.staff.members.length === 0) {
          for (const c of s.disputes.items.filter((x) => x.status === 'open' && x.heldBy === 'player' && x.available.length > 0)) s = run(s, 'fightChargeback', { chargebackId: c.id, evidence: c.available });
        }
        if (s.clock.msIntoDay >= P.clock.realMsPerBusinessDay - 8_000 && s.settlement.lastRunDay !== day) s = run(s, 'runSettlement', {});
        if (day >= 4 && s.staff.members.length === 0) {
          if (s.staff.unlocked === null) s = unlockHiring(s, { day, minute: minuteOfDay(s.clock, P.clock) }, 'coreJobs', P).state;
          const c = s.staff.candidates.find((x) => x.role === 'disputesAnalyst');
          if (c !== undefined) {
            s = run(s, 'hire', { candidateId: c.id });
            const m = s.staff.members.find((x) => x.role === 'disputesAnalyst');
            if (m !== undefined) {
              s = run(s, 'setRules', { staffId: m.id, rules });
              s = { ...s, staff: { ...s.staff, members: s.staff.members.map((x) => (x.id === m.id ? { ...x, capacity } : x)) } };
            }
          }
        }
        s = tick(s, 4_000, P).state;
      }
      const byId = new Map(s.disputes.items.map((c) => [c.id, c]));
      for (const incident of s.incidents.items) {
        for (const cost of incident.costs) {
          if (cost.chargebackId === null) continue;
          const c = byId.get(cost.chargebackId);
          const pa = c?.prearb;
          const charge = pa?.outcome?.postingId ?? null;
          const isCase = charge !== null && cost.postingIds[0] === charge && (cost.cause === 'deadlineMissed' || cost.cause === 'chargebackAccepted');
          const text = costText(s, cost, P);
          const where = `seed ${seed} ${incident.id} ${cost.cause} ${cost.chargebackId}`;
          if (isCase && pa !== undefined && c !== undefined) {
            expect(text, where).toMatch(new RegExp(`^Pre-arbitration case ${pa.id} on ${c.id} \\(${c.paymentId}[ )].*a chargeback won on the first fight, was `));
            expect(c.status, where).toBe('won');
            expect(cost.amount, where).toBe(pa.outcome?.charged);
            seen.caseCosts++;
            if (cost.cause === 'deadlineMissed') seen.caseMissed++;
            else seen.caseAccepted++;
          } else {
            expect(text, where).not.toContain('Pre-arbitration');
            if (cost.cause === 'deadlineMissed' || cost.cause === 'chargebackAccepted') seen.otherDisputeCosts++;
          }
        }
      }
    }
    console.log(`prearb incident sweep seed ${SEED}: ${JSON.stringify(seen)}`);
    for (const [k, v] of Object.entries(seen)) expect(v, k).toBeGreaterThan(0);
  }, 600_000);
});
