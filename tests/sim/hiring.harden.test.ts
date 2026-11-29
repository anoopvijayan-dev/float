// Hardening checks for hiring, payroll and the founder loan (R41, R45, R47, P14, R18, R21), each
// against an independent oracle rather than the code's own arithmetic:
// - payLines over thousands of seeded cases, across pay periods 1–10 and salaries up to £10m, against
//   a BigInt half-up oracle, and a full period always pays the salary exactly;
// - two writers: two hire commands with different ids racing for one candidate hire them once;
// - a replay of the same inputs reaches the same state, hires and payroll included;
// - P14 under hostile garbage: random malformed commands and ticks never end the run before a hire;
// - payroll at the cash boundary: cash equal to the payroll pays it, a penny less ends the run.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { applyCommand, replay, tick, type Command, type Input } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { balance, trialBalance } from '../../src/sim/ledger.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { firstHireMade } from '../../src/sim/staff/hiring.ts';
import { payLines, runPayroll } from '../../src/sim/staff/payroll.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { member, setCash } from './bank.fixtures.ts';

const P = PARAMS;
const SEED = 20261130;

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

/** salary × days ÷ period, half-up, by BigInt long division (independent of mulDivHalfUp). */
function oracle(salary: number, days: number, period: number): number {
  const num = BigInt(salary) * BigInt(days);
  const den = BigInt(period);
  const q = num / den;
  const rem = num - q * den;
  return Number(rem * 2n >= den ? q + 1n : q);
}

describe(`payLines against a BigInt oracle (seed ${SEED}, 5000 cases)`, () => {
  it('pays each line salary × days ÷ period half-up, drops zero lines, and pays a full period exactly', () => {
    const r = rand(SEED);
    const CASES = 5000;
    const failures: string[] = [];
    let halves = 0;
    let dropped = 0;
    for (let k = 0; k < CASES && failures.length < 5; k++) {
      const period = int(r, 1, 10);
      const p: Params = { ...P, staff: { ...P.staff, payPeriodDays: period } };
      const day = period * int(r, 1, 20);
      const n = int(r, 1, 6);
      const members = Array.from({ length: n }, (_, i) =>
        member({ id: `m${i}`, hiredDay: int(r, 1, day + 2), salaryPence: r() < 0.2 ? int(r, 1, 9) : int(r, 1, 1_000_000_000) }),
      );
      const s0 = createInitialState(1, p);
      const s: GameState = { ...s0, staff: { ...s0.staff, members } };
      const from = day - period + 1;
      const want = members
        .filter((m) => m.hiredDay <= day)
        .map((m) => {
          const days = day - Math.max(m.hiredDay, from) + 1;
          if ((BigInt(m.salaryPence) * BigInt(days) * 2n) % BigInt(period) === 0n && (BigInt(m.salaryPence) * BigInt(days)) % BigInt(period) !== 0n) halves++;
          return { staffId: m.id, days, amount: oracle(m.salaryPence, days, period) };
        })
        .filter((l) => {
          if (l.amount === 0) dropped++;
          return l.amount > 0;
        });
      const got = payLines(s, day, p);
      if (JSON.stringify(got) !== JSON.stringify(want)) failures.push(`case ${k}: period ${period} day ${day} got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
      for (const l of got) {
        if (l.days < 1 || l.days > period) failures.push(`case ${k}: ${l.days} days in a ${period}-day period`);
        const m = members.find((x) => x.id === l.staffId);
        if (m !== undefined && l.days === period && l.amount !== m.salaryPence) failures.push(`case ${k}: full period paid ${l.amount} not ${m.salaryPence}`);
      }
    }
    console.log(`payLines sweep seed ${SEED}, ${CASES} cases: exact halves ${halves}, zero lines dropped ${dropped}`);
    expect(failures).toEqual([]);
    expect(halves).toBeGreaterThan(0);
    expect(dropped).toBeGreaterThan(0);
  });
});

/** A fresh game ticked until hiring unlocks at the cutoff of day 3. */
function unlockedGame(seed: number): GameState {
  let s = createInitialState(seed, P);
  for (let i = 0; i < 20_000 && s.staff.unlocked === null; i++) s = tick(s, 500, P).state;
  return s;
}

describe('two writers racing to hire (R21)', () => {
  it('hires a candidate once when two commands with different ids name them', () => {
    const s = unlockedGame(7);
    expect(s.staff.unlocked).not.toBeNull();
    const pick = s.staff.candidates[0].id;
    const a = applyCommand(s, { id: 'tab-a', type: 'hire', payload: { candidateId: pick } }, P);
    const b = applyCommand(a.state, { id: 'tab-b', type: 'hire', payload: { candidateId: pick } }, P);
    expect(a.events.some((e) => e.type === 'staffHired')).toBe(true);
    expect(b.events).toEqual([{ type: 'commandRejected', id: 'tab-b', reason: `no candidate ${pick}` }]);
    expect(b.state).toBe(a.state);
    expect(b.state.staff.members.map((m) => m.id)).toEqual([pick]);
    // Two slots on one slate: after the first hire the role's slate is redrawn with fresh ids, so a stale second pick cannot hire.
    const sameRole = s.staff.candidates.filter((c) => c.role === s.staff.candidates[0].role);
    if (sameRole.length > 1) {
      const c = applyCommand(a.state, { id: 'tab-c', type: 'hire', payload: { candidateId: sameRole[1].id } }, P);
      expect(c.events[0]).toMatchObject({ type: 'commandRejected' });
      expect(c.state.staff.members).toHaveLength(1);
    }
    // Ids never repeat, so a rejected stale id stays rejected.
    expect(new Set(b.state.staff.candidates.map((c) => c.id)).has(pick)).toBe(false);
  });
});

describe('replay of hiring and payroll', () => {
  it('reaches the same state from the same inputs, hires and paydays included', () => {
    const s = unlockedGame(11);
    const inputs: Input[] = [];
    // Tick to day 3's unlock the same way, then hire, then run to day 9.
    let probe = createInitialState(11, P);
    while (probe.staff.unlocked === null) {
      inputs.push({ kind: 'tick', ms: 500 });
      probe = tick(probe, 500, P).state;
    }
    inputs.push({ kind: 'command', command: { id: 'r1', type: 'hire', payload: { candidateId: s.staff.candidates[0].id } } as Command });
    for (let i = 0; i < 6 * 4; i++) inputs.push({ kind: 'tick', ms: P.clock.realMsPerBusinessDay / 4 });
    const one = replay(11, inputs, P);
    const two = replay(11, inputs, P);
    expect(one.staff.members).toHaveLength(1);
    expect(one.payroll.paydays.length).toBeGreaterThan(0);
    expect(JSON.stringify(two)).toBe(JSON.stringify(one));
  });
});

describe(`P14 under garbage commands (seed ${SEED + 1}, 200 games)`, () => {
  it('never ends the run, never leaves cash below zero, and never hires on malformed input', () => {
    const r = rand(SEED + 1);
    const GAMES = 200;
    const garbage: unknown[] = [
      null,
      undefined,
      1,
      'x',
      [],
      { candidateId: 1 },
      { candidateId: '' },
      { candidateId: 'staff-999999' },
      { candidateId: { toString: () => 'staff-1' } },
      { paymentId: 'nope' },
      { chargebackId: 'nope', evidence: 'all' },
      { x: 1 },
    ];
    const types = ['hire', 'dismissHirePrompt', 'approvePayment', 'declinePayment', 'holdPayment', 'acceptChargeback', 'fightChargeback', 'runSettlement', 'skipTutorial', 'endRun', '__proto__', 'constructor'];
    const failures: string[] = [];
    let commands = 0;
    let loans = 0;
    for (let g = 0; g < GAMES && failures.length < 5; g++) {
      const seed = int(r, 0, 2 ** 32 - 1);
      const types0 = Object.fromEntries(
        Object.entries(P.merchants.types).map(([k, t]) => [k, { ...t, fraudBps: { minBps: 2_000, maxBps: 5_000 } }]),
      ) as unknown as Params['merchants']['types'];
      const p: Params = { ...P, money: { ...P.money, startingCashPence: [1, 100, 10_000][int(r, 0, 2)] }, merchants: { ...P.merchants, types: types0 } };
      let s = createInitialState(seed, p, { tutorial: r() < 0.5 });
      for (let step = 0; step < 60; step++) {
        s = tick(s, int(r, 1, p.clock.realMsPerBusinessDay / 2), p).state;
        for (let c = int(r, 0, 3); c > 0; c--) {
          const cmd = { id: r() < 0.1 ? 'dup' : `g${g}-${step}-${c}`, type: types[int(r, 0, types.length - 1)], payload: garbage[int(r, 0, garbage.length - 1)] };
          s = applyCommand(s, cmd as unknown as Command, p).state;
          commands++;
        }
        // Valid play alongside, so losses arrive that only the founder loan can cover.
        for (const pay of authorisationQueue(s)) s = applyCommand(s, { id: `ok${g}-${step}-${pay.id}`, type: 'approvePayment', payload: { paymentId: pay.id } }, p).state;
        for (const c of disputesQueue(s)) s = applyCommand(s, { id: `ok${g}-${step}-${c.id}`, type: 'acceptChargeback', payload: { chargebackId: c.id } }, p).state;
        if (r() < 0.3) s = applyCommand(s, { id: `ok${g}-${step}-set`, type: 'runSettlement', payload: {} }, p).state;
        if (s.bank.runEnd !== null) failures.push(`game ${g} seed ${seed}: run ended on day ${s.clock.day} with no hire`);
        if (firstHireMade(s)) failures.push(`game ${g} seed ${seed}: a malformed command hired someone`);
        if (balance(s.ledger, 'cash') < 0) failures.push(`game ${g} seed ${seed}: cash below zero`);
        if (trialBalance(s.ledger) !== 0n) failures.push(`game ${g} seed ${seed}: ledger out of balance`);
        if (failures.length > 0) break;
      }
      loans += s.bank.founderLoans.length;
    }
    console.log(`P14 garbage sweep seed ${SEED + 1}, ${GAMES} games, ${commands} commands, ${loans} founder loans`);
    expect(failures).toEqual([]);
    expect(loans).toBeGreaterThan(0);
  });
});

describe('payroll at the cash boundary (R40, R47)', () => {
  const staffed = (cash: number): GameState => {
    const s = setCash(createInitialState(1, P), cash);
    return { ...s, clock: { day: 3, msIntoDay: 0 }, staff: { ...s.staff, members: [member({ id: 'a', hiredDay: 1, salaryPence: 60_000 })] } };
  };
  it('pays when cash equals the payroll, leaving cash at zero', () => {
    const r = runPayroll(staffed(60_000), 3, P);
    expect(balance(r.state.ledger, 'cash')).toBe(0);
    expect(r.state.bank.runEnd).toBeNull();
    expect(r.state.bank.founderLoans).toEqual([]);
  });
  it('ends the run with the payroll named when cash is a penny short, posting nothing', () => {
    const before = staffed(59_999);
    const r = runPayroll(before, 3, P);
    expect(r.state.bank.runEnd).not.toBeNull();
    expect(r.state.ledger).toBe(before.ledger);
    expect(r.state.payroll.paydays.at(-1)?.postingId).toBeNull();
    expect(JSON.stringify(r.state.bank.runEnd)).toContain('payroll');
  });
});
