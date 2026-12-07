// The tutorial (R61, R16): short prompts a new game raises for each core job once (review a
// payment, respond to a chargeback that arrives by day 2, run settlement), each dismissable and
// the whole skippable; no game time passes while a prompt shows; the first payment approved in the
// tutorial is charged back at the open of day 2, within the rules P3 sets.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, replay, tick, type Command, type Input, type SimEvent } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import {
  bringsChargebackForward,
  dismissError,
  jobDone,
  PROMPTS,
  TUTORIAL_OFF,
  TUTORIAL_START,
  TUTORIAL_STEPS,
  msAtMinute,
  msToNextPrompt,
  raisePrompt,
  tutorialParamsErrors,
  tutorialPaused,
  tutorialTruth,
} from '../../src/sim/tutorial.ts';

const P = PARAMS;
const DAY_MS = P.clock.realMsPerBusinessDay;
const PROMPT_MS = msAtMinute(P.tutorial.settlementPromptMinute, P);

let ids = 0;
function run(s: GameState, c: Omit<Command, 'id'>, p: Params = P): { state: GameState; events: readonly SimEvent[] } {
  return applyCommand(s, { id: `tu${++ids}`, ...c } as Command, p);
}
function applied(s: GameState, c: Omit<Command, 'id'>, p: Params = P): GameState {
  const result = run(s, c, p);
  const rejected = result.events.find((e) => e.type === 'commandRejected');
  if (rejected !== undefined) throw new Error(`rejected: ${JSON.stringify(rejected)}`);
  return result.state;
}
const types = (events: readonly SimEvent[]) => events.map((e) => e.type);
const tutorialEvents = (events: readonly SimEvent[]) => events.filter((e) => e.type.startsWith('tutorial'));

function newGame(seed: number): GameState {
  return createInitialState(seed, P, { tutorial: true });
}

/** A new game with its welcome dismissed: day 1 at 09:00, the clock free to run. */
function welcomed(seed: number): GameState {
  return applied(newGame(seed), { type: 'dismissTutorialPrompt', payload: { step: 'welcome' } });
}

/** The tutorial as a new game starts it, but with no prompt showing. */
const RUNNING = { ...TUTORIAL_START, prompt: null };

/** Ticks one step at a time, dismissing nothing, until `until` holds or the day ends. */
function tickUntil(s: GameState, until: (s: GameState) => boolean, stepMs = 50): GameState {
  let state = s;
  for (let i = 0; i < 100_000 && !until(state); i++) state = tick(state, stepMs, P).state;
  if (!until(state)) throw new Error('never reached');
  return state;
}

/** The new game ticked to its first prompt: the first payment in the queue. */
function atReviewPrompt(seed: number): GameState {
  return tickUntil(welcomed(seed), (s) => s.tutorial.prompt !== null);
}

describe('a new game and the tutorial', () => {
  it('opens on the welcome with every step waiting in a game with the tutorial, and is off otherwise', () => {
    expect(newGame(1).tutorial).toEqual({
      active: true,
      steps: { reviewPayment: 'waiting', respondChargeback: 'waiting', runSettlement: 'waiting' },
      prompt: 'welcome',
      chargebackPaymentId: null,
    });
    expect(createInitialState(1, P).tutorial).toBe(TUTORIAL_OFF);
    expect(TUTORIAL_OFF.active).toBe(false);
    expect(TUTORIAL_START.active).toBe(true);
    expect(TUTORIAL_STEPS).toEqual(['reviewPayment', 'respondChargeback', 'runSettlement']);
  });

  it('has a short prompt for each core job, each about its station', () => {
    expect(PROMPTS.reviewPayment.station).toBe('authorisation');
    expect(PROMPTS.respondChargeback.station).toBe('disputes');
    expect(PROMPTS.runSettlement.station).toBe('settlement');
    expect(PROMPTS.welcome.station).toBeNull();
    for (const step of ['welcome', ...TUTORIAL_STEPS] as const) {
      expect(PROMPTS[step].heading.length).toBeGreaterThan(0);
      // Short: fits the notice slot on a phone.
      expect(PROMPTS[step].body.length).toBeLessThanOrEqual(240);
    }
  });

  it('plays no time while the welcome shows; dismissing it starts the clock at 09:00 with no prompt', () => {
    const s = newGame(1);
    expect(tutorialPaused(s)).toBe(true);
    for (const ms of [1, 50, DAY_MS]) expect(tick(s, ms, P).state).toBe(s);
    const r = run(s, { type: 'dismissTutorialPrompt', payload: { step: 'welcome' } });
    expect(tutorialEvents(r.events)).toEqual([{ type: 'tutorialPromptDismissed', step: 'welcome' }]);
    expect(r.state.tutorial.prompt).toBeNull();
    expect(r.state.tutorial.steps).toEqual(s.tutorial.steps);
    expect(r.state.clock).toEqual({ day: 1, msIntoDay: 0 });
    expect(tick(r.state, 1, P).state.clock.msIntoDay).toBe(1);
  });

  it('raises no prompt in a game without the tutorial', () => {
    let s = createInitialState(1, P);
    const events: SimEvent[] = [];
    for (let i = 0; i < 3; i++) {
      const r = tick(s, DAY_MS / 2, P);
      s = r.state;
      events.push(...r.events);
    }
    expect(tutorialEvents(events)).toEqual([]);
    expect(s.clock).toEqual({ day: 2, msIntoDay: DAY_MS / 2 });
  });
});

describe('review a payment (R61)', () => {
  it('shows the prompt the moment the first payment arrives, and plays no time past it', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const start = welcomed(seed);
      const first = start.payments.scheduled[0];
      const r = tick(start, DAY_MS - 1, P);
      expect(r.state.tutorial.prompt).toBe('reviewPayment');
      expect(r.state.tutorial.steps.reviewPayment).toBe('prompted');
      // The payment arrives in the step that passes its arrival time; the clock stops just there.
      expect(r.state.clock).toEqual({ day: 1, msIntoDay: first.arrivalMs + 1 });
      expect(authorisationQueue(r.state).map((p) => p.id)).toEqual([first.id]);
      expect(tutorialEvents(r.events)).toEqual([{ type: 'tutorialPrompted', step: 'reviewPayment' }]);
      expect(types(r.events)).toEqual(['paymentArrived', 'tutorialPrompted']);
    }
  });

  it('stops no time before the first payment: a tick that ends before it plays in full', () => {
    const start = welcomed(3);
    const arrival = start.payments.scheduled[0].arrivalMs;
    const before = tick(start, arrival, P).state;
    expect(before.clock.msIntoDay).toBe(arrival);
    expect(before.tutorial.prompt).toBeNull();
    expect(msToNextPrompt(before, P)).toBe(1);
    expect(tick(before, 1, P).state.tutorial.prompt).toBe('reviewPayment');
  });

  it('plays no game time at all while the prompt shows (R16)', () => {
    const s = atReviewPrompt(5);
    expect(tutorialPaused(s)).toBe(true);
    for (const ms of [1, 50, 60_000, DAY_MS, 5 * DAY_MS]) {
      const r = tick(s, ms, P);
      expect(r.state).toBe(s);
      expect(r.events).toEqual([]);
    }
  });

  it('dismissing it lets time run again and leaves the job to do; it never shows again', () => {
    const s = atReviewPrompt(5);
    const dismissed = run(s, { type: 'dismissTutorialPrompt', payload: { step: 'reviewPayment' } });
    expect(tutorialEvents(dismissed.events)).toEqual([{ type: 'tutorialPromptDismissed', step: 'reviewPayment' }]);
    expect(dismissed.state.tutorial.prompt).toBeNull();
    expect(dismissed.state.tutorial.steps.reviewPayment).toBe('prompted');
    expect(tutorialPaused(dismissed.state)).toBe(false);
    const later = tick(dismissed.state, 1_000, P);
    expect(later.state.clock.msIntoDay).toBe(s.clock.msIntoDay + 1_000);
    expect(later.state.tutorial.prompt).toBeNull();
  });

  it('refuses to dismiss a prompt that is not showing', () => {
    const s = atReviewPrompt(5);
    for (const step of ['runSettlement', 'respondChargeback', 'nonsense', 3]) {
      const r = run(s, { type: 'dismissTutorialPrompt', payload: { step } } as unknown as Omit<Command, 'id'>);
      expect(r.state).toBe(s);
      expect(types(r.events)).toEqual(['commandRejected']);
    }
    const r = run(s, { type: 'dismissTutorialPrompt', payload: null } as unknown as Omit<Command, 'id'>);
    expect(types(r.events)).toEqual(['commandRejected']);
    const gone = applied(s, { type: 'dismissTutorialPrompt', payload: { step: 'reviewPayment' } });
    expect(types(run(gone, { type: 'dismissTutorialPrompt', payload: { step: 'reviewPayment' } }).events)).toEqual(['commandRejected']);
  });

  it('a double tap on its button dismisses once (R21)', () => {
    const s = atReviewPrompt(5);
    const c = { id: 'same', type: 'dismissTutorialPrompt', payload: { step: 'reviewPayment' } } as Command;
    const once = applyCommand(s, c, P).state;
    const twice = applyCommand(once, c, P);
    expect(twice.state).toBe(once);
    expect(types(twice.events)).toEqual(['commandIgnored']);
  });

  for (const type of ['approvePayment', 'declinePayment', 'holdPayment'] as const) {
    it(`${type} does the job: the step is done and its prompt closes`, () => {
      const s = atReviewPrompt(7);
      const paymentId = authorisationQueue(s)[0].id;
      const r = run(s, { type, payload: { paymentId } });
      expect(r.state.tutorial.steps.reviewPayment).toBe('done');
      expect(r.state.tutorial.prompt).toBeNull();
      expect(tutorialEvents(r.events)).toEqual([{ type: 'tutorialStepDone', step: 'reviewPayment' }]);
      expect(r.state.tutorial.active).toBe(true);
    });
  }

  it('is not prompted again once done, on any later day', () => {
    const s = atReviewPrompt(7);
    let t = applied(s, { type: 'declinePayment', payload: { paymentId: authorisationQueue(s)[0].id } });
    const events: SimEvent[] = [];
    for (let i = 0; i < 6; i++) {
      const r = tick(t, DAY_MS / 2, P);
      t = r.state;
      events.push(...r.events);
      if (t.tutorial.prompt !== null) t = applied(t, { type: 'dismissTutorialPrompt', payload: { step: t.tutorial.prompt } });
    }
    expect(events.filter((e) => e.type === 'tutorialPrompted' && e.step === 'reviewPayment')).toEqual([]);
  });
});

describe('run settlement (R61)', () => {
  it('works out the real time at which the clock first shows a minute', () => {
    expect(msAtMinute(P.clock.openMinute, P)).toBe(0);
    expect(msAtMinute(541, P)).toBe(250);
    expect(msAtMinute(15 * 60, P)).toBe(90_000);
    expect(PROMPT_MS).toBe(90_000);
    expect(minuteOfDay({ day: 1, msIntoDay: 249 }, P.clock)).toBe(540);
    expect(minuteOfDay({ day: 1, msIntoDay: 250 }, P.clock)).toBe(541);
    // A business day whose minutes do not divide its milliseconds rounds up to the first ms showing the minute.
    const odd = { ...P, clock: { ...P.clock, realMsPerBusinessDay: 1_000 } };
    expect(msAtMinute(541, odd)).toBe(3);
    expect(minuteOfDay({ day: 1, msIntoDay: 2 }, odd.clock)).toBe(540);
    expect(minuteOfDay({ day: 1, msIntoDay: 3 }, odd.clock)).toBe(541);
  });

  it('prompts at 15:00 exactly on day 1 when settlement has not run, and not a millisecond before', () => {
    let s = atReviewPrompt(9);
    s = applied(s, { type: 'approvePayment', payload: { paymentId: authorisationQueue(s)[0].id } });
    const before = tick(s, PROMPT_MS - 1 - s.clock.msIntoDay, P).state;
    expect(before.clock.msIntoDay).toBe(PROMPT_MS - 1);
    expect(minuteOfDay(before.clock, P.clock)).toBe(899);
    expect(before.tutorial.prompt).toBeNull();
    const r = tick(before, 30_000, P);
    expect(r.state.tutorial.prompt).toBe('runSettlement');
    expect(r.state.clock).toEqual({ day: 1, msIntoDay: PROMPT_MS });
    expect(minuteOfDay(r.state.clock, P.clock)).toBe(900);
    expect(r.events.filter((e) => e.type === 'tutorialPrompted')).toEqual([{ type: 'tutorialPrompted', step: 'runSettlement' }]);
  });

  it('running settlement does the job and closes its prompt', () => {
    let s = atReviewPrompt(9);
    s = applied(s, { type: 'approvePayment', payload: { paymentId: authorisationQueue(s)[0].id } });
    s = tickUntil(s, (t) => t.tutorial.prompt === 'runSettlement');
    const r = run(s, { type: 'runSettlement', payload: {} });
    expect(r.state.tutorial.steps.runSettlement).toBe('done');
    expect(r.state.tutorial.prompt).toBeNull();
    expect(tutorialEvents(r.events)).toEqual([{ type: 'tutorialStepDone', step: 'runSettlement' }]);
  });

  it('needs no prompt when settlement already ran today before 15:00', () => {
    let s = atReviewPrompt(9);
    s = applied(s, { type: 'approvePayment', payload: { paymentId: authorisationQueue(s)[0].id } });
    s = applied(s, { type: 'runSettlement', payload: {} });
    expect(s.tutorial.steps.runSettlement).toBe('done');
    const r = tick(s, DAY_MS - s.clock.msIntoDay - 1, P);
    expect(r.events.filter((e) => e.type === 'tutorialPrompted')).toEqual([]);
    expect(r.state.clock.msIntoDay).toBe(DAY_MS - 1);
  });

  it('prompts on a later day at 15:00 if day 1 had no prompt to show it, and plays the rest of day 1 in full', () => {
    // Settlement run on day 1, then that step put back to waiting: day 1 has no settlement prompt, day 2 does.
    let s = atReviewPrompt(9);
    s = applied(s, { type: 'declinePayment', payload: { paymentId: authorisationQueue(s)[0].id } });
    s = applied(s, { type: 'runSettlement', payload: {} });
    s = { ...s, tutorial: { ...s.tutorial, steps: { ...s.tutorial.steps, runSettlement: 'waiting' } } };
    expect(msToNextPrompt(s, P)).toBeNull();
    s = tick(s, DAY_MS - s.clock.msIntoDay, P).state;
    expect(s.clock).toEqual({ day: 2, msIntoDay: 0 });
    s = tickUntil(s, (t) => t.tutorial.prompt === 'runSettlement' || t.clock.day > 2, 1_000);
    expect(s.clock).toEqual({ day: 2, msIntoDay: PROMPT_MS });
  });
});

/** A scripted player: approves the first payment when prompted, dismisses the settlement prompt and runs it. */
function playToChargeback(seed: number): { approvedId: string; state: GameState; events: SimEvent[] } {
  let s = atReviewPrompt(seed);
  const approvedId = authorisationQueue(s)[0].id;
  s = applied(s, { type: 'approvePayment', payload: { paymentId: approvedId } });
  const events: SimEvent[] = [];
  for (let i = 0; i < 10_000 && s.tutorial.prompt !== 'respondChargeback'; i++) {
    if (s.tutorial.prompt === 'runSettlement') s = applied(s, { type: 'runSettlement', payload: {} });
    const r = tick(s, 1_000, P);
    s = r.state;
    events.push(...r.events);
  }
  return { approvedId, state: s, events };
}

describe('respond to a chargeback that arrives by day 2 (R61, P3)', () => {
  it('charges back the first payment approved on day 1 at the open of day 2, and prompts there', () => {
    let fraud = 0;
    let genuine = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const { approvedId, state, events } = playToChargeback(seed);
      const payment = state.payments.items.find((p) => p.id === approvedId);
      if (payment === undefined) throw new Error('no payment');
      expect(state.tutorial.chargebackPaymentId).toBe(approvedId);
      expect(state.tutorial.prompt).toBe('respondChargeback');
      expect(state.clock).toEqual({ day: 2, msIntoDay: 0 });
      const mine = state.disputes.items.filter((c) => c.paymentId === approvedId);
      expect(mine).toHaveLength(1);
      const cb = mine[0];
      expect(cb.arrivedDay).toBe(2);
      expect(cb.approvedBy.day).toBe(1);
      expect(disputesQueue(state).map((c) => c.id)).toContain(cb.id);
      // P3: never on the day of approval, never after the window, never fraud on a genuine payment.
      expect(cb.arrivedDay).toBeGreaterThan(cb.approvedBy.day);
      expect(cb.arrivedDay - cb.approvedBy.day).toBeLessThanOrEqual(P.disputes.windowDays);
      if (payment.truth.fraudulent) {
        fraud++;
        expect(cb.reason).toBe('fraud');
      } else {
        genuine++;
        expect(cb.reason).not.toBe('fraud');
        expect(payment.truth.disputed).toBe(true);
      }
      // Its own prompt comes once, after the chargeback arrives.
      const prompted = events.filter((e) => e.type === 'tutorialPrompted' && e.step === 'respondChargeback');
      expect(prompted).toHaveLength(1);
      expect(events.findIndex((e) => e.type === 'chargebackArrived' && e.paymentId === approvedId)).toBeLessThan(events.indexOf(prompted[0]));
      // A disputed genuine payment is never refunded too.
      expect(state.refunds.scheduled.some((r) => r.paymentId === approvedId)).toBe(false);
    }
    expect(fraud).toBeGreaterThan(0);
    expect(genuine).toBeGreaterThan(0);
  });

  it('brings forward only the first approved payment', () => {
    let s = atReviewPrompt(11);
    const first = authorisationQueue(s)[0].id;
    s = applied(s, { type: 'approvePayment', payload: { paymentId: first } });
    const off = { ...s, tutorial: TUTORIAL_OFF };
    s = tickUntil(s, (t) => authorisationQueue(t).length > 0 || t.tutorial.prompt !== null);
    const second = authorisationQueue(s)[0]?.id;
    if (second === undefined) throw new Error('no second payment');
    const withTutorial = applied(s, { type: 'approvePayment', payload: { paymentId: second } });
    const withoutTutorial = applied({ ...s, tutorial: { ...s.tutorial, active: false } }, { type: 'approvePayment', payload: { paymentId: second } });
    expect(withTutorial.disputes).toEqual(withoutTutorial.disputes);
    expect(withTutorial.tutorial.chargebackPaymentId).toBe(first);
    expect(off.tutorial.chargebackPaymentId).toBeNull();
  });

  it('a declined first payment brings nothing forward; the first approval after it does', () => {
    let s = atReviewPrompt(11);
    s = applied(s, { type: 'declinePayment', payload: { paymentId: authorisationQueue(s)[0].id } });
    expect(s.tutorial.chargebackPaymentId).toBeNull();
    s = tickUntil(s, (t) => authorisationQueue(t).length > 0);
    const id = authorisationQueue(s)[0].id;
    s = applied(s, { type: 'approvePayment', payload: { paymentId: id } });
    expect(s.tutorial.chargebackPaymentId).toBe(id);
    expect(s.disputes.scheduled.find((c) => c.paymentId === id)?.arrivalDay).toBe(s.clock.day + P.tutorial.chargebackDelayDays);
  });

  it('uses the delay the parameters set', () => {
    const p = { ...P, tutorial: { ...P.tutorial, chargebackDelayDays: 3 } };
    let s = tickUntil(welcomed(13), (t) => t.tutorial.prompt !== null);
    const id = authorisationQueue(s)[0].id;
    s = applied(s, { type: 'approvePayment', payload: { paymentId: id } }, p);
    expect(s.disputes.scheduled.find((c) => c.paymentId === id)?.arrivalDay).toBe(4);
  });

  for (const type of ['acceptChargeback', 'fightChargeback'] as const) {
    it(`${type} does the job and closes its prompt`, () => {
      const { state } = playToChargeback(15);
      const cb = disputesQueue(state).find((c) => c.available.length > 0);
      if (cb === undefined) throw new Error('no chargeback with evidence');
      const payload = type === 'acceptChargeback' ? { chargebackId: cb.id } : { chargebackId: cb.id, evidence: cb.available };
      const r = run(state, { type, payload } as Omit<Command, 'id'>);
      expect(r.state.tutorial.prompt).toBeNull();
      expect(r.state.tutorial.steps.respondChargeback).toBe('done');
    });
  }

  it('prompts on any chargeback that arrives first, even one the tutorial did not bring forward', () => {
    // A game whose tutorial starts only after a payment was approved, so nothing is brought forward:
    // approve each payment as it comes until one is charged back by its own fate.
    let s = createInitialState(17, P);
    let scheduled: GameState['disputes']['scheduled'][number] | undefined;
    for (let i = 0; i < 200 && scheduled === undefined; i++) {
      s = tickUntil(s, (t) => authorisationQueue(t).length > 0);
      const id = authorisationQueue(s)[0].id;
      s = applied(s, { type: 'approvePayment', payload: { paymentId: id } });
      scheduled = s.disputes.scheduled.find((c) => c.paymentId === id);
    }
    if (scheduled === undefined) throw new Error('no payment charged back');
    expect(s.disputes.items).toEqual([]);
    s = { ...s, tutorial: { ...RUNNING, steps: { ...RUNNING.steps, reviewPayment: 'done', runSettlement: 'done' } } };
    s = tickUntil(s, (t) => t.tutorial.prompt !== null, 1_000);
    expect(s.tutorial.prompt).toBe('respondChargeback');
    expect(s.clock).toEqual({ day: scheduled.arrivalDay, msIntoDay: 0 });
  });
});

describe('one prompt at a time', () => {
  it('shows the first due prompt; the next due one shows as soon as it is dismissed', () => {
    // At 15:30 with payments waiting, both the review and the settlement prompts are due.
    let s = createInitialState(19, P);
    s = tick(s, msAtMinute(15 * 60 + 30, P), P).state;
    expect(authorisationQueue(s).length).toBeGreaterThan(0);
    s = { ...s, tutorial: RUNNING };
    const first = raisePrompt(s, P);
    expect(first.state.tutorial.prompt).toBe('reviewPayment');
    expect(raisePrompt(first.state, P).state).toBe(first.state);
    const r = run(first.state, { type: 'dismissTutorialPrompt', payload: { step: 'reviewPayment' } });
    expect(tutorialEvents(r.events)).toEqual([
      { type: 'tutorialPromptDismissed', step: 'reviewPayment' },
      { type: 'tutorialPrompted', step: 'runSettlement' },
    ]);
    expect(r.state.tutorial.prompt).toBe('runSettlement');
    expect(r.state.tutorial.steps).toEqual({ reviewPayment: 'prompted', respondChargeback: 'waiting', runSettlement: 'prompted' });
  });

  it('a tick raises a prompt whose job is already there before any time passes', () => {
    let s = createInitialState(19, P);
    s = tick(s, 20_000, P).state;
    expect(authorisationQueue(s).length).toBeGreaterThan(0);
    s = { ...s, tutorial: RUNNING };
    const r = tick(s, 5_000, P);
    expect(r.state.clock).toEqual(s.clock);
    expect(r.state.tutorial.prompt).toBe('reviewPayment');
    expect(r.events).toEqual([{ type: 'tutorialPrompted', step: 'reviewPayment' }]);
  });
});

describe('skipping and finishing', () => {
  it('skips it all from the welcome', () => {
    const r = run(newGame(21), { type: 'skipTutorial', payload: {} });
    expect(r.state.tutorial).toEqual({ active: false, steps: { reviewPayment: 'skipped', respondChargeback: 'skipped', runSettlement: 'skipped' }, prompt: null, chargebackPaymentId: null });
    expect(tick(r.state, 1_000, P).state.clock.msIntoDay).toBe(1_000);
  });

  it('skips the rest at any time: the prompt closes, time runs, no prompt comes again and nothing is brought forward', () => {
    const s = atReviewPrompt(21);
    const r = run(s, { type: 'skipTutorial', payload: {} });
    expect(tutorialEvents(r.events)).toEqual([{ type: 'tutorialSkipped' }]);
    expect(r.state.tutorial).toEqual({ active: false, steps: { reviewPayment: 'skipped', respondChargeback: 'skipped', runSettlement: 'skipped' }, prompt: null, chargebackPaymentId: null });
    // The same game played on with the tutorial off from here: identical.
    const off = { ...s, tutorial: TUTORIAL_OFF };
    let a = applied(r.state, { type: 'approvePayment', payload: { paymentId: authorisationQueue(s)[0].id } });
    let b = applied(off, { type: 'approvePayment', payload: { paymentId: authorisationQueue(s)[0].id } });
    const events: SimEvent[] = [];
    for (let i = 0; i < 4; i++) {
      const ra = tick(a, DAY_MS / 2, P);
      a = ra.state;
      b = tick(b, DAY_MS / 2, P).state;
      events.push(...ra.events);
    }
    expect(tutorialEvents(events)).toEqual([]);
    expect(a.disputes).toEqual(b.disputes);
    expect(a.clock).toEqual(b.clock);
  });

  it('keeps steps already done as done when skipped', () => {
    let s = atReviewPrompt(21);
    s = applied(s, { type: 'holdPayment', payload: { paymentId: authorisationQueue(s)[0].id } });
    s = applied(s, { type: 'skipTutorial', payload: {} });
    expect(s.tutorial.steps).toEqual({ reviewPayment: 'done', respondChargeback: 'skipped', runSettlement: 'skipped' });
  });

  it('refuses to skip a tutorial that is not running, or with options', () => {
    const off = createInitialState(1, P);
    const r = run(off, { type: 'skipTutorial', payload: {} });
    expect(r.state).toBe(off);
    expect(types(r.events)).toEqual(['commandRejected']);
    const on = newGame(1);
    expect(types(run(on, { type: 'skipTutorial', payload: { all: true } } as unknown as Omit<Command, 'id'>).events)).toEqual(['commandRejected']);
  });

  it('finishes once each job is done: inactive, and the prompt closed', () => {
    const { state } = playToChargeback(23);
    expect(state.tutorial.steps.reviewPayment).toBe('done');
    expect(state.tutorial.steps.runSettlement).toBe('done');
    const r = run(state, { type: 'acceptChargeback', payload: { chargebackId: disputesQueue(state)[0].id } });
    expect(tutorialEvents(r.events)).toEqual([{ type: 'tutorialStepDone', step: 'respondChargeback' }, { type: 'tutorialFinished' }]);
    expect(r.state.tutorial.active).toBe(false);
    expect(r.state.tutorial.prompt).toBeNull();
    expect(r.state.tutorial.steps).toEqual({ reviewPayment: 'done', respondChargeback: 'done', runSettlement: 'done' });
  });

  it('does not finish while one step is only prompted', () => {
    let s = atReviewPrompt(23);
    s = applied(s, { type: 'dismissTutorialPrompt', payload: { step: 'reviewPayment' } });
    s = { ...s, tutorial: { ...s.tutorial, steps: { ...s.tutorial.steps, respondChargeback: 'done' } } };
    const r = run(s, { type: 'runSettlement', payload: {} });
    expect(r.state.tutorial.active).toBe(true);
    expect(types(r.events)).not.toContain('tutorialFinished');
  });
});

describe('the run with a tutorial is deterministic (R20)', () => {
  it('plays the same game from the same seed and inputs', () => {
    const inputs: Input[] = [
      { kind: 'command', command: { id: 'w', type: 'dismissTutorialPrompt', payload: { step: 'welcome' } } },
      { kind: 'tick', ms: DAY_MS - 1 },
      { kind: 'command', command: { id: 'a', type: 'dismissTutorialPrompt', payload: { step: 'reviewPayment' } } },
      { kind: 'tick', ms: DAY_MS },
      { kind: 'tick', ms: DAY_MS },
    ];
    expect(replay(31, inputs, P, { tutorial: true })).toEqual(replay(31, inputs, P, { tutorial: true }));
  });
});

describe('tutorial parameters', () => {
  it('are sound as shipped', () => {
    expect(tutorialParamsErrors(P.tutorial, P)).toEqual([]);
  });

  it('take the settlement prompt from the open to the minute before the cutoff', () => {
    const at = (m: number) => tutorialParamsErrors({ ...P.tutorial, settlementPromptMinute: m }, P);
    const err = ['settlementPromptMinute must be a whole minute from the open to before the cutoff'];
    expect(at(P.clock.openMinute)).toEqual([]);
    expect(at(P.clock.cutoffMinute - 1)).toEqual([]);
    expect(at(P.clock.openMinute - 1)).toEqual(err);
    expect(at(P.clock.cutoffMinute)).toEqual(err);
    expect(at(900.5)).toEqual(err);
  });

  it('take the chargeback delay from 1 business day to the chargeback window', () => {
    const at = (d: number) => tutorialParamsErrors({ ...P.tutorial, chargebackDelayDays: d }, P);
    const err = ['chargebackDelayDays must be whole business days from 1 to disputes.windowDays'];
    expect(at(1)).toEqual([]);
    expect(at(P.disputes.windowDays)).toEqual([]);
    expect(at(0)).toEqual(err);
    expect(at(P.disputes.windowDays + 1)).toEqual(err);
    expect(at(1.5)).toEqual(err);
  });

  it('ship the values R61 asks for: a chargeback by day 2, a settlement prompt before the cutoff', () => {
    expect(P.tutorial.chargebackDelayDays).toBe(1);
    expect(P.tutorial.settlementPromptMinute).toBe(15 * 60);
  });
});

describe('the rules behind each decision', () => {
  const at = (over: Partial<GameState['tutorial']>, s: GameState = newGame(1)): GameState => ({ ...s, tutorial: { ...RUNNING, ...over } });

  it('brings a chargeback forward only while the tutorial runs, none is brought forward yet, and the chargeback job is still to do', () => {
    const steps = (respondChargeback: GameState['tutorial']['steps']['respondChargeback']) => ({ ...RUNNING.steps, respondChargeback });
    expect(bringsChargebackForward(at({}))).toBe(true);
    expect(bringsChargebackForward(at({ steps: steps('prompted') }))).toBe(true);
    expect(bringsChargebackForward(at({ steps: steps('done') }))).toBe(false);
    expect(bringsChargebackForward(at({ steps: steps('skipped') }))).toBe(false);
    expect(bringsChargebackForward(at({ chargebackPaymentId: 'pay-1' }))).toBe(false);
    expect(bringsChargebackForward(at({ active: false }))).toBe(false);
  });

  it('makes a genuine payment a disputed one, and leaves fraud and disputed payments as they are', () => {
    const s = welcomed(1);
    const p = tick(s, DAY_MS - 1, P).state.payments.items[0];
    const genuine = { ...p, truth: { fraudulent: false, disputed: false } };
    expect(tutorialTruth(genuine).truth).toEqual({ fraudulent: false, disputed: true });
    const fraud = { ...p, truth: { fraudulent: true, disputed: false } };
    expect(tutorialTruth(fraud)).toBe(fraud);
    const disputed = { ...p, truth: { fraudulent: false, disputed: true } };
    expect(tutorialTruth(disputed)).toBe(disputed);
  });

  it('counts a job once: a step already done or skipped raises nothing', () => {
    const s = at({ steps: { ...RUNNING.steps, reviewPayment: 'done' } });
    expect(jobDone(s, 'reviewPayment')).toEqual({ state: s, events: [] });
    const skipped = at({ steps: { ...RUNNING.steps, reviewPayment: 'skipped' } });
    expect(jobDone(skipped, 'reviewPayment')).toEqual({ state: skipped, events: [] });
    const off = at({ active: false });
    expect(jobDone(off, 'reviewPayment')).toEqual({ state: off, events: [] });
    // A job done while another prompt shows leaves that prompt showing.
    const other = at({ prompt: 'runSettlement' });
    expect(jobDone(other, 'reviewPayment').state.tutorial.prompt).toBe('runSettlement');
  });

  it('a second decision does nothing more for the tutorial', () => {
    let s = atReviewPrompt(7);
    s = applied(s, { type: 'declinePayment', payload: { paymentId: authorisationQueue(s)[0].id } });
    s = tickUntil(s, (t) => authorisationQueue(t).length > 0);
    const r = run(s, { type: 'declinePayment', payload: { paymentId: authorisationQueue(s)[0].id } });
    expect(tutorialEvents(r.events)).toEqual([]);
  });

  it('raises no prompt and pauses nothing once the run has ended or the tutorial is off', () => {
    const s = tick(createInitialState(19, P), 20_000, P).state;
    expect(authorisationQueue(s).length).toBeGreaterThan(0);
    const ended = { ...s, tutorial: RUNNING, bank: { ...s.bank, runEnd: { day: 1 } as unknown as GameState['bank']['runEnd'] } };
    expect(raisePrompt(ended, P).state).toBe(ended);
    const off = { ...s, tutorial: { ...RUNNING, active: false } };
    expect(raisePrompt(off, P).state).toBe(off);
    expect(tutorialPaused({ ...s, tutorial: { ...RUNNING, active: false, prompt: 'reviewPayment' } })).toBe(false);
    expect(dismissError({ ...s, tutorial: { ...RUNNING, active: false, prompt: 'reviewPayment' } }, 'reviewPayment')).toBe('no reviewPayment prompt is showing');
    expect(dismissError({ ...s, tutorial: { ...RUNNING, prompt: 'reviewPayment' } }, 'reviewPayment')).toBeNull();
  });
});
