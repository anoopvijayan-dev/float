// A seeded sweep of reconciliation breaks (R34, R50, R81, P1, P7), at raised break and slip rates so
// every path is reached, over random seeds. A scripted player approves most payments, runs settlement
// before the cutoff on most days, resolves open breaks at random, may hire a settlement analyst who
// runs the batch by rule, may have the build switch breaks off part-way (as a continued game does
// under a build with the flag off), and saves and reloads at random. Every step is checked against
// independent reads of the records:
// - the ledger balances (P1), and reconciliation losses equal the paid-over breaks' differences;
// - every break is shaped by its kind against its capture as the ledger has it;
// - no payout with an open break on its batch has been paid, and a held one is marked held;
// - every payout paid with a break on it was paid at an open after the break closed;
// - a resolved break has no posting and a paid-over one has, made by a staff member;
// - with breaks off, nothing is open and nothing new is found;
// - a save reloads and plays on the same (P7).
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { trialBalance } from '../../src/sim/ledger.ts';
import { openBreaks, reconOf, setReconEnabled } from '../../src/sim/recon.ts';
import { unlockHiring } from '../../src/sim/staff/hiring.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const SEED = 20261210;
const GAMES = 60;
const DAYS = 14;
const P: Params = {
  ...PARAMS,
  recon: { ...PARAMS.recon, duplicateBps: 400, missingBps: 400, mismatchBps: 400 },
  work: { ...PARAMS.work, slipBaseBps: 3_000 },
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
const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `rsw${++ids}`, type, payload } as Command, P);

/** Every account's balance, summed here from the postings. */
function balances(s: GameState): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of s.ledger.postings) for (const l of p.lines) out[l.account] = (out[l.account] ?? 0) + l.amount;
  return out;
}

function check(s: GameState, offFromDay: number | null, where: string): void {
  const recon = reconOf(s);
  expect(trialBalance(s.ledger), where).toBe(0n);
  const written = recon.breaks.filter((b) => b.status === 'paidOver').reduce((sum, b) => sum + Math.abs(b.reportAmount - b.ledgerAmount), 0);
  expect(balances(s).reconciliationLosses ?? 0, `${where}: reconciliation losses`).toBe(written);
  const postingDay = new Map(s.ledger.postings.map((p) => [p.id, p.day]));
  for (const b of recon.breaks) {
    const w = `${where} ${b.id}`;
    const batch = s.settlement.batches.find((x) => x.id === b.batchId);
    expect(batch, w).toBeDefined();
    expect(batch!.paymentIds, w).toContain(b.paymentId);
    const pay = s.payments.items.find((p) => p.id === b.paymentId);
    if (pay !== undefined) {
      expect(b.ledgerAmount, w).toBe(pay.signals.amount);
      expect(pay.merchantId, w).toBe(b.merchantId);
    }
    if (b.kind === 'duplicate') expect(b.reportAmount, w).toBe(2 * b.ledgerAmount);
    else if (b.kind === 'missing') expect(b.reportAmount, w).toBe(0);
    else {
      expect(b.reportAmount, w).toBeGreaterThan(0);
      expect(b.reportAmount, w).toBeLessThan(b.ledgerAmount);
    }
    if (b.status === 'open') {
      expect(b.closed, w).toBeNull();
      expect(recon.enabled, `${w}: open with breaks off`).toBe(true);
    } else if (b.status === 'resolved') {
      expect(b.closed?.postingId, w).toBeNull();
    } else {
      expect(b.closed?.by, w).toMatch(/^staff-/);
      expect(postingDay.get(b.closed?.postingId ?? ''), w).toBe(b.closed?.day);
    }
    if (offFromDay !== null) expect(b.day, `${w}: found with breaks off`).toBeLessThan(offFromDay);
    const line = batch!.merchants.find((l) => l.merchantId === b.merchantId);
    if (line === undefined) continue;
    if (b.status === 'open') {
      expect(line.payoutPostingId, `${w}: paid while open`).toBeNull();
      const merchant = s.merchants.find((m) => m.id === b.merchantId);
      const due = batch!.payoutDay <= s.clock.day && line.payout - line.recovered > 0 && merchant?.status !== 'failed';
      if (due) expect(line.held?.releasedDay, `${w}: not marked held`).toBeNull();
    } else if (line.payoutPostingId !== null) {
      expect(postingDay.get(line.payoutPostingId), `${w}: paid before closed`).toBeGreaterThan(b.closed!.day);
    }
  }
  if (!recon.enabled) expect(openBreaks(s), where).toEqual([]);
}

describe(`reconciliation breaks, seeded sweep (seed ${SEED}, ${GAMES} games of ${DAYS} days)`, () => {
  it('keeps every break, held payout and the ledger true to independent reads at every step', () => {
    const r = rand(SEED);
    const seen = { found: 0, resolvedByPlayer: 0, resolvedByStaff: 0, paidOver: 0, held: 0, flagOff: 0, reloads: 0, steps: 0 };
    for (let g = 0; g < GAMES; g++) {
      const seed = int(r, 1, 2 ** 31);
      let s = createInitialState(seed, P, { reconciliationBreaks: true });
      const switchOffDay = r() < 0.2 ? int(r, 3, DAYS - 2) : null;
      let offFromDay: number | null = null;
      const hireDay = r() < 0.5 ? int(r, 2, 6) : null;
      const resolveChance = r() * 0.2;
      const reloadDay = r() < 0.3 ? int(r, 3, DAYS - 1) : null;
      while (s.clock.day <= DAYS && s.bank.runEnd === null) {
        const where = `game ${g} seed ${seed} day ${s.clock.day} ${s.clock.msIntoDay}ms`;
        const day = s.clock.day;
        for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, r() < 0.85 ? 'approvePayment' : 'declinePayment', { paymentId: p.id }).state;
        for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id }).state;
        for (const b of openBreaks(s)) if (r() < resolveChance) s = run(s, 'resolveBreak', { breakId: b.id }).state;
        const staffed = s.staff.members.some((m) => m.role === 'settlementAnalyst');
        if (!staffed && s.clock.msIntoDay >= DAY_MS - 8_000 && s.settlement.lastRunDay !== day && r() < 0.9) s = run(s, 'runSettlement', {}).state;
        if (hireDay !== null && day >= hireDay && s.staff.members.length === 0) {
          if (s.staff.unlocked === null) s = unlockHiring(s, { day, minute: minuteOfDay(s.clock, P.clock) }, 'coreJobs', P).state;
          const c = s.staff.candidates.find((x) => x.role === 'settlementAnalyst');
          if (c !== undefined) {
            s = run(s, 'hire', { candidateId: c.id }).state;
            const m = s.staff.members.find((x) => x.role === 'settlementAnalyst');
            if (m !== undefined) s = run(s, 'setRules', { staffId: m.id, rules: { rules: [], fallback: { action: 'run' } } }).state;
          }
        }
        if (switchOffDay !== null && day >= switchOffDay && offFromDay === null) {
          s = setReconEnabled(s, false, P).state;
          offFromDay = day;
          seen.flagOff++;
        }
        if (reloadDay !== null && day === reloadDay && s.clock.msIntoDay < 6_000) {
          const loaded = readSave(serialiseSave(s, { build: 'sweep', generation: 1 }, P));
          if (!loaded.ok) throw new Error(`${where}: ${loaded.reason}`);
          expect(reconOf(loaded.state), where).toEqual(reconOf(s));
          // Played on a day, the reloaded game and the one never saved agree (P7).
          const a = tick(s, DAY_MS, P).state;
          const b = tick(loaded.state, DAY_MS, P).state;
          expect(reconOf(b), where).toEqual(reconOf(a));
          expect(b.settlement, where).toEqual(a.settlement);
          expect(balances(b), where).toEqual(balances(a));
          s = loaded.state;
          seen.reloads++;
        }
        s = tick(s, int(r, 1_000, 9_000), P).state;
        seen.steps++;
        check(s, offFromDay, where);
      }
      for (const b of reconOf(s).breaks) {
        seen.found++;
        if (b.status === 'paidOver') seen.paidOver++;
        else if (b.closed?.by === 'player') seen.resolvedByPlayer++;
        else if (typeof b.closed?.by === 'string' && b.closed.by.startsWith('staff-')) seen.resolvedByStaff++;
      }
      for (const batch of s.settlement.batches) for (const l of batch.merchants) if (l.held !== undefined) seen.held++;
    }
    // The sweep reached every path it claims to cover.
    for (const [k, v] of Object.entries(seen)) expect(v, k).toBeGreaterThan(0);
    console.log(`recon sweep seed ${SEED}: ${JSON.stringify(seen)}`);
  }, 600_000);
});
