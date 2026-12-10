// A seeded sweep of merchant onboarding (R42, R44, R47, R81), at the real rates, over random seeds,
// played by a scripted player who approves applications with a random reserve choice, declines them
// or lets them lapse, may hire an underwriter with a random rule setup, may have the build switch
// onboarding off part-way (as a continued game does under a build with the flag off), and saves and
// reloads at random. Every step is checked against independent reads of the records:
// - the ledger balances (P1), and no underwriter on staff while onboarding is off;
// - merchant ids are unique, and no more than maxMerchants are trading, starting or applying;
// - every approved application made exactly one merchant, with its name, type, months trading and the
//   reserve it was approved with, and a profile recomputed here from the hidden draws and the
//   unsound multiple (half up, capped at 100%);
// - no merchant made from an application sends a payment before its first payment day, which is the
//   business day after its approval;
// - nothing pending is past its withdrawal cutoff, every withdrawn one was undecided at its cutoff,
//   and application ids are unique and below nextId;
// - pending applicants' names clash with no merchant's and no other pending applicant's;
// - with onboarding off, nothing waits, and every application decided since was pre-approved;
// - a save reloads through the schema, keeps every pending application, and plays on the same (P7).
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { trialBalance } from '../../src/sim/ledger.ts';
import { merchantsCounted, onboardingOf, pendingApplications, setOnboardingEnabled, type Application } from '../../src/sim/onboarding.ts';
import { unlockHiring } from '../../src/sim/staff/hiring.ts';
import type { RuleSet } from '../../src/sim/staff/rules.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';

const SEED = 20261208;
const GAMES = 100;
const DAYS = 22;
const P = PARAMS;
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
const pick = <T>(r: () => number, xs: readonly T[]) => xs[int(r, 0, xs.length - 1)];

const UNDERWRITER_SETUPS: (RuleSet | null)[] = [
  null,
  { rules: [], fallback: { action: 'approve' } },
  { rules: [], fallback: { action: 'decline' } },
  { rules: [], fallback: { action: 'escalate' } },
  { rules: [{ conditions: [{ signal: 'directorCheck', comparison: 'eq', value: 'flagged' }], action: 'decline' }], fallback: { action: 'approve' } },
  { rules: [{ conditions: [{ signal: 'monthsTrading', comparison: 'lt', value: 12 }], action: 'escalate' }], fallback: { action: 'judgement' } },
];

let ids = 0;
const run = (s: GameState, type: Command['type'], payload: unknown) => applyCommand(s, { id: `obs${++ids}`, type, payload } as Command, P);

/** Every account's balance, summed here from the postings. */
function balances(s: GameState): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of s.ledger.postings) for (const l of p.lines) out[l.account] = (out[l.account] ?? 0) + l.amount;
  return out;
}

/** Independent of merchantProfileOf: the hidden rate times the multiple, half up, capped at 10000. */
const worse = (bps: number) => Math.min(10_000, Math.floor((bps * P.onboarding.unsoundRateMultipleBps + 5_000) / 10_000));

function check(s: GameState, decidedBeforeOff: ReadonlySet<string> | null, where: string): void {
  const o = onboardingOf(s);
  const day = s.clock.day;
  expect(trialBalance(s.ledger), where).toBe(0n);
  // With onboarding off, the applications station has no queue, so nobody is on staff for it.
  if (!o.enabled) expect(s.staff.members.filter((m) => m.role === 'underwriter'), where).toEqual([]);
  const mIds = s.merchants.map((m) => m.id);
  expect(new Set(mIds).size, `${where}: merchant ids`).toBe(mIds.length);
  expect(merchantsCounted(s), where).toBeLessThanOrEqual(P.onboarding.maxMerchants);
  // Application ids: each once, below nextId (a save folds old decided ones away, R73).
  const appIds = o.applications.map((a) => Number(a.id.slice(4)));
  expect(new Set(appIds).size, `${where}: application ids`).toBe(appIds.length);
  for (const n of appIds) expect(n >= 1 && n < o.nextId, `${where}: app-${n} vs nextId ${o.nextId}`).toBe(true);
  const names = new Set<string>();
  for (const a of o.applications) {
    expect(a.expiresDay - a.arrivedDay, where).toBe(P.onboarding.openDays);
    if (a.status === 'pending') {
      expect(a.decision, where).toBeNull();
      expect(a.expiresDay, `${where}: ${a.id} pending past its cutoff`).toBeGreaterThanOrEqual(day);
      expect(s.merchants.some((m) => m.name === a.name && m.status === 'active'), `${where}: ${a.id} name clash`).toBe(false);
      expect(names.has(a.name), `${where}: ${a.id} name repeated`).toBe(false);
      names.add(a.name);
      expect(o.enabled, `${where}: ${a.id} waits with onboarding off`).toBe(true);
    } else if (a.status === 'withdrawn') {
      expect(a.decision, where).toBeNull();
      expect(a.expiresDay, where).toBeLessThan(day);
    } else {
      const d = a.decision!;
      expect(d.day, where).toBeGreaterThanOrEqual(a.arrivedDay);
      expect(d.day, where).toBeLessThanOrEqual(a.expiresDay);
      if (decidedBeforeOff !== null && !decidedBeforeOff.has(a.id)) expect(d.by, `${where}: ${a.id} decided with onboarding off`).toBe('preApproved');
      if (a.status === 'declined') {
        expect(d, where).toMatchObject({ action: 'decline', reserve: null, merchantId: null });
        continue;
      }
      expect(d.action, where).toBe('approve');
      const made = s.merchants.filter((m) => m.id === d.merchantId);
      expect(made, `${where}: ${a.id} made one merchant`).toHaveLength(1);
      const m = made[0];
      expect(m, where).toMatchObject({ name: a.name, type: a.type, monthsTrading: a.signals.monthsTrading, firstPaymentDay: d.day + 1, reserve: d.reserve });
      const p = a.profile;
      const expected = a.truth.sound ? p : { fraudBps: worse(p.fraudBps), disputeBps: worse(p.disputeBps), refundBps: p.refundBps, failureBps: worse(p.failureBps) };
      expect(m.profile, `${where}: ${a.id} profile`).toEqual(expected);
      for (const pay of [...s.payments.items, ...s.payments.scheduled]) if (pay.merchantId === m.id) expect(pay.day, `${where}: ${pay.id} before ${m.id} started`).toBeGreaterThanOrEqual(m.firstPaymentDay);
    }
  }
}

describe(`merchant onboarding, seeded sweep (seed ${SEED}, ${GAMES} games of ${DAYS} days)`, () => {
  it('keeps every application, merchant and the ledger true to independent reads at every step', () => {
    const r = rand(SEED);
    const seen = { approved: 0, declined: 0, withdrawn: 0, preApproved: 0, staffDecided: 0, reloads: 0, switchedOff: 0, steps: 0 };
    for (let g = 0; g < GAMES; g++) {
      const seed = int(r, 1, 2 ** 31);
      const startOff = r() < 0.15;
      let s = createInitialState(seed, P, { onboarding: !startOff });
      let decidedBeforeOff: Set<string> | null = startOff ? new Set() : null;
      const switchOffDay = !startOff && r() < 0.2 ? int(r, 3, DAYS - 2) : null;
      const hireDay = r() < 0.4 ? int(r, 2, 8) : null;
      const setup = pick(r, UNDERWRITER_SETUPS);
      const style = { approve: r(), decline: r() };
      // Some players leave every application to lapse, so withdrawal is reached however the draws fall.
      const lapse = r() < 0.15;
      const reloadDay = r() < 0.3 ? int(r, 4, DAYS - 1) : null;
      while (s.clock.day <= DAYS && s.bank.runEnd === null) {
        const where = `game ${g} seed ${seed} day ${s.clock.day} ${s.clock.msIntoDay}ms`;
        const day = s.clock.day;
        // The core jobs, done roughly, so the run survives long enough to grow.
        for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, r() < 0.85 ? 'approvePayment' : 'declinePayment', { paymentId: p.id }).state;
        for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id }).state;
        if (s.clock.msIntoDay >= DAY_MS - 8_000 && s.settlement.lastRunDay !== day) s = run(s, 'runSettlement', {}).state;
        // The player's own call on what waits.
        for (const a of lapse ? [] : pendingApplications(s)) {
          const roll = r();
          if (roll < style.approve * 0.3) s = run(s, 'approveApplication', { applicationId: a.id, reserve: pick(r, P.reserves.choices) }).state;
          else if (roll < style.approve * 0.3 + style.decline * 0.15) s = run(s, 'declineApplication', { applicationId: a.id }).state;
        }
        if (hireDay !== null && day >= hireDay && s.staff.members.length === 0) {
          if (s.staff.unlocked === null) s = unlockHiring(s, { day, minute: minuteOfDay(s.clock, P.clock) }, 'coreJobs', P).state;
          const c = s.staff.candidates.find((x) => x.role === 'underwriter');
          if (c !== undefined) {
            const hired = run(s, 'hire', { candidateId: c.id });
            s = hired.state;
            const m = s.staff.members.find((x) => x.role === 'underwriter');
            if (m !== undefined && setup !== null) s = run(s, 'setRules', { staffId: m.id, rules: setup }).state;
          }
        }
        if (switchOffDay !== null && day >= switchOffDay && decidedBeforeOff === null) {
          decidedBeforeOff = new Set(onboardingOf(s).applications.filter((a) => a.decision !== null).map((a) => a.id));
          s = setOnboardingEnabled(s, false, P).state;
          seen.switchedOff++;
        }
        if (reloadDay !== null && day === reloadDay && s.clock.msIntoDay < 6_000) {
          const loaded = readSave(serialiseSave(s, { build: 'sweep', generation: 1 }, P));
          if (!loaded.ok) throw new Error(`${where}: ${loaded.reason}`);
          expect(pendingApplications(loaded.state), where).toEqual(pendingApplications(s));
          // Played on a day, the reloaded game and the one never saved agree (P7).
          const a = tick(s, DAY_MS, P).state;
          const b = tick(loaded.state, DAY_MS, P).state;
          expect(b.merchants, where).toEqual(a.merchants);
          expect(pendingApplications(b), where).toEqual(pendingApplications(a));
          expect(balances(b), where).toEqual(balances(a));
          s = loaded.state;
          seen.reloads++;
        }
        s = tick(s, int(r, 1_000, 9_000), P).state;
        seen.steps++;
        check(s, decidedBeforeOff, where);
      }
      for (const a of onboardingOf(s).applications as Application[]) {
        if (a.status === 'withdrawn') seen.withdrawn++;
        else if (a.decision?.by === 'preApproved') seen.preApproved++;
        else if (a.decision !== null && a.decision.by !== 'player') seen.staffDecided++;
        else if (a.status === 'approved') seen.approved++;
        else if (a.status === 'declined') seen.declined++;
      }
    }
    // The sweep reached every path it claims to cover.
    for (const [k, v] of Object.entries(seen)) expect(v, k).toBeGreaterThan(0);
    console.log(`onboarding sweep seed ${SEED}: ${JSON.stringify(seen)}`);
  }, 600_000);
});
