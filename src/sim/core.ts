// The core boundary: commands (each with an id, a type and a payload) and elapsed time go in; new
// state and domain events come out. The core never reads the DOM, the wall clock, storage or
// Math.random, and it never changes the state it is given, so the same seed and the same inputs
// always give the same game (R20) and a repeated command id changes nothing (R21).

import type { EvidenceKind, Params, ReserveSetting } from '../params/params.ts';
import { checkCash, reviewPeriod, settleCollateral, type BankEvent } from './bank.ts';
import { advanceClock, minuteOfDay, msToCutoff, type ClockEvent } from './clock.ts';
import { acceptChargeback, arriveChargebacks, endDisputesDay, fightChargeback, parseEvidence, resolveFights, responseError, scheduleChargeback, type Chargeback, type DisputeEvent } from './disputes.ts';
import { startMerchantsDay, type MerchantEvent } from './merchants.ts';
import { applicationError, approveApplication, declineApplication, endOnboardingDay, startOnboardingDay, type OnboardingEvent } from './onboarding.ts';
import { makeDueRefunds, scheduleRefund, type RefundEvent } from './refunds.ts';
import { arrivePayments, decidePayment, decisionError, endPaymentsDay, scheduleDay, withdrawPayments, type PaymentAction, type PaymentEvent } from './payments.ts';
import { acceptPrearb, contestWins, endPrearbDay, fightPrearb, findPrearb, prearbError, resolvePrearbFights, type PrearbEvent } from './prearb.ts';
import { breakError, resolveBreaks } from './recon.ts';
import { changeReserve, parseReserveSetting, releaseDueHolds, reserveChangeError } from './reserves.ts';
import { endSettlementDay, payDuePayouts, runSettlement, settlementError, type SettlementEvent } from './settlement.ts';
import { dismissHirePrompt, hire, hireError, noteJob, unlockAtDayEnd, type CoreJob, type StaffEvent } from './staff/hiring.ts';
import { finishCoaching, giveBackError, giveQueueBack, noteIncidents, respond, responseError as incidentResponseError, type IncidentEvent, type IncidentResponseKind } from './staff/incidents.ts';
import { dismissOfficePrompt, moveError, moveToOffice, officeOf, reachMilestone, type OfficeEvent } from './staff/milestone.ts';
import { runPayroll, type PayrollEvent } from './staff/payroll.ts';
import type { RuleSet, RuleStation } from './staff/rules.ts';
import { msToNextWork, noteMissedDeadlines, parseSetRules, setRules, workStaff, type WorkEvent } from './staff/work.ts';
import { createInitialState, type GameState, type NewGameOptions } from './state.ts';
import { keepPlaying, keepPlayingError, noteFirstIncident, noteFirstReview, stageFirstMistakeChargeback, startFirstMistake, type StoryEvent } from './story.ts';
import {
  bringChargebackForward,
  bringsChargebackForward,
  dismissError,
  dismissPrompt,
  jobDone,
  msToNextPrompt,
  raisePrompt,
  skipTutorial,
  tutorialPaused,
  tutorialTruth,
  type TutorialEvent,
  type TutorialPrompt,
  type TutorialStep,
} from './tutorial.ts';

export const MAX_COMMAND_ID_LENGTH = 64;
export const MAX_COMPANY_NAME_LENGTH = 40;

export type CommandPayloads = {
  setCompanyName: { readonly name: string };
  approvePayment: { readonly paymentId: string };
  declinePayment: { readonly paymentId: string };
  holdPayment: { readonly paymentId: string };
  runSettlement: Readonly<Record<string, never>>;
  /** Resolve a reconciliation break with the network: the payout it holds is paid at the next open (R34). */
  resolveBreak: { readonly breakId: string };
  setReserve: { readonly merchantId: string; readonly reserve: ReserveSetting };
  acceptChargeback: { readonly chargebackId: string };
  fightChargeback: { readonly chargebackId: string; readonly evidence: readonly EvidenceKind[] };
  /** Accept a pre-arbitration case: the amount leaves cash again, with no fee (R29). */
  acceptPrearb: { readonly caseId: string };
  /** Fight a pre-arbitration case once more, for good: a loss costs the amount and the larger fee (R29). */
  fightPrearb: { readonly caseId: string; readonly evidence: readonly EvidenceKind[] };
  dismissTutorialPrompt: { readonly step: TutorialPrompt };
  skipTutorial: Readonly<Record<string, never>>;
  hire: { readonly candidateId: string };
  dismissHirePrompt: Readonly<Record<string, never>>;
  /** Move from the garage to the office, once the growth milestone has offered it (R56). */
  moveToOffice: Readonly<Record<string, never>>;
  /** Put the office move off: the prompt closes and the offer stands. */
  dismissOfficePrompt: Readonly<Record<string, never>>;
  setRules: { readonly staffId: string; readonly rules: RuleSet };
  /** A response to an incident (R53); `station` only for a move. */
  respondToIncident: { readonly incidentId: string; readonly response: IncidentResponseKind; readonly station?: RuleStation };
  /** A staff member whose queue the player took back works it again. */
  giveQueueBack: { readonly staffId: string };
  /** Approve a merchant's application with a reserve setting: it starts sending payments the next business day (R42). */
  approveApplication: { readonly applicationId: string; readonly reserve: ReserveSetting };
  declineApplication: { readonly applicationId: string };
  /** Close the first-review report and play on in the same run (R62). */
  keepPlaying: Readonly<Record<string, never>>;
};

export type CommandType = keyof CommandPayloads;

export type Command = {
  [T in CommandType]: { readonly id: string; readonly type: T; readonly payload: CommandPayloads[T] };
}[CommandType];

export type SimEvent =
  | ClockEvent
  | PaymentEvent
  | SettlementEvent
  | DisputeEvent
  | PrearbEvent
  | RefundEvent
  | MerchantEvent
  | OnboardingEvent
  | BankEvent
  | TutorialEvent
  | StaffEvent
  | OfficeEvent
  | PayrollEvent
  | WorkEvent
  | IncidentEvent
  | StoryEvent
  | { readonly type: 'commandApplied'; readonly id: string; readonly commandType: CommandType }
  | { readonly type: 'commandIgnored'; readonly id: string; readonly reason: 'already applied' }
  | { readonly type: 'commandRejected'; readonly id: string; readonly reason: string }
  | { readonly type: 'companyNamed'; readonly name: string };

export interface StepResult {
  readonly state: GameState;
  readonly events: readonly SimEvent[];
}

export type Input = { readonly kind: 'tick'; readonly ms: number } | { readonly kind: 'command'; readonly command: Command };

class Rejection extends Error {}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function hasOnlyKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).length === keys.length && keys.every((k) => Object.hasOwn(value, k));
}

// Each handler returns the changed state and its events, or throws a Rejection.
type Handler<T extends CommandType> = (state: GameState, payload: CommandPayloads[T], params: Params) => StepResult;

function hasControlChar(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f)) return true;
  }
  return false;
}

const handlers: { [T in CommandType]: Handler<T> } = {
  setCompanyName(state, payload) {
    if (!isPlainObject(payload) || typeof payload.name !== 'string') throw new Rejection('name must be text');
    const name = payload.name.trim();
    if (name.length > MAX_COMPANY_NAME_LENGTH) throw new Rejection(`name must be at most ${MAX_COMPANY_NAME_LENGTH} characters`);
    if (hasControlChar(name)) throw new Rejection('name must not contain control characters');
    return { state: { ...state, companyName: name }, events: [{ type: 'companyNamed', name }] };
  },
  approvePayment(state, payload, params) {
    // A capture settles the payment's chargeback and refund fates from its hidden truth (R25, R26).
    const result = paymentDecision(state, payload, 'approve', params);
    let captured = result.state.payments.items.find((p) => p.id === payload.paymentId);
    if (captured === undefined) throw new RangeError(`no payment ${payload.paymentId}`);
    // The tutorial's first approved payment is charged back the next business day (R61).
    const forward = bringsChargebackForward(result.state);
    let next = result.state;
    if (forward) {
      const disputed = tutorialTruth(captured);
      next = { ...next, payments: { ...next.payments, items: next.payments.items.map((p) => (p.id === disputed.id ? disputed : p)) } };
      captured = disputed;
    }
    next = scheduleChargeback(next, captured, params);
    if (forward) next = bringChargebackForward(next, captured.id, params);
    return { state: scheduleRefund(next, captured, params), events: result.events };
  },
  declinePayment: (state, payload, params) => paymentDecision(state, payload, 'decline', params),
  holdPayment: (state, payload, params) => paymentDecision(state, payload, 'hold', params),
  runSettlement(state, payload, params) {
    if (!isPlainObject(payload) || Object.keys(payload).length !== 0) throw new Rejection('settlement takes no options');
    const error = settlementError(state);
    if (error !== null) throw new Rejection(error);
    // The sponsor bank sizes collateral at every settlement and takes any shortfall from cash (R37).
    const settled = runSettlement(state, params);
    const batch = settled.state.settlement.batches[settled.state.settlement.batches.length - 1];
    const at = { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) };
    const collateral = settleCollateral(settled.state, batch.id, at, params);
    return { state: collateral.state, events: [...settled.events, ...collateral.events] };
  },
  resolveBreak(state, payload, params) {
    if (!isPlainObject(payload) || !hasOnlyKeys(payload, ['breakId'])) throw new Rejection('resolving takes a break id');
    const error = breakError(state, payload.breakId);
    if (error !== null) throw new Rejection(error);
    return resolveBreaks(state, 'player', params, [payload.breakId as string]);
  },
  setReserve(state, payload, params) {
    if (!isPlainObject(payload)) throw new Rejection('merchant id must be text');
    const setting = parseReserveSetting(payload.reserve, params.reserves);
    if (typeof setting === 'string') throw new Rejection(setting);
    const error = reserveChangeError(state, payload.merchantId, setting);
    if (error !== null) throw new Rejection(error);
    return changeReserve(state, payload.merchantId as string, setting, params);
  },
  acceptChargeback(state, payload, params) {
    if (!isPlainObject(payload)) throw new Rejection('chargeback id must be text');
    const error = responseError(state, payload.chargebackId);
    if (error !== null) throw new Rejection(error);
    return acceptChargeback(state, payload.chargebackId as string, params, 'player');
  },
  fightChargeback(state, payload, params) {
    if (!isPlainObject(payload)) throw new Rejection('chargeback id must be text');
    const error = responseError(state, payload.chargebackId);
    if (error !== null) throw new Rejection(error);
    const chargeback = state.disputes.items.find((c) => c.id === payload.chargebackId) as Chargeback;
    const evidence = parseEvidence(payload.evidence, chargeback);
    if (typeof evidence === 'string') throw new Rejection(evidence);
    return fightChargeback(state, chargeback.id, evidence, params, 'player');
  },
  acceptPrearb(state, payload, params) {
    if (!isPlainObject(payload) || !hasOnlyKeys(payload, ['caseId'])) throw new Rejection('accepting takes a case id');
    const error = prearbError(state, payload.caseId);
    if (error !== null) throw new Rejection(error);
    return acceptPrearb(state, payload.caseId as string, params, 'player');
  },
  fightPrearb(state, payload, params) {
    if (!isPlainObject(payload) || !hasOnlyKeys(payload, ['caseId', 'evidence'])) throw new Rejection('fighting takes a case id and evidence');
    const error = prearbError(state, payload.caseId);
    if (error !== null) throw new Rejection(error);
    const chargeback = findPrearb(state, payload.caseId as string) as Chargeback;
    const evidence = parseEvidence(payload.evidence, chargeback);
    if (typeof evidence === 'string') throw new Rejection(evidence);
    return fightPrearb(state, payload.caseId as string, evidence, params, 'player');
  },
  dismissTutorialPrompt(state, payload) {
    if (!isPlainObject(payload)) throw new Rejection('step must be a tutorial prompt');
    const error = dismissError(state, payload.step);
    if (error !== null) throw new Rejection(error);
    return dismissPrompt(state, payload.step as TutorialPrompt);
  },
  skipTutorial(state, payload) {
    if (!isPlainObject(payload) || Object.keys(payload).length !== 0) throw new Rejection('skipping the tutorial takes no options');
    if (!state.tutorial.active) throw new Rejection('the tutorial is not running');
    return skipTutorial(state);
  },
  hire(state, payload, params) {
    if (!isPlainObject(payload)) throw new Rejection('candidate id must be text');
    const error = hireError(state, payload.candidateId, params);
    if (error !== null) throw new Rejection(error);
    const hired = hire(state, payload.candidateId as string, { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) }, params);
    // The first hire's first costly mistake is guaranteed to come within 2 business days (R52).
    const member = hired.state.staff.members[hired.state.staff.members.length - 1];
    // The growth milestone's hire offers the move to an office (R56).
    const grown = reachMilestone(startFirstMistake(hired.state, member), { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) }, params);
    return { state: grown.state, events: [...hired.events, ...grown.events] };
  },
  moveToOffice(state, payload, params) {
    if (!isPlainObject(payload) || Object.keys(payload).length !== 0) throw new Rejection('moving to the office takes no options');
    const error = moveError(state, params);
    if (error !== null) throw new Rejection(error);
    return moveToOffice(state, { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) });
  },
  dismissOfficePrompt(state, payload) {
    if (!isPlainObject(payload) || Object.keys(payload).length !== 0) throw new Rejection('closing the office prompt takes no options');
    if (!officeOf(state).prompt) throw new Rejection('no office prompt is showing');
    return dismissOfficePrompt(state);
  },
  dismissHirePrompt(state, payload) {
    if (!isPlainObject(payload) || Object.keys(payload).length !== 0) throw new Rejection('closing the hiring prompt takes no options');
    if (!state.staff.prompt) throw new Rejection('no hiring prompt is showing');
    return dismissHirePrompt(state);
  },
  setRules(state, payload, params) {
    if (!isPlainObject(payload) || !hasOnlyKeys(payload, ['staffId', 'rules'])) throw new Rejection('rules take a staff id and a rule set');
    const parsed = parseSetRules(state, payload.staffId, payload.rules, params);
    if (typeof parsed === 'string') throw new Rejection(parsed);
    return setRules(state, parsed.staffId, parsed.ruleSet, { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) });
  },
  respondToIncident(state, payload, params) {
    if (!isPlainObject(payload) || !(hasOnlyKeys(payload, ['incidentId', 'response']) || hasOnlyKeys(payload, ['incidentId', 'response', 'station']))) {
      throw new Rejection('a response takes an incident id, a response and, for a move, a station');
    }
    const error = incidentResponseError(state, payload.incidentId, payload.response, payload.station, params);
    if (error !== null) throw new Rejection(error);
    return respond(state, payload.incidentId as string, payload.response as IncidentResponseKind, (payload.station as RuleStation | undefined) ?? null, params);
  },
  giveQueueBack(state, payload) {
    if (!isPlainObject(payload) || !hasOnlyKeys(payload, ['staffId'])) throw new Rejection('giving a queue back takes a staff id');
    const error = giveBackError(state, payload.staffId);
    if (error !== null) throw new Rejection(error);
    return giveQueueBack(state, payload.staffId as `staff-${number}`);
  },
  approveApplication(state, payload, params) {
    if (!isPlainObject(payload) || !hasOnlyKeys(payload, ['applicationId', 'reserve'])) throw new Rejection('approving takes an application id and a reserve setting');
    const error = applicationError(state, payload.applicationId);
    if (error !== null) throw new Rejection(error);
    const setting = parseReserveSetting(payload.reserve, params.reserves);
    if (typeof setting === 'string') throw new Rejection(setting);
    return approveApplication(state, payload.applicationId as string, setting, 'player', params);
  },
  declineApplication(state, payload, params) {
    if (!isPlainObject(payload) || !hasOnlyKeys(payload, ['applicationId'])) throw new Rejection('declining takes an application id');
    const error = applicationError(state, payload.applicationId);
    if (error !== null) throw new Rejection(error);
    return declineApplication(state, payload.applicationId as string, 'player', params);
  },
  keepPlaying(state, payload) {
    if (!isPlainObject(payload) || Object.keys(payload).length !== 0) throw new Rejection('keeping playing takes no options');
    const error = keepPlayingError(state);
    if (error !== null) throw new Rejection(error);
    return keepPlaying(state);
  },
};

// The core job each command does: its tutorial step (R61), and a step towards unlocking hiring (R45).
const JOB_OF: Partial<Record<CommandType, TutorialStep & CoreJob>> = {
  approvePayment: 'reviewPayment',
  declinePayment: 'reviewPayment',
  holdPayment: 'reviewPayment',
  acceptChargeback: 'respondChargeback',
  fightChargeback: 'respondChargeback',
  runSettlement: 'runSettlement',
};

// After a command: the job it did closes its tutorial step, and the next prompt whose job is there shows.
function followTutorial(state: GameState, type: CommandType, params: Params): StepResult {
  const job = JOB_OF[type];
  const done = job === undefined ? { state, events: [] } : jobDone(state, job);
  const noted = job === undefined ? { state: done.state, events: [] } : noteJob(done.state, job, { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) }, params);
  const raised = raisePrompt(noted.state, params);
  return { state: raised.state, events: [...done.events, ...noted.events, ...raised.events] };
}

function paymentDecision(state: GameState, payload: unknown, action: PaymentAction, params: Params): StepResult {
  if (!isPlainObject(payload)) throw new Rejection('payment id must be text');
  const error = decisionError(state, payload.paymentId, action);
  if (error !== null) throw new Rejection(error);
  return decidePayment(state, payload.paymentId as string, action, params);
}

/** Applies one player command. A command whose id was already applied returns the same state. */
export function applyCommand(state: GameState, command: Command, params: Params): StepResult {
  const raw: unknown = command;
  if (!isPlainObject(raw) || typeof raw.id !== 'string' || raw.id === '' || raw.id.length > MAX_COMMAND_ID_LENGTH) {
    const id = isPlainObject(raw) && typeof raw.id === 'string' ? raw.id : '';
    return { state, events: [{ type: 'commandRejected', id, reason: `command id must be 1 to ${MAX_COMMAND_ID_LENGTH} characters` }] };
  }
  const { id } = raw;
  if (state.appliedCommandIds.includes(id)) return { state, events: [{ type: 'commandIgnored', id, reason: 'already applied' }] };
  if (typeof raw.type !== 'string' || !Object.hasOwn(handlers, raw.type)) {
    return { state, events: [{ type: 'commandRejected', id, reason: `unknown command type ${JSON.stringify(raw.type)}` }] };
  }
  if (state.bank.runEnd !== null) return { state, events: [{ type: 'commandRejected', id, reason: 'the run has ended' }] };
  const handler = handlers[command.type] as Handler<CommandType>;
  let result: StepResult;
  try {
    result = handler(state, command.payload, params);
  } catch (e) {
    if (e instanceof Rejection) return { state, events: [{ type: 'commandRejected', id, reason: e.message }] };
    throw e;
  }
  // A command whose debit cash cannot cover ends the run (R40).
  const checked = checkCash(state, result.state);
  // A command can follow a cost already traced: the player's accepting a chargeback staff approved recovers it (R53).
  const incidents = noteIncidents(checked.state, result.events, params);
  const tutorial = followTutorial(incidents.state, command.type, params);
  return {
    state: { ...tutorial.state, appliedCommandIds: [...state.appliedCommandIds, id] },
    events: [{ type: 'commandApplied', id, commandType: command.type }, ...result.events, ...checked.events, ...incidents.events, ...tutorial.events],
  };
}

// At a cutoff, the day's held payments are abandoned, an unrun settlement delays its payouts,
// unanswered chargebacks at their deadline are lost by default, and at the end of a monitoring
// period the sponsor bank reviews it.
function endDay(state: GameState, day: number, params: Params): StepResult {
  const payments = endPaymentsDay(state, day, params);
  const settlement = endSettlementDay(payments.state, day, params);
  const chargebacks = endDisputesDay(settlement.state, day, params);
  // A pre-arbitration case unanswered at its deadline is lost by default too (R29, R30).
  const prearb = endPrearbDay(chargebacks.state, day, params);
  const disputes = { state: prearb.state, events: [...chargebacks.events, ...prearb.events] };
  const lapsed = endOnboardingDay(disputes.state, day);
  // A chargeback or case lost by default in a staff member's hands is a missed deadline, a slip (R50, R51).
  const missed = noteMissedDeadlines(lapsed.state, disputes.events);
  // Payday comes before the review; a payroll cash cannot cover ends the run, and then no review is held.
  const payroll = runPayroll(missed.state, day, params);
  const review = payroll.state.bank.runEnd !== null ? { state: payroll.state, events: [] } : reviewPeriod(payroll.state, day, params);
  // Hiring unlocks at the end of the last day it waits for, at the latest (R45).
  const unlock = unlockAtDayEnd(review.state, day, params);
  return { state: unlock.state, events: [...payments.events, ...settlement.events, ...disputes.events, ...lapsed.events, ...missed.events, ...payroll.events, ...review.events, ...unlock.events] };
}

// At the open, merchants fail or leave (their undecided payments are withdrawn), a merchant may apply, due payouts and reserve releases are paid, merchants make
// the refunds due, fights due resolve, chargebacks due arrive, then the day's payments are scheduled.
function startDay(state: GameState, day: number, params: Params): StepResult {
  // Coaching due ends first, so the staff work the day at their new skill.
  const coached = finishCoaching(state, day, params);
  const merchants = startMerchantsDay(coached.state, day, params);
  const stopped = new Set(merchants.events.map((e) => e.merchantId));
  const withdrawn = stopped.size === 0 ? { state: merchants.state, events: [] } : withdrawPayments(merchants.state, stopped, { day, minute: params.clock.openMinute }, params);
  // A merchant applies when one is due and there is room (R42); with onboarding off it is approved at once.
  const applied = startOnboardingDay(withdrawn.state, day, params);
  const payouts = payDuePayouts(applied.state, day, params);
  const releases = releaseDueHolds(payouts.state, day, params);
  const refunds = makeDueRefunds(releases.state, day, params);
  // Pre-arbitration fights due resolve for good; then chargeback fights, and the issuer may contest each won (R29).
  const cases = resolvePrearbFights(refunds.state, day, params);
  const resolved = resolveFights(cases.state, day, params);
  const won = resolved.events.flatMap((e) => (e.type === 'chargebackWon' ? [e.chargebackId] : []));
  const contested = contestWins(resolved.state, won, day, params);
  const fights = { state: contested.state, events: [...cases.events, ...resolved.events, ...contested.events] };
  // A disputes analyst first hire with nothing to get wrong today is given a chargeback they can (R52).
  const chargebacks = arriveChargebacks(stageFirstMistakeChargeback(fights.state, day, params), day, params);
  return {
    state: scheduleDay(chargebacks.state, day, params),
    events: [...coached.events, ...merchants.events, ...withdrawn.events, ...applied.events, ...payouts.events, ...releases.events, ...refunds.events, ...fights.events, ...chargebacks.events],
  };
}

/**
 * Moves game time on by `ms` real milliseconds of play, until the run ends. The first sponsor bank review after the first
 * staff mistake raises the first-review report; play goes on in the core, and the shell stops time while it shows. Payments arrive as their times pass; at each
 * cutoff the day's held payments are abandoned, a missed settlement delays its payouts,
 * unanswered chargebacks at their deadline are lost by default and a period's end is reviewed; at each open merchants fail or leave, the due payouts and
 * reserve releases are paid, refunds are made, fights resolve, chargebacks arrive and the day's payments are scheduled.
 */
export function tick(state: GameState, ms: number, params: Params): StepResult {
  const played = playTime(state, ms, params);
  if (played.state === state) return played;
  // A staff decision that cost money in this time raises an incident (R53); the first hire's first meets the guarantee (R52).
  const incidents = noteIncidents(played.state, played.events, params);
  const story = noteFirstIncident(incidents.state, incidents.events);
  // The first review after the first staff mistake raises the first-review report (R62).
  const report = noteFirstReview(story.state);
  if (report.state === played.state) return played;
  return { state: report.state, events: [...played.events, ...incidents.events, ...story.events, ...report.events] };
}

function playTime(state: GameState, ms: number, params: Params): StepResult {
  // Checks the elapsed time once, whole, before any of it is applied.
  const whole = advanceClock(state.clock, ms, params.clock);
  if (whole.clock === state.clock) return { state, events: whole.events };
  // Once the run has ended, no more game time passes (R40), nor while a tutorial prompt shows (R16).
  if (state.bank.runEnd !== null || tutorialPaused(state)) return { state, events: [] };
  const events: SimEvent[] = [];
  // A prompt whose job is already there shows before any time passes.
  const first = raisePrompt(state, params);
  if (first.events.length > 0) return first;
  let current = state;
  let left = ms;
  for (;;) {
    // Time stops where a tutorial prompt could show, so none passes once it does.
    const prompt = msToNextPrompt(current, params);
    // Time also stops where a staff member next works an item, so each decision is made at its moment.
    const work = msToNextWork(current, params);
    const piece = Math.min(left, msToCutoff(current.clock, params.clock), prompt ?? Number.MAX_SAFE_INTEGER, work ?? Number.MAX_SAFE_INTEGER);
    const arrivals: PaymentEvent[] = [];
    current = arrivePayments(current, current.clock.msIntoDay + piece, arrivals);
    events.push(...arrivals);
    // Staff work their queues up to the end of this piece, before its cutoff (R49).
    if (current.staff.members.length > 0) {
      const until = current.clock.msIntoDay + piece;
      const at = { day: current.clock.day, msIntoDay: Math.min(until, params.clock.realMsPerBusinessDay - 1) };
      const worked = workStaff({ ...current, clock: at }, until, params);
      const after = { ...worked.state, clock: current.clock };
      if (worked.events.length === 0) {
        // Chargebacks may have been given to a disputes analyst; no money moved.
        if (worked.state.disputes !== current.disputes) current = after;
      } else {
        // A batch a settlement analyst runs can take collateral from cash; one cash cannot cover ends the run (R40).
        const checked = checkCash(current, after);
        current = checked.state;
        events.push(...worked.events, ...checked.events);
        if (current.bank.runEnd !== null) return { state: current, events };
      }
    }
    const moved = advanceClock(current.clock, piece, params.clock);
    left -= piece;
    current = { ...current, clock: moved.clock };
    for (const event of moved.events) {
      events.push(event);
      const result = event.type === 'dayEnded' ? endDay(current, event.day, params) : startDay(current, event.day, params);
      // A debit cash cannot cover ends the run there, and the rest of the time is not played (R40).
      const checked = checkCash(current, result.state);
      current = checked.state;
      events.push(...result.events, ...checked.events);
      if (current.bank.runEnd !== null) return { state: current, events };
    }
    // A prompt raised here stops time: the rest of `ms` is not played (R16).
    const raised = raisePrompt(current, params);
    current = raised.state;
    events.push(...raised.events);
    if (raised.events.length > 0 || left === 0) return { state: current, events };
  }
}

export function step(state: GameState, input: Input, params: Params): StepResult {
  return input.kind === 'tick' ? tick(state, input.ms, params) : applyCommand(state, input.command, params);
}

/** Plays a new game from `seed` through `inputs`. Used by tests and error reports, not by saves. */
export function replay(seed: number, inputs: readonly Input[], params: Params, options: NewGameOptions = {}): GameState {
  let state = createInitialState(seed, params, options);
  for (const input of inputs) state = step(state, input, params).state;
  return state;
}
