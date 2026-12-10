// Merchant onboarding (R42, R81). Merchants apply at the open on a timetable while there is room;
// each application shows the business type and its risk category, months trading, the website and
// stock check, the director check, and the expected monthly volume and average ticket, and hides
// whether the applicant is sound. The player approves it with a reserve setting, and the merchant
// starts sending payments the next business day, or declines it. One nobody decides is withdrawn at
// the cutoff `openDays` after it arrived. With onboarding switched off, applications arrive
// pre-approved with their type's starting reserve.
import { describe, expect, it } from 'vitest';
import { MERCHANT_TYPE_IDS, PARAMS, type OnboardingParams, type Params, type ReserveSetting } from '../../src/params/params.ts';
import { gameStateSchema } from '../../src/save/schema/state.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { applyCommand, replay, tick, type Command, type Input, type SimEvent } from '../../src/sim/core.ts';
import { trialBalance } from '../../src/sim/ledger.ts';
import {
  approveApplication,
  createOnboarding,
  endOnboardingDay,
  expectedMonthlyVolume,
  merchantProfileOf,
  merchantsCounted,
  onboardingOf,
  onboardingParamsErrors,
  pendingApplications,
  setOnboardingEnabled,
  startOnboardingDay,
  type Application,
} from '../../src/sim/onboarding.ts';
import { NAME_PREFIXES, NAME_SUFFIXES } from '../../src/sim/names.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { compactState, foldThroughDay } from '../../src/save/compact.ts';
import { createCommandFactory, createStore } from '../../src/app/dispatch.ts';
import { createRunEnd } from '../../src/app/rewind.ts';
import { steady, withoutBank } from './steady.ts';

const P = steady(withoutBank(PARAMS));
const DAY_MS = P.clock.realMsPerBusinessDay;
const withOnboarding = (over: Partial<OnboardingParams>, base: Params = P): Params => ({ ...base, onboarding: { ...base.onboarding, ...over } });

let ids = 0;
function run(s: GameState, type: Command['type'], payload: unknown, p: Params = P): { state: GameState; events: readonly SimEvent[] } {
  return applyCommand(s, { id: `ob${++ids}`, type, payload } as Command, p);
}
const rejection = (r: { events: readonly SimEvent[] }) => (r.events.find((e) => e.type === 'commandRejected') as { reason: string } | undefined)?.reason ?? null;

/** Plays on to the open of the next business day. */
function nextOpen(s: GameState, p: Params = P): { state: GameState; events: SimEvent[] } {
  return { ...tick(s, DAY_MS - s.clock.msIntoDay, p) } as { state: GameState; events: SimEvent[] };
}

/** Plays on to the open of `day`. */
function toDay(s: GameState, day: number, p: Params = P): GameState {
  let state = s;
  while (state.clock.day < day) state = nextOpen(state, p).state;
  return state;
}

const ROLLING_5: ReserveSetting = { kind: 'rolling', bps: 500 };

describe('applications arrive (R42)', () => {
  it('first at the open of day 2, then one at the open every 2 business days', () => {
    let s = createInitialState(3, P);
    expect(onboardingOf(s)).toMatchObject({ enabled: true, applications: [], nextDay: 2, nextId: 1 });
    s = toDay(s, 2);
    expect(s.onboarding?.applications.map((a) => [a.id, a.arrivedDay, a.expiresDay])).toEqual([['app-1', 2, 5]]);
    s = toDay(s, 3);
    expect(s.onboarding?.applications).toHaveLength(1);
    const day4 = nextOpen(s);
    expect(day4.events).toContainEqual({ type: 'applicationArrived', applicationId: 'app-2', day: 4 });
    expect(day4.state.onboarding?.applications.map((a) => [a.id, a.arrivedDay, a.expiresDay])).toEqual([
      ['app-1', 2, 5],
      ['app-2', 4, 7],
    ]);
    expect(day4.state.onboarding?.nextDay).toBe(6);
  });

  it('arrives at the open itself, before any payment of the day', () => {
    const s = toDay(createInitialState(3, P), 2);
    expect(s.clock.msIntoDay).toBe(0);
    expect(pendingApplications(s)).toHaveLength(1);
  });

  it('only while fewer than maxMerchants are trading, starting or applying, and a skipped day is not made up', () => {
    // Two merchants trade from the start.
    const s = createInitialState(3, P);
    expect(merchantsCounted(s)).toBe(2);
    const full = startOnboardingDay(s, 2, withOnboarding({ maxMerchants: 2 }));
    expect(full.events).toEqual([]);
    expect(full.state.onboarding?.applications).toEqual([]);
    expect(full.state.onboarding?.nextDay).toBe(4);
    const room = startOnboardingDay(s, 2, withOnboarding({ maxMerchants: 3 }));
    expect(room.events).toEqual([{ type: 'applicationArrived', applicationId: 'app-1', day: 2 }]);
    expect(merchantsCounted(room.state)).toBe(3);
    // The one waiting counts: no room for another.
    const again = startOnboardingDay(room.state, 4, withOnboarding({ maxMerchants: 3 }));
    expect(again.state.onboarding?.applications).toHaveLength(1);
    expect(again.state.onboarding?.nextDay).toBe(6);
  });

  it('does nothing before its day, and arrives on it', () => {
    const s = createInitialState(3, withOnboarding({ firstApplicationDay: 5 }));
    expect(startOnboardingDay(s, 4, withOnboarding({ firstApplicationDay: 5 })).state).toBe(s);
    expect(startOnboardingDay(s, 5, withOnboarding({ firstApplicationDay: 5 })).events).toHaveLength(1);
  });

  it('draws from its own stream, so the payments a game sends are the same with or without applications', () => {
    const on = toDay(createInitialState(11, P), 3);
    const none = toDay(createInitialState(11, withOnboarding({ firstApplicationDay: 999 })), 3, withOnboarding({ firstApplicationDay: 999 }));
    expect(pendingApplications(on).length).toBeGreaterThan(0);
    expect(pendingApplications(none)).toEqual([]);
    expect(on.payments).toEqual(none.payments);
    expect(on.rng).toEqual(none.rng);
  });
});

describe('what an application shows (R42)', () => {
  it('the type and its risk category, months trading, the website and stock check, the director check, expected monthly volume and average ticket', () => {
    const a = pendingApplications(toDay(createInitialState(3, P), 2))[0];
    const type = P.merchants.types[a.type];
    expect(Object.keys(a.signals).sort()).toEqual(['averageTicketPence', 'directorCheck', 'expectedMonthlyVolumePence', 'monthsTrading', 'websiteCheck']);
    expect(a.signals.averageTicketPence).toBe(type.averageTicketPence);
    expect(a.signals.expectedMonthlyVolumePence).toBe(type.paymentsPerDay * type.averageTicketPence * 21);
    expect(['consistent', 'concerns']).toContain(a.signals.websiteCheck);
    expect(['clear', 'flagged']).toContain(a.signals.directorCheck);
    expect(a.signals.monthsTrading).toBeGreaterThanOrEqual(P.merchants.monthsTrading.min);
    expect(a.signals.monthsTrading).toBeLessThanOrEqual(P.merchants.monthsTrading.max);
  });

  it('expects a month of the type’s volume: payments a day times ticket times business days a month, exactly', () => {
    expect(expectedMonthlyVolume('cafe', P)).toBe(81_900);
    expect(expectedMonthlyVolume('electronics', P)).toBe(1_512_000);
    expect(expectedMonthlyVolume('subscriptions', P)).toBe(294_000);
    expect(expectedMonthlyVolume('cafe', withOnboarding({ businessDaysPerMonth: 22 }))).toBe(6 * 650 * 22);
  });

  it('hints at the hidden truth imperfectly: every check shows both ways for sound and unsound applicants, more often worrying for the unsound', () => {
    const tally = { sound: { n: 0, fresh: 0, website: 0, director: 0 }, unsound: { n: 0, fresh: 0, website: 0, director: 0 } };
    const types = new Set<string>();
    for (let seed = 1; seed <= 400; seed++) {
      const s = createInitialState(seed, P);
      const drawn = startOnboardingDay(s, 2, P).state;
      const a = pendingApplications(drawn)[0];
      types.add(a.type);
      const t = tally[a.truth.sound ? 'sound' : 'unsound'];
      t.n += 1;
      if (a.signals.monthsTrading < P.onboarding.newBusinessMonths) t.fresh += 1;
      if (a.signals.websiteCheck === 'concerns') t.website += 1;
      if (a.signals.directorCheck === 'flagged') t.director += 1;
    }
    expect([...types].sort()).toEqual([...MERCHANT_TYPE_IDS].sort());
    for (const key of ['fresh', 'website', 'director'] as const) {
      // No check is always right...
      expect(tally.sound[key]).toBeGreaterThan(0);
      expect(tally.sound[key]).toBeLessThan(tally.sound.n);
      expect(tally.unsound[key]).toBeGreaterThan(0);
      expect(tally.unsound[key]).toBeLessThan(tally.unsound.n);
      // ...but each worries more often about the unsound.
      expect(tally.unsound[key] / tally.unsound.n).toBeGreaterThan(tally.sound[key] / tally.sound.n);
    }
  });

  it('draws a new business’s months below newBusinessMonths and an established one’s at or above it', () => {
    const always = withOnboarding({ newBusiness: { soundBps: 9_999, unsoundBps: 9_999 } });
    const never = withOnboarding({ newBusiness: { soundBps: 1, unsoundBps: 1 } });
    for (let seed = 1; seed <= 40; seed++) {
      const fresh = pendingApplications(startOnboardingDay(createInitialState(seed, always), 2, always).state)[0];
      const old = pendingApplications(startOnboardingDay(createInitialState(seed, never), 2, never).state)[0];
      if (fresh.signals.monthsTrading >= 12) expect.fail(`seed ${seed}: a new business trading ${fresh.signals.monthsTrading} months`);
      if (old.signals.monthsTrading < 12) expect.fail(`seed ${seed}: an established business trading ${old.signals.monthsTrading} months`);
    }
  });
});

describe('approving with a reserve, and declining (R42)', () => {
  const at2 = () => toDay(createInitialState(3, P), 2);

  it('approves with the reserve picked: the merchant joins and sends payments from the next business day', () => {
    const s = at2();
    const a = pendingApplications(s)[0];
    const r = run(s, 'approveApplication', { applicationId: a.id, reserve: ROLLING_5 });
    expect(rejection(r)).toBeNull();
    const m = r.state.merchants[r.state.merchants.length - 1];
    expect(m).toEqual({
      id: 'm3',
      name: a.name,
      type: a.type,
      monthsTrading: a.signals.monthsTrading,
      firstPaymentDay: 3,
      satisfaction: P.merchants.satisfactionStart,
      status: 'active',
      leftDay: null,
      failedDay: null,
      reserve: ROLLING_5,
      profile: merchantProfileOf(a, P),
    });
    expect(r.events).toContainEqual({ type: 'applicationApproved', applicationId: a.id, merchantId: 'm3', by: 'player', firstPaymentDay: 3 });
    expect(r.state.onboarding?.applications[0]).toMatchObject({ status: 'approved', decision: { day: 2, by: 'player', action: 'approve', reserve: ROLLING_5, merchantId: 'm3' } });
    // None of its payments today, even played to the cutoff.
    const today = tick(r.state, DAY_MS - r.state.clock.msIntoDay - 1, P).state;
    expect(today.payments.items.filter((p) => p.merchantId === 'm3')).toEqual([]);
    expect([...today.payments.scheduled, ...today.payments.items].some((p) => p.merchantId === 'm3')).toBe(false);
    // From the next business day on, it sends them.
    const next = nextOpen(r.state).state;
    expect(next.clock.day).toBe(3);
    expect(next.payments.scheduled.filter((p) => p.merchantId === 'm3').length).toBeGreaterThan(0);
    expect(trialBalance(next.ledger)).toBe(0n);
  });

  it('holds its reserve from its payouts by the setting it was approved with', () => {
    const fixed: ReserveSetting = { kind: 'fixed', targetPence: 100_000 };
    const s = at2();
    const a = pendingApplications(s)[0];
    const r = run(s, 'approveApplication', { applicationId: a.id, reserve: fixed });
    expect(r.state.merchants.find((m) => m.id === 'm3')?.reserve).toEqual(fixed);
  });

  it('declines: no merchant joins, and the decision is kept', () => {
    const s = at2();
    const a = pendingApplications(s)[0];
    const r = run(s, 'declineApplication', { applicationId: a.id });
    expect(rejection(r)).toBeNull();
    expect(r.state.merchants).toEqual(s.merchants);
    expect(r.events).toContainEqual({ type: 'applicationDeclined', applicationId: a.id, by: 'player' });
    expect(r.state.onboarding?.applications[0]).toMatchObject({ status: 'declined', decision: { day: 2, by: 'player', action: 'decline', reserve: null, merchantId: null } });
    expect(pendingApplications(r.state)).toEqual([]);
  });

  it('gives an unsound merchant its hidden rates multiplied, capped at 100%, and a sound one its draws', () => {
    const a = pendingApplications(at2())[0];
    const sound = { ...a, truth: { sound: true }, profile: { fraudBps: 100, disputeBps: 40, refundBps: 77, failureBps: 4_000 } };
    expect(merchantProfileOf(sound, P)).toEqual({ fraudBps: 100, disputeBps: 40, refundBps: 77, failureBps: 4_000 });
    expect(merchantProfileOf({ ...sound, truth: { sound: false } }, P)).toEqual({ fraudBps: 300, disputeBps: 120, refundBps: 77, failureBps: 10_000 });
    expect(merchantProfileOf({ ...sound, truth: { sound: false }, profile: { ...sound.profile, failureBps: 3_333 } }, P).failureBps).toBe(9_999);
    expect(merchantProfileOf({ ...sound, truth: { sound: false }, profile: { ...sound.profile, failureBps: 3_334 } }, P).failureBps).toBe(10_000);
    // Rounded half up: 15 × 3 = 45; 5 × 2.5 = 12.5 → 13.
    expect(merchantProfileOf({ ...sound, truth: { sound: false }, profile: { ...sound.profile, fraudBps: 5 } }, withOnboarding({ unsoundRateMultipleBps: 25_000 })).fraudBps).toBe(13);
  });

  it('refuses an unknown or already decided application, a bad reserve and a bad payload', () => {
    const s = at2();
    const a = pendingApplications(s)[0];
    expect(rejection(run(s, 'approveApplication', { applicationId: 'app-9', reserve: ROLLING_5 }))).toBe('no application app-9');
    expect(rejection(run(s, 'declineApplication', { applicationId: 7 }))).toBe('application id must be text');
    expect(rejection(run(s, 'approveApplication', { applicationId: a.id, reserve: { kind: 'rolling', bps: 9_000 } }))).not.toBeNull();
    expect(rejection(run(s, 'approveApplication', { applicationId: a.id }))).toBe('approving takes an application id and a reserve setting');
    expect(rejection(run(s, 'approveApplication', { applicationId: a.id, reserve: ROLLING_5, extra: 1 }))).toBe('approving takes an application id and a reserve setting');
    expect(rejection(run(s, 'declineApplication', { applicationId: a.id, reserve: ROLLING_5 }))).toBe('declining takes an application id');
    const declined = run(s, 'declineApplication', { applicationId: a.id }).state;
    expect(rejection(run(declined, 'approveApplication', { applicationId: a.id, reserve: ROLLING_5 }))).toBe(`application ${a.id} is already declined`);
    const approved = run(s, 'approveApplication', { applicationId: a.id, reserve: ROLLING_5 }).state;
    expect(rejection(run(approved, 'declineApplication', { applicationId: a.id }))).toBe(`application ${a.id} is already approved`);
    expect(() => approveApplication(approved, a.id, ROLLING_5, 'player', P)).toThrow(RangeError);
  });

  it('applies a repeated command once (R21)', () => {
    const s = at2();
    const a = pendingApplications(s)[0];
    const command = { id: 'same', type: 'approveApplication', payload: { applicationId: a.id, reserve: ROLLING_5 } } as Command;
    const once = applyCommand(s, command, P);
    const twice = applyCommand(once.state, command, P);
    expect(twice.state).toBe(once.state);
    expect(twice.events).toEqual([{ type: 'commandIgnored', id: 'same', reason: 'already applied' }]);
    expect(once.state.merchants).toHaveLength(3);
  });
});

describe('an application nobody decides is withdrawn', () => {
  it('at the cutoff openDays after it arrived, not before', () => {
    let s = toDay(createInitialState(3, P), 5);
    // Day 5 open: app-1 (day 2) still waits until today's cutoff; app-2 (day 4) until day 7.
    expect(pendingApplications(s).map((a) => a.id)).toEqual(['app-1', 'app-2']);
    s = tick(s, DAY_MS - 1, P).state;
    expect(pendingApplications(s).map((a) => a.id)).toEqual(['app-1', 'app-2']);
    const cutoff = tick(s, 1, P);
    expect(cutoff.events).toContainEqual({ type: 'applicationWithdrawn', applicationId: 'app-1', day: 5 });
    expect(cutoff.events.filter((e) => e.type === 'applicationWithdrawn')).toHaveLength(1);
    expect(cutoff.state.onboarding?.applications.find((a) => a.id === 'app-1')?.status).toBe('withdrawn');
    // The cutoff ends the day, and day 6 opens with the next application.
    expect(cutoff.state.clock.day).toBe(6);
    expect(pendingApplications(cutoff.state).map((a) => a.id)).toEqual(['app-2', 'app-3']);
  });

  it('with openDays 0, at the cutoff of the day it arrived', () => {
    const p = withOnboarding({ openDays: 0 });
    const s = startOnboardingDay({ ...createInitialState(3, p), clock: { day: 2, msIntoDay: 0 } }, 2, p).state;
    expect(pendingApplications(s)[0].expiresDay).toBe(2);
    expect(endOnboardingDay(s, 1).events).toEqual([]);
    expect(endOnboardingDay(s, 2).events).toEqual([{ type: 'applicationWithdrawn', applicationId: 'app-1', day: 2 }]);
  });

  it('leaves a decided application as it was', () => {
    const s = toDay(createInitialState(3, P), 2);
    const declined = run(s, 'declineApplication', { applicationId: 'app-1' }).state;
    expect(endOnboardingDay(declined, 9).state).toBe(declined);
  });
});

describe('with onboarding off, merchants arrive pre-approved (R81)', () => {
  it('approves each application as it arrives, with its type’s starting reserve, and nothing waits', () => {
    let s = createInitialState(3, P, { onboarding: false });
    expect(onboardingOf(s).enabled).toBe(false);
    const day2 = nextOpen(s);
    s = day2.state;
    const a = s.onboarding?.applications[0] as Application;
    expect(a).toMatchObject({ status: 'approved', decision: { by: 'preApproved', action: 'approve', reserve: P.reserves.starting[a.type], merchantId: 'm3' } });
    expect(day2.events).toContainEqual({ type: 'applicationApproved', applicationId: a.id, merchantId: 'm3', by: 'preApproved', firstPaymentDay: 3 });
    expect(pendingApplications(s)).toEqual([]);
    expect(s.merchants.find((m) => m.id === 'm3')).toMatchObject({ firstPaymentDay: 3, reserve: P.reserves.starting[a.type], status: 'active' });
    // The player has nothing to decide.
    expect(rejection(run(s, 'declineApplication', { applicationId: a.id }))).toBe(`application ${a.id} is already approved`);
  });

  it('switched off with applications waiting, pre-approves them; switched on or left as it is, changes nothing', () => {
    const s = toDay(createInitialState(3, P), 4);
    expect(pendingApplications(s)).toHaveLength(2);
    const off = setOnboardingEnabled(s, false, P);
    expect(pendingApplications(off.state)).toEqual([]);
    expect(off.state.merchants.map((m) => m.id)).toEqual(['m1', 'm2', 'm3', 'm4']);
    expect(off.events.map((e) => e.type)).toEqual(['applicationApproved', 'applicationApproved']);
    expect(setOnboardingEnabled(s, true, P).state).toBe(s);
    expect(setOnboardingEnabled(off.state, false, P).state).toBe(off.state);
    const on = setOnboardingEnabled(off.state, true, P);
    expect(onboardingOf(on.state).enabled).toBe(true);
    expect(on.events).toEqual([]);
  });

  it('keeps the game playable end to end: the merchants grow, the books balance', () => {
    let s = createInitialState(5, P, { onboarding: false });
    for (let day = 0; day < 12; day++) {
      for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, 'approvePayment', { paymentId: p.id }).state;
      s = tick(s, DAY_MS / 2, P).state;
      if (s.settlement.lastRunDay !== s.clock.day) s = run(s, 'runSettlement', {}).state;
      s = tick(s, DAY_MS / 2, P).state;
    }
    expect(s.bank.runEnd).toBeNull();
    expect(s.merchants.length).toBeGreaterThan(2);
    expect(s.payments.items.some((p) => p.merchantId === 'm3')).toBe(true);
    expect(trialBalance(s.ledger)).toBe(0n);
  });
});

describe('a game saved before onboarding existed (R81, P9)', () => {
  it('loads with none, reads as on with nothing applied, and the first application comes at the next open', () => {
    const fresh = toDay(createInitialState(8, P), 3);
    const { onboarding: _dropped, ...old } = fresh;
    void _dropped;
    expect(gameStateSchema.check(old, 'state')).toBeNull();
    expect(onboardingOf(old as GameState)).toMatchObject({ enabled: true, applications: [], nextDay: 1, nextId: 1 });
    const next = nextOpen(old as GameState).state;
    expect(next.onboarding?.applications.map((a) => [a.id, a.arrivedDay])).toEqual([['app-1', 4]]);
  });

  it('plays the same whether it was saved and reloaded or not (P7)', () => {
    const { onboarding: _dropped, ...old } = toDay(createInitialState(8, P), 3);
    void _dropped;
    const straight = toDay(old as GameState, 7);
    const raw = serialiseSave(old as GameState, { build: 'b', generation: 1 }, P);
    const loaded = readSave(raw);
    if (!loaded.ok) throw new Error(loaded.reason);
    expect(toDay(loaded.state, 7)).toEqual(straight);
  });
});

describe('saving a game with applications (P7, P10)', () => {
  it('round-trips through a save, every application kept, and plays on the same', () => {
    let s = toDay(createInitialState(9, P), 4);
    s = run(s, 'approveApplication', { applicationId: 'app-1', reserve: ROLLING_5 }).state;
    const raw = serialiseSave(s, { build: 'b', generation: 1 }, P);
    const loaded = readSave(raw);
    if (!loaded.ok) throw new Error(loaded.reason);
    expect(loaded.state.onboarding).toEqual(s.onboarding);
    expect(toDay(loaded.state, 8)).toEqual(toDay(s, 8));
  });

  it('refuses an application with an unknown key or a bad check', () => {
    const s = toDay(createInitialState(9, P), 2);
    const a = pendingApplications(s)[0];
    const bad = (over: object) => ({ ...s, onboarding: { ...(s.onboarding as object), applications: [{ ...a, ...over }] } });
    expect(gameStateSchema.check(bad({}), 'state')).toBeNull();
    expect(gameStateSchema.check(bad({ extra: 1 }), 'state')).toContain('unknown key "extra"');
    expect(gameStateSchema.check(bad({ signals: { ...a.signals, websiteCheck: 'great' } }), 'state')).not.toBeNull();
    expect(gameStateSchema.check(bad({ status: 'lost' }), 'state')).not.toBeNull();
  });

  it('replays to the same game from the same seed and commands (P7, R20)', () => {
    const inputs: Input[] = [];
    for (let i = 0; i < 3; i++) inputs.push({ kind: 'tick', ms: DAY_MS });
    inputs.push({ kind: 'command', command: { id: 'a1', type: 'approveApplication', payload: { applicationId: 'app-1', reserve: ROLLING_5 } } });
    inputs.push({ kind: 'command', command: { id: 'd1', type: 'declineApplication', payload: { applicationId: 'app-2' } } });
    for (let i = 0; i < 4; i++) inputs.push({ kind: 'tick', ms: DAY_MS });
    const a = replay(21, inputs, P);
    expect(replay(21, inputs, P)).toEqual(a);
    expect(a.onboarding?.applications.slice(0, 2).map((x) => x.status)).toEqual(['approved', 'declined']);
    expect(a.payments.items.some((p) => p.merchantId === 'm3')).toBe(true);
  });
});

describe('the onboarding parameters', () => {
  it('are sound as shipped', () => {
    expect(onboardingParamsErrors(PARAMS)).toEqual([]);
    expect(createOnboarding(1, true, PARAMS)).toMatchObject({ enabled: true, applications: [], nextDay: 2, nextId: 1 });
  });

  it('refuse a check that is certain either way, a multiple below 100% and months outside the range', () => {
    const errors = (over: Partial<OnboardingParams>) => onboardingParamsErrors(withOnboarding(over, PARAMS));
    expect(errors({ websiteConcerns: { soundBps: 0, unsoundBps: 5_000 } })).toEqual(['websiteConcerns must be above 0 and below 10000 for sound and unsound applicants']);
    expect(errors({ websiteConcerns: { soundBps: 1, unsoundBps: 9_999 } })).toEqual([]);
    expect(errors({ directorFlagged: { soundBps: 500, unsoundBps: 10_000 } })).toEqual(['directorFlagged must be above 0 and below 10000 for sound and unsound applicants']);
    expect(errors({ unsoundRateMultipleBps: 9_999 })).toEqual(['unsoundRateMultipleBps must be at least 10000 (an unsound merchant is never safer)']);
    expect(errors({ unsoundRateMultipleBps: 10_000 })).toEqual([]);
    expect(errors({ newBusinessMonths: 3 })).toEqual(['newBusinessMonths must fall inside the months-trading range, above its least']);
    expect(errors({ newBusinessMonths: 4 })).toEqual([]);
    expect(errors({ newBusinessMonths: 60 })).toEqual([]);
    expect(errors({ newBusinessMonths: 61 })).toEqual(['newBusinessMonths must fall inside the months-trading range, above its least']);
    expect(errors({ unsoundBps: { cafe: 0, electronics: 4_000, subscriptions: 3_000 } })).toEqual(['unsoundBps must be above 0 and below 10000 for every type']);
    expect(errors({ typeWeights: { cafe: 0, electronics: 0, subscriptions: 0 } })).toEqual(['typeWeights must be whole numbers, not all 0']);
    expect(errors({ typeWeights: { cafe: 0, electronics: 0, subscriptions: 1 } })).toEqual([]);
    expect(errors({ everyDays: 0 })).toEqual(['everyDays must be whole business days from 1']);
    expect(errors({ openDays: -1 })).toEqual(['openDays must be whole business days, 0 or more']);
    expect(errors({ openDays: 0 })).toEqual([]);
    expect(errors({ everyDays: 1 })).toEqual([]);
    expect(errors({ maxMerchants: 0 })).toEqual(['maxMerchants must be a whole number from 1']);
    expect(errors({ maxMerchants: 1 })).toEqual([]);
    expect(errors({ firstApplicationDay: 0 })).toEqual(['firstApplicationDay must be a whole business day from 1']);
    expect(errors({ firstApplicationDay: 1 })).toEqual([]);
    expect(errors({ businessDaysPerMonth: 0 })).toEqual(['businessDaysPerMonth must be whole business days from 1']);
    expect(errors({ businessDaysPerMonth: 1 })).toEqual([]);
    expect(errors({ onePersonItemsPerDay: 0 })).toEqual(['onePersonItemsPerDay must be a whole number from 1']);
    expect(errors({ onePersonItemsPerDay: 1 })).toEqual([]);
    expect(errors({ openDays: 1.5 })).toEqual(['openDays must be whole business days, 0 or more']);
    expect(errors({ typeWeights: { cafe: -1, electronics: 1, subscriptions: 1 } })).toEqual(['typeWeights must be whole numbers, not all 0']);
    expect(errors({ unsoundBps: { cafe: 10_000, electronics: 4_000, subscriptions: 3_000 } })).toEqual(['unsoundBps must be above 0 and below 10000 for every type']);
    expect(errors({ unsoundBps: { cafe: 1, electronics: 9_999, subscriptions: 3_000 } })).toEqual([]);
    expect(errors({ newBusiness: { soundBps: 10_000, unsoundBps: 5_000 } })).toEqual(['newBusiness must be above 0 and below 10000 for sound and unsound applicants']);
    expect(errors({ newBusiness: { soundBps: 5_000, unsoundBps: 0 } })).toEqual(['newBusiness must be above 0 and below 10000 for sound and unsound applicants']);
  });

  it('draws only types with a free name, and none when every name is taken', () => {
    const s = createInitialState(3, P);
    const names = (type: 'cafe' | 'electronics' | 'subscriptions') => NAME_PREFIXES.flatMap((prefix) => NAME_SUFFIXES[type].map((suffix) => `${prefix} ${suffix}`));
    const taking = (types: readonly ('cafe' | 'electronics' | 'subscriptions')[]) => ({
      ...s,
      merchants: [...s.merchants, ...types.flatMap((t) => names(t)).map((name, i) => ({ ...s.merchants[0], id: `x${i}`, name, status: 'left' as const, leftDay: 1 }))],
    });
    const noCafe = taking(['cafe']);
    for (let seed = 1; seed <= 20; seed++) {
      const drawn = startOnboardingDay({ ...noCafe, onboarding: createOnboarding(seed, true, P) }, 2, P);
      expect(pendingApplications(drawn.state)[0].type).not.toBe('cafe');
    }
    const none = startOnboardingDay(taking(['cafe', 'electronics', 'subscriptions']), 2, P);
    expect(none.events).toEqual([]);
    expect(none.state.onboarding?.applications).toEqual([]);
    expect(none.state.onboarding?.nextDay).toBe(4);
  });

  it('draws only the types with a weight', () => {
    const p = withOnboarding({ typeWeights: { cafe: 0, electronics: 0, subscriptions: 1 } });
    for (let seed = 1; seed <= 20; seed++) expect(pendingApplications(startOnboardingDay(createInitialState(seed, p), 2, p).state)[0].type).toBe('subscriptions');
  });
});

describe('a save compacts old applications (R73)', () => {
  it('folds those decided or withdrawn on or before the horizon, and keeps the waiting, the recent and any a kept staff decision or escalation names', () => {
    let s = toDay(createInitialState(4, P), 30);
    const through = foldThroughDay(s, P);
    expect(through).toBeGreaterThan(5);
    const all = s.onboarding!.applications;
    // Every application so far was withdrawn: those whose day is past the horizon fold.
    const c = compactState(s, P);
    const kept = c.onboarding!.applications;
    expect(kept.map((a) => a.id)).toEqual(all.filter((a) => a.status === 'pending' || a.expiresDay > through).map((a) => a.id));
    expect(kept.length).toBeLessThan(all.length);
    // Withdrawn on the horizon (day 17) folds; withdrawn after it (day 19) stays.
    expect(through).toBe(17);
    const onEdge = all.find((a) => a.expiresDay === through)!;
    const after = all.find((a) => a.expiresDay === through + 2)!;
    expect([onEdge.status, after.status]).toEqual(['withdrawn', 'withdrawn']);
    expect(kept.some((a) => a.id === onEdge.id)).toBe(false);
    expect(kept.some((a) => a.id === after.id)).toBe(true);
    // An escalation still naming an old one keeps it.
    const old = all[0];
    s = { ...s, work: { ...s.work, escalations: [{ id: 'esc-1', decisionId: 'dec-1', staffId: 'staff-1', station: 'applications', itemId: old.id, day: 2, minute: 600, deadlineDay: 5, deadlineMinute: 1020 }] } };
    expect(compactState(s, P).onboarding!.applications.some((a) => a.id === old.id)).toBe(true);
    // Compacting again changes nothing, and the game plays on the same.
    expect(compactState(c, P)).toEqual(c);
    expect(toDay(c, 33).onboarding?.applications.at(-1)).toEqual(toDay(s, 33).onboarding?.applications.at(-1));
  });

  it('folds a decided one by the day it was decided, not the day it would have been withdrawn', () => {
    let s = toDay(createInitialState(4, P), 16);
    const app = pendingApplications(s).at(-1)!;
    expect([app.arrivedDay, app.expiresDay]).toEqual([16, 19]);
    s = run(s, 'declineApplication', { applicationId: app.id }).state;
    s = toDay(s, 30);
    expect(foldThroughDay(s, P)).toBe(17);
    expect(compactState(s, P).onboarding!.applications.some((a) => a.id === app.id)).toBe(false);
    // Decided the day after the horizon, it stays.
    let t = toDay(createInitialState(4, P), 18);
    const later = pendingApplications(t).at(-1)!;
    t = toDay(run(t, 'declineApplication', { applicationId: later.id }).state, 30);
    expect(compactState(t, P).onboarding!.applications.some((a) => a.id === later.id)).toBe(true);
  });

  it('leaves a game saved before onboarding existed without any', () => {
    const { onboarding: _dropped, ...old } = toDay(createInitialState(4, P), 30);
    void _dropped;
    expect('onboarding' in compactState(old as GameState, P)).toBe(false);
  });
});

describe('the shell gives each game the build’s onboarding flag (R81)', () => {
  it('a new game and a continued one take it: switched off, a continued game’s waiting applications are pre-approved', () => {
    const waiting = toDay(createInitialState(3, P), 4);
    expect(pendingApplications(waiting)).toHaveLength(2);
    const command = createCommandFactory('t');
    const off = createStore(createInitialState(1, P), P);
    createRunEnd(off, P, { newSeed: () => 5, command, onboarding: false }).restart(waiting);
    expect(pendingApplications(off.state)).toEqual([]);
    expect(onboardingOf(off.state).enabled).toBe(false);
    expect(off.state.merchants).toHaveLength(4);
    const on = createStore(createInitialState(1, P), P);
    const controls = createRunEnd(on, P, { newSeed: () => 5, command, onboarding: true });
    controls.restart(waiting);
    expect(on.state).toBe(waiting);
    // The default is on.
    const plain = createStore(createInitialState(1, P), P);
    createRunEnd(plain, P, { newSeed: () => 5, command }).restart(waiting);
    expect(plain.state).toBe(waiting);
  });
});
