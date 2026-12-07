// The tutorial a new game starts with (R61). Short prompts guide the player through each core job
// once: review a payment, respond to a chargeback, and run settlement. A new game opens on a
// welcome prompt that says what is coming and offers to skip it all. Each job's prompt is raised by
// the game when its job is first there to do, one at a time, and no game time passes while one shows
// (R16): `tick` plays no time while a prompt is up, and stops at the moment one is raised. A prompt
// closes when the player dismisses it or does its job; the player can skip the whole tutorial at
// any time. A job done before its prompt comes needs no prompt.
//
// So that a chargeback arrives by day 2, the first payment the player approves in the tutorial is
// charged back the next business day (the parameters' delay), at the open. A fraudulent payment is
// charged back for fraud as always; a genuine one becomes one its cardholder disputes, for a
// non-fraud reason drawn as usual. Either way it never arrives on the day of approval or after the
// window closes, and fraud is never claimed on a genuine payment (P3).

import type { Params, TutorialParams } from '../params/params.ts';
import { minuteOfDay } from './clock.ts';
import { disputesQueue } from './disputes.ts';
import { authorisationQueue, type Payment } from './payments.ts';
import type { GameState } from './state.ts';

export const TUTORIAL_STEPS = ['reviewPayment', 'respondChargeback', 'runSettlement'] as const;

export type TutorialStep = (typeof TUTORIAL_STEPS)[number];

/** The welcome a new game opens on, then a prompt for each step. */
export type TutorialPrompt = 'welcome' | TutorialStep;

export const TUTORIAL_PROMPTS: readonly TutorialPrompt[] = Object.freeze(['welcome', ...TUTORIAL_STEPS]);

/** `waiting`: not prompted yet; `prompted`: its prompt has shown; `done`: the player did the job; `skipped`: the tutorial was skipped first. */
export type StepStatus = 'waiting' | 'prompted' | 'done' | 'skipped';

export interface TutorialState {
  /** False when the game has no tutorial, or once it is skipped or every step is done. */
  readonly active: boolean;
  readonly steps: { readonly [S in TutorialStep]: StepStatus };
  /** The prompt showing now, or null. Game time stops while one shows. */
  readonly prompt: TutorialPrompt | null;
  /** The payment whose chargeback the tutorial brought forward, once one is approved. */
  readonly chargebackPaymentId: string | null;
}

export type TutorialEvent =
  | { readonly type: 'tutorialPrompted'; readonly step: TutorialStep }
  | { readonly type: 'tutorialPromptDismissed'; readonly step: TutorialPrompt }
  | { readonly type: 'tutorialStepDone'; readonly step: TutorialStep }
  | { readonly type: 'tutorialSkipped' }
  | { readonly type: 'tutorialFinished' };

const ALL = (status: StepStatus) => ({ reviewPayment: status, respondChargeback: status, runSettlement: status });

/** No tutorial: no prompts, and nothing brought forward. */
export const TUTORIAL_OFF: TutorialState = Object.freeze({ active: false, steps: Object.freeze(ALL('skipped')), prompt: null, chargebackPaymentId: null });

/** The tutorial a new game starts with: the welcome showing, and every step waiting. */
export const TUTORIAL_START: TutorialState = Object.freeze({ active: true, steps: Object.freeze(ALL('waiting')), prompt: 'welcome', chargebackPaymentId: null });

export interface PromptText {
  readonly heading: string;
  readonly body: string;
  /** The station whose job the prompt is about, or null for the welcome. */
  readonly station: 'authorisation' | 'disputes' | 'settlement' | null;
}

/** The words each prompt says, short enough for the notice slot, and the station it is about. */
export const PROMPTS: { readonly [S in TutorialPrompt]: PromptText } = Object.freeze({
  welcome: {
    heading: 'Your first day',
    body:
      'You run a small payments company from your garage. Three short prompts show you each job once: review a payment, answer a chargeback, run settlement. ' +
      'The clock stops while a prompt shows.',
    station: null,
  },
  reviewPayment: {
    heading: 'Review a payment',
    body:
      'A payment is waiting in the Authorisation queue. Read its signals: card age, card country against IP country, 3-D Secure, the risk score. ' +
      'Approve it to earn your margin, decline it as fraud, or hold it until later today.',
    station: 'authorisation',
  },
  respondChargeback: {
    heading: 'Respond to a chargeback',
    body:
      'A cardholder’s bank has charged back a payment you approved. The amount and the fee have already left your cash. ' +
      'Open Disputes: accept the loss, or fight it with evidence the merchant can supply, before the evidence deadline.',
    station: 'disputes',
  },
  runSettlement: {
    heading: 'Run settlement',
    body:
      'Before the 17:00 cutoff, run today’s settlement batch. It pays the merchants for today’s captures, less fees and their reserve, on the next business day. ' +
      'Miss the cutoff and their payouts are late.',
    station: 'settlement',
  },
});

/** Every way the tutorial parameters break the tutorial; empty when they are sound. */
export function tutorialParamsErrors(p: TutorialParams, params: Pick<Params, 'clock' | 'disputes'>): string[] {
  const errors: string[] = [];
  const { openMinute, cutoffMinute } = params.clock;
  if (!Number.isSafeInteger(p.settlementPromptMinute) || p.settlementPromptMinute < openMinute || p.settlementPromptMinute >= cutoffMinute) {
    errors.push('settlementPromptMinute must be a whole minute from the open to before the cutoff');
  }
  if (!Number.isSafeInteger(p.chargebackDelayDays) || p.chargebackDelayDays < 1 || p.chargebackDelayDays > params.disputes.windowDays) {
    errors.push('chargebackDelayDays must be whole business days from 1 to disputes.windowDays');
  }
  return errors;
}

/** Whether a tutorial prompt is showing, so no game time passes (R16). */
export function tutorialPaused(state: GameState): boolean {
  return state.tutorial.active && state.tutorial.prompt !== null;
}

/** The real milliseconds into the day at which the clock first shows `minute`. */
export function msAtMinute(minute: number, params: Params): number {
  const c = params.clock;
  const span = c.cutoffMinute - c.openMinute;
  return Math.ceil(((minute - c.openMinute) * c.realMsPerBusinessDay) / span);
}

function due(state: GameState, step: TutorialStep, params: Params): boolean {
  if (state.tutorial.steps[step] !== 'waiting') return false;
  switch (step) {
    case 'reviewPayment':
      return authorisationQueue(state).length > 0;
    case 'respondChargeback':
      return disputesQueue(state).length > 0;
    case 'runSettlement':
      return state.settlement.lastRunDay !== state.clock.day && minuteOfDay(state.clock, params.clock) >= params.tutorial.settlementPromptMinute;
  }
}

/** Raises the first prompt whose job is there to do, when none is showing. */
export function raisePrompt(state: GameState, params: Params): { state: GameState; events: TutorialEvent[] } {
  const t = state.tutorial;
  if (!t.active || t.prompt !== null || state.bank.runEnd !== null) return { state, events: [] };
  const step = TUTORIAL_STEPS.find((s) => due(state, s, params));
  if (step === undefined) return { state, events: [] };
  return {
    state: { ...state, tutorial: { ...t, prompt: step, steps: { ...t.steps, [step]: 'prompted' } } },
    events: [{ type: 'tutorialPrompted', step }],
  };
}

/**
 * How many more real milliseconds today until a prompt could be raised by time alone (a payment
 * arriving in an empty queue, or the settlement prompt's minute), or null when none will be today.
 * `tick` stops there, so a prompt shows the moment its job comes and no time runs past it.
 */
export function msToNextPrompt(state: GameState, params: Params): number | null {
  const t = state.tutorial;
  if (!t.active || t.prompt !== null) return null;
  const at = state.clock.msIntoDay;
  const points: number[] = [];
  if (t.steps.reviewPayment === 'waiting' && authorisationQueue(state).length === 0 && state.payments.scheduled.length > 0) {
    // A payment arrives in the step that passes its arrival time.
    points.push(state.payments.scheduled[0].arrivalMs + 1);
  }
  if (t.steps.runSettlement === 'waiting' && state.settlement.lastRunDay !== state.clock.day) points.push(msAtMinute(params.tutorial.settlementPromptMinute, params));
  const ahead = points.filter((p) => p > at).map((p) => p - at);
  return ahead.length === 0 ? null : Math.min(...ahead);
}

function finishIfDone(t: TutorialState, events: TutorialEvent[]): TutorialState {
  if (!t.active || TUTORIAL_STEPS.some((s) => t.steps[s] === 'waiting' || t.steps[s] === 'prompted')) return t;
  events.push({ type: 'tutorialFinished' });
  return { ...t, active: false, prompt: null };
}

/** The player did a step's job: the step is done, and its prompt closes if it was showing. */
export function jobDone(state: GameState, step: TutorialStep): { state: GameState; events: TutorialEvent[] } {
  const t = state.tutorial;
  if (!t.active || t.steps[step] === 'done' || t.steps[step] === 'skipped') return { state, events: [] };
  const events: TutorialEvent[] = [{ type: 'tutorialStepDone', step }];
  const next = finishIfDone({ ...t, prompt: t.prompt === step ? null : t.prompt, steps: { ...t.steps, [step]: 'done' } }, events);
  return { state: { ...state, tutorial: next }, events };
}

/** Why the prompt for `step` cannot be dismissed now, or null when it can. */
export function dismissError(state: GameState, step: unknown): string | null {
  if (typeof step !== 'string' || !(TUTORIAL_PROMPTS as readonly string[]).includes(step)) return 'step must be a tutorial prompt';
  if (!state.tutorial.active || state.tutorial.prompt !== step) return `no ${step} prompt is showing`;
  return null;
}

/** Closes the prompt showing; its step waits for the player to do the job. Check `dismissError` first. */
export function dismissPrompt(state: GameState, step: TutorialPrompt): { state: GameState; events: TutorialEvent[] } {
  const error = dismissError(state, step);
  if (error !== null) throw new RangeError(error);
  return { state: { ...state, tutorial: { ...state.tutorial, prompt: null } }, events: [{ type: 'tutorialPromptDismissed', step }] };
}

/** Skips the rest of the tutorial: no more prompts, and nothing more brought forward. */
export function skipTutorial(state: GameState): { state: GameState; events: TutorialEvent[] } {
  const t = state.tutorial;
  if (!t.active) return { state, events: [] };
  const steps = { ...t.steps };
  for (const s of TUTORIAL_STEPS) if (steps[s] === 'waiting' || steps[s] === 'prompted') steps[s] = 'skipped';
  return { state: { ...state, tutorial: { ...t, active: false, prompt: null, steps } }, events: [{ type: 'tutorialSkipped' }] };
}

/**
 * Whether the tutorial brings this just-approved payment's chargeback forward: it is the first
 * approved while the chargeback step still waits for its job.
 */
export function bringsChargebackForward(state: GameState): boolean {
  const t = state.tutorial;
  return t.active && t.chargebackPaymentId === null && (t.steps.respondChargeback === 'waiting' || t.steps.respondChargeback === 'prompted');
}

/** A genuine payment the tutorial charges back becomes one its cardholder disputes; a fraudulent one is left as it is. */
export function tutorialTruth(payment: Payment): Payment {
  return payment.truth.fraudulent || payment.truth.disputed ? payment : { ...payment, truth: { ...payment.truth, disputed: true } };
}

/**
 * Moves the just-scheduled chargeback on `paymentId` to the open `chargebackDelayDays` after its
 * approval, and records the payment as the tutorial's. It raises no event: when a chargeback will
 * come is hidden from the player until it arrives.
 */
export function bringChargebackForward(state: GameState, paymentId: string, params: Params): GameState {
  const scheduled = state.disputes.scheduled.find((s) => s.paymentId === paymentId);
  if (scheduled === undefined) throw new RangeError(`no chargeback scheduled on ${paymentId}`);
  const arrivalDay = scheduled.approvedDay + params.tutorial.chargebackDelayDays;
  return {
    ...state,
    disputes: { ...state.disputes, scheduled: state.disputes.scheduled.map((s) => (s === scheduled ? { ...s, arrivalDay } : s)) },
    tutorial: { ...state.tutorial, chargebackPaymentId: paymentId },
  };
}
