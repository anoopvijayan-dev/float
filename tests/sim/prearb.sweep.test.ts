// A seeded sweep of pre-arbitration (R29, R30, R31, R81, P1, P7), at a raised contest rate so every
// path is reached, over random seeds. A scripted player approves most payments, fights most
// chargebacks with every piece of evidence the merchant can supply, and accepts, fights or ignores
// each pre-arbitration case at random; it may hire a disputes analyst who works cases by a rule, may
// have the build switch pre-arbitration off part-way (as a continued game does under a build with the
// flag off), and saves and reloads at random. Every step is checked against independent reads of the
// records:
// - the ledger balances (P1), and the chargeback loss and fee accounts equal what every chargeback
//   debited, less what wins returned, plus what lost cases charged, less what merchants gave back;
// - every case sits on a won chargeback, for its amount and the parameter fee, opened at the open of
//   the day it was won, with its deadline the parameter number of days on;
// - nothing stays open past its deadline, nor being fought past its result day;
// - a case charges the amount when accepted, the amount and the fee when lost or lost by default, and
//   nothing when won or withdrawn, and whatever it charges is recovered by the waterfall in full;
// - an outcome, once reached, never changes (final), and no case opens once the flag is off;
// - a save reloads and plays on the same (P7).
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { trialBalance } from '../../src/sim/ledger.ts';
import { prearbOf, setPrearbEnabled, type PrearbCase } from '../../src/sim/prearb.ts';
import { unlockHiring } from '../../src/sim/staff/hiring.ts';
import type { RuleSet } from '../../src/sim/staff/rules.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const SEED = 20261211;
const GAMES = 120;
const DAYS = 16;
const P: Params = {
  ...PARAMS,
  prearb: { ...PARAMS.prearb, contestBps: 6_000, responseDays: 1 },
  work: { ...PARAMS.work, slipBaseBps: 2_000 },
};
const DAY_MS = P.clock.realMsPerBusinessDay;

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

let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `psw${++ids}`, type, payload } as Command, P);

/** Every account's balance, summed here from the postings. */
function balances(s: GameState): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of s.ledger.postings) for (const l of p.lines) out[l.account] = (out[l.account] ?? 0) + l.amount;
  return out;
}

const RULES: readonly RuleSet[] = [
  { rules: [], fallback: { action: 'judgement' } },
  { rules: [], fallback: { action: 'accept' } },
  { rules: [], fallback: { action: 'fight' } },
  { rules: [], fallback: { action: 'escalate' } },
  { rules: [{ conditions: [{ signal: 'winChance', comparison: 'ge', value: 4_000 }], action: 'fight' }], fallback: { action: 'accept' } },
];

/** Final outcomes seen so far, by case id, as JSON: they must never change. */
type Finals = Map<string, string>;

function check(s: GameState, offFromDay: number | null, finals: Finals, where: string): void {
  expect(trialBalance(s.ledger), where).toBe(0n);
  const books = balances(s);
  const byId = new Map(s.ledger.postings.map((p) => [p.id, p]));
  let expected = 0;
  const caseIds = new Set<string>();
  for (const c of s.disputes.items) {
    expected += c.amount + c.fee;
    if (c.status === 'won') expected -= c.amount;
    if (c.recovery !== null) expected -= c.recovery.fromUnsettled + c.recovery.fromReserve;
    const pa: PrearbCase | undefined = c.prearb;
    if (pa === undefined) continue;
    const w = `${where} ${pa.id} on ${c.id}`;
    expect(caseIds.has(pa.id), `${w}: id twice`).toBe(false);
    caseIds.add(pa.id);
    expect(c.status, w).toBe('won');
    expect(pa.amount, w).toBe(c.amount);
    expect(pa.fee, w).toBe(P.prearb.feePence);
    expect(pa.openedDay, w).toBe(c.outcome?.day);
    expect(pa.deadlineDay, w).toBe(pa.openedDay + P.prearb.responseDays);
    if (offFromDay !== null) expect(pa.openedDay, `${w}: opened with the flag off`).toBeLessThanOrEqual(offFromDay);
    const o = pa.outcome;
    switch (pa.status) {
      case 'open':
        expect(o, w).toBeNull();
        // An ended run stops time where it ended, perhaps before the next open's work (R40).
        if (s.bank.runEnd === null) expect(s.clock.day, `${w}: open past its deadline`).toBeLessThanOrEqual(pa.deadlineDay);
        expect(prearbOf(s).enabled, `${w}: open with the flag off`).toBe(true);
        break;
      case 'fighting':
        expect(o, w).toBeNull();
        expect(pa.response?.action, w).toBe('fight');
        if (s.bank.runEnd === null) expect(s.clock.day, `${w}: fought past its result day`).toBeLessThan(pa.response?.resolveDay ?? 0);
        expect(prearbOf(s).enabled, `${w}: fought with the flag off`).toBe(true);
        break;
      default: {
        if (o === null) throw new Error(`${w}: ${pa.status} with no outcome`);
        expect(o.result, w).toBe(pa.status);
        const charged = o.result === 'accepted' ? pa.amount : o.result === 'lost' || o.result === 'lostByDefault' ? pa.amount + pa.fee : 0;
        expect(o.charged, w).toBe(charged);
        if (charged === 0) expect(o.postingId, w).toBeNull();
        else {
          const debit = byId.get(o.postingId ?? '');
          expect(debit?.lines.find((l) => l.account === 'cash')?.amount, w).toBe(-charged);
          expect(c.recovery?.total, w).toBe(charged);
          const r = c.recovery;
          if (r !== null) expect(r.fromUnsettled + r.fromReserve + r.fromCash, w).toBe(charged);
        }
        if (o.result === 'lostByDefault') expect(o.day, w).toBe(pa.deadlineDay);
        if (o.result === 'withdrawn') expect(offFromDay, `${w}: withdrawn with the flag on`).not.toBeNull();
        expected += charged;
        const was = finals.get(pa.id);
        const now = JSON.stringify(pa);
        if (was !== undefined) expect(now, `${w}: a final outcome changed`).toBe(was);
        finals.set(pa.id, now);
      }
    }
  }
  if (s.folded === undefined) expect((books.chargebackLosses ?? 0) + (books.chargebackFees ?? 0), `${where}: chargeback books`).toBe(expected);
}

describe(`pre-arbitration, seeded sweep (seed ${SEED}, ${GAMES} games of ${DAYS} days)`, () => {
  it('keeps every case, its money and the ledger true to independent reads at every step', () => {
    const r = rand(SEED);
    const seen = { opened: 0, accepted: 0, won: 0, lost: 0, lostByDefault: 0, byStaff: 0, escalated: 0, withdrawn: 0, fromCash: 0, reloads: 0, steps: 0 };
    for (let g = 0; g < GAMES; g++) {
      const seed = int(r, 1, 2 ** 31);
      let s = createInitialState(seed, P, { preArbitration: true });
      const switchOffDay = r() < 0.4 ? int(r, 6, DAYS - 2) : null;
      let offFromDay: number | null = null;
      const hireDay = r() < 0.5 ? int(r, 2, 6) : null;
      const rules = RULES[int(r, 0, RULES.length - 1)];
      const reloadDay = r() < 0.3 ? int(r, 5, DAYS - 1) : null;
      const finals: Finals = new Map();
      const left = new Set<string>();
      while (s.clock.day <= DAYS && s.bank.runEnd === null) {
        const where = `game ${g} seed ${seed} day ${s.clock.day} ${s.clock.msIntoDay}ms`;
        const day = s.clock.day;
        for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, r() < 0.85 ? 'approvePayment' : 'declinePayment', { paymentId: p.id }).state;
        for (const c of s.disputes.items.filter((x) => x.status === 'open' && x.heldBy === 'player')) {
          s = c.available.length > 0 && r() < 0.8 ? run(s, 'fightChargeback', { chargebackId: c.id, evidence: c.available }).state : run(s, 'acceptChargeback', { chargebackId: c.id }).state;
        }
        for (const c of s.disputes.items.filter((x) => x.prearb?.status === 'open' && x.prearb.heldBy === 'player')) {
          const caseId = (c.prearb as PrearbCase).id;
          // Each case is decided once: one left alone stays so until its deadline.
          if (left.has(caseId)) continue;
          left.add(caseId);
          const pick = r();
          if (pick < 0.3) s = run(s, 'acceptPrearb', { caseId }).state;
          else if (pick < 0.65 && c.available.length > 0) s = run(s, 'fightPrearb', { caseId, evidence: c.available }).state;
          // Otherwise left: it may be lost by default.
        }
        if (s.clock.msIntoDay >= DAY_MS - 8_000 && s.settlement.lastRunDay !== day && r() < 0.9) s = run(s, 'runSettlement', {}).state;
        if (hireDay !== null && day >= hireDay && s.staff.members.length === 0) {
          if (s.staff.unlocked === null) s = unlockHiring(s, { day, minute: minuteOfDay(s.clock, P.clock) }, 'coreJobs', P).state;
          const c = s.staff.candidates.find((x) => x.role === 'disputesAnalyst');
          if (c !== undefined) {
            s = run(s, 'hire', { candidateId: c.id }).state;
            const m = s.staff.members.find((x) => x.role === 'disputesAnalyst');
            if (m !== undefined) s = run(s, 'setRules', { staffId: m.id, rules }).state;
          }
        }
        if (switchOffDay !== null && day >= switchOffDay && offFromDay === null) {
          s = setPrearbEnabled(s, false, P).state;
          offFromDay = day;
        }
        if (reloadDay !== null && day === reloadDay && s.clock.msIntoDay < 6_000) {
          const loaded = readSave(serialiseSave(s, { build: 'sweep', generation: 1 }, P));
          if (!loaded.ok) throw new Error(`${where}: ${loaded.reason}`);
          expect(prearbOf(loaded.state), where).toEqual(prearbOf(s));
          // Played on two days, the reloaded game and the one never saved agree (P7).
          const a = tick(tick(s, DAY_MS, P).state, DAY_MS, P).state;
          const b = tick(tick(loaded.state, DAY_MS, P).state, DAY_MS, P).state;
          expect(b.disputes.items.map((c) => c.prearb ?? null), where).toEqual(a.disputes.items.map((c) => c.prearb ?? null));
          expect(prearbOf(b), where).toEqual(prearbOf(a));
          expect(balances(b), where).toEqual(balances(a));
          s = loaded.state;
          seen.reloads++;
        }
        s = tick(s, int(r, 1_000, 9_000), P).state;
        seen.steps++;
        check(s, offFromDay, finals, where);
      }
      for (const c of s.disputes.items) {
        const pa = c.prearb;
        if (pa === undefined) continue;
        seen.opened++;
        if (pa.status === 'accepted' || pa.status === 'won' || pa.status === 'lost' || pa.status === 'lostByDefault' || pa.status === 'withdrawn') seen[pa.status]++;
        if (pa.heldBy !== 'player') seen.byStaff++;
        if (s.work.escalations.some((e) => e.itemId === pa.id)) seen.escalated++;
        if ((c.recovery?.fromCash ?? 0) > 0) seen.fromCash++;
      }
    }
    console.log(`prearb sweep seed ${SEED}: ${JSON.stringify(seen)}`);
    // The sweep reached every path it claims to cover.
    for (const [k, v] of Object.entries(seen)) expect(v, k).toBeGreaterThan(0);
  }, 600_000);
});
