// Reconciliation breaks over long games, through compaction (R34, R73, P1, P7, P9): a seeded sweep
// of games past the fold horizon, with high break and slip rates and a player who leaves some
// breaks open for weeks. At each save, the compacted game is checked against the uncompacted one
// by independent reads:
// - every account balance is the same (P1), and the ledger balances;
// - every open break still has its batch and its merchant's line, unpaid, so its payout can be
//   paid once resolved; every paid-over break still has the posting that wrote it off;
// - no open or paid-over break is folded away;
// - played on, the compacted and the uncompacted games agree on balances, open breaks and payouts (P7).
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { balances, trialBalance } from '../../src/sim/ledger.ts';
import { openBreaks, reconOf } from '../../src/sim/recon.ts';
import { unlockHiring } from '../../src/sim/staff/hiring.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const SEED = 20261211;
const GAMES = 8;
const DAYS = 45;
const P: Params = {
  ...PARAMS,
  recon: { ...PARAMS.recon, duplicateBps: 300, missingBps: 300, mismatchBps: 300 },
  work: { ...PARAMS.work, slipBaseBps: 5_000 },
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
const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `rcs${++ids}`, type, payload } as Command, P).state;
const sorted = (s: GameState) => [...balances(s.ledger)].filter(([, v]) => v !== 0).sort(([a], [b]) => (a < b ? -1 : 1));

function checkCompacted(full: GameState, c: GameState, where: string): void {
  expect(trialBalance(c.ledger), where).toBe(0n);
  expect(sorted(c), `${where}: balances`).toEqual(sorted(full));
  const ids = new Set(reconOf(c).breaks.map((b) => b.id));
  const postings = new Set(c.ledger.postings.map((p) => p.id));
  for (const b of reconOf(full).breaks) {
    if (b.status === 'resolved') continue;
    expect(ids.has(b.id), `${where} ${b.id} ${b.status} kept`).toBe(true);
    if (b.status === 'paidOver') expect(postings.has(b.closed?.postingId ?? ''), `${where} ${b.id} write-off posting kept`).toBe(true);
    else {
      const batch = c.settlement.batches.find((x) => x.id === b.batchId);
      const fullLine = full.settlement.batches.find((x) => x.id === b.batchId)?.merchants.find((l) => l.merchantId === b.merchantId);
      if (fullLine !== undefined && fullLine.payout - fullLine.recovered > 0 && fullLine.payoutPostingId === null) {
        const line = batch?.merchants.find((l) => l.merchantId === b.merchantId);
        expect(line, `${where} ${b.id}: held line kept`).toEqual(fullLine);
      }
    }
  }
}

describe(`reconciliation breaks through compaction, seeded sweep (seed ${SEED}, ${GAMES} games of ${DAYS} days)`, () => {
  it('never folds away a held payout, an open break or a write-off, and a compacted game plays on the same', () => {
    const r = rand(SEED);
    const seen = { saves: 0, heldAcrossFold: 0, openAtSave: 0, paidOver: 0, longHeldPaid: 0 };
    // Payouts held ten business days or more, then paid once their breaks were resolved.
    const longHeld = new Set<string>();
    for (let g = 0; g < GAMES; g++) {
      const seed = int(r, 1, 2 ** 31);
      let s = createInitialState(seed, P, { reconciliationBreaks: true, onboarding: r() < 0.5 });
      // Some breaks are ignored for weeks: those of one batch in three.
      const ignore = (batchId: string) => Number(batchId.split('-')[1]) % 3 === 0;
      const resolveFrom = int(r, 25, 35);
      const hireDay = r() < 0.6 ? int(r, 12, 22) : null;
      let lastSaveDay = 0;
      while (s.clock.day <= DAYS && s.bank.runEnd === null) {
        const day = s.clock.day;
        const where = `game ${g} seed ${seed} day ${day}`;
        for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, r() < 0.9 ? 'approvePayment' : 'declinePayment', { paymentId: p.id });
        for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id });
        for (const b of openBreaks(s)) if ((!ignore(b.batchId) || day >= resolveFrom) && r() < 0.3) s = run(s, 'resolveBreak', { breakId: b.id });
        const staffed = s.staff.members.some((m) => m.role === 'settlementAnalyst');
        if (!staffed && s.clock.msIntoDay >= DAY_MS - 8_000 && s.settlement.lastRunDay !== day) s = run(s, 'runSettlement', {});
        if (hireDay !== null && day >= hireDay && !staffed) {
          if (s.staff.unlocked === null) s = unlockHiring(s, { day, minute: minuteOfDay(s.clock, P.clock) }, 'coreJobs', P).state;
          const cand = s.staff.candidates.find((x) => x.role === 'settlementAnalyst');
          if (cand !== undefined) {
            s = run(s, 'hire', { candidateId: cand.id });
            const m = s.staff.members.find((x) => x.role === 'settlementAnalyst');
            if (m !== undefined) s = run(s, 'setRules', { staffId: m.id, rules: { rules: [], fallback: { action: 'run' } } });
          }
        }
        if (day >= 20 && day - lastSaveDay >= 5 && s.clock.msIntoDay < 10_000) {
          lastSaveDay = day;
          const read = readSave(serialiseSave(s, { build: 'sweep', generation: 1 }, P));
          if (!read.ok) throw new Error(`${where}: ${read.reason}`);
          const c = read.state;
          checkCompacted(s, c, where);
          seen.saves++;
          seen.openAtSave += openBreaks(s).length;
          seen.heldAcrossFold += s.settlement.batches.filter((b) => b.day < day - 10 && b.merchants.some((l) => l.held !== undefined && l.held.releasedDay === null)).length;
          // Played on two days, compacted and uncompacted agree (P7).
          const a = tick(s, 2 * DAY_MS, P).state;
          const b = tick(c, 2 * DAY_MS, P).state;
          expect(sorted(b), `${where}: played on`).toEqual(sorted(a));
          expect(openBreaks(b), `${where}: open breaks played on`).toEqual(openBreaks(a));
          s = c;
        }
        s = tick(s, int(r, 2_000, 9_000), P).state;
        for (const b of s.settlement.batches) for (const l of b.merchants) if (l.held?.releasedDay === s.clock.day && s.clock.day - l.held.day >= 10 && l.payoutPostingId !== null) longHeld.add(`${g}:${b.id}:${l.merchantId}`);
      }
      for (const b of reconOf(s).breaks) if (b.status === 'paidOver') seen.paidOver++;
    }
    seen.longHeldPaid = longHeld.size;
    console.log(`recon compact sweep seed ${SEED}: ${JSON.stringify(seen)}`);
    for (const [k, v] of Object.entries(seen)) expect(v, k).toBeGreaterThan(0);
  }, 600_000);
});
