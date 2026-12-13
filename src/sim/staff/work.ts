// Staff work (R49, R50, R51, R54, P6). Each staff member works their station's queue through the
// business day, up to their daily capacity: by any moment, a member with capacity C has worked at
// most C items times the share of the day gone. Each item is decided by the first of their rules
// that matches, or by their fallback, and every decision records which rule or fallback produced
// it, a copy of that rule as it stood, and whether it was a mistake:
// - a rule (or a fallback action) slips at the rate their skill and workload set, and the item is
//   misapplied; otherwise it does what it says, and when that costs money it is “your rule”;
// - a “use your judgement” item gets the right call, except at the rate their skill sets;
// - an “escalate to me” item goes to the player's own queue, with its deadline (R54).
// While a member's queue is larger than their daily capacity, their slip rate rises with the
// overload, and what they cannot reach waits: a chargeback whose deadline passes unworked is lost
// by default in their name, and is recorded as a slip (R51).
//
// Staff draw from their own seeded generator, held in the state (R20).

import type { Params } from '../../params/params.ts';
import type { BankEvent } from '../bank.ts';
import { minuteOfDay } from '../clock.ts';
import type { DisputeEvent, StaffHolder } from '../disputes.ts';
import { findApplication, type OnboardingEvent } from '../onboarding.ts';
import { findPrearb, type PrearbEvent } from '../prearb.ts';
import type { PaymentEvent } from '../payments.ts';
import { chanceBps, createRng, type RngState } from '../rng.ts';
import type { SettlementEvent } from '../settlement.ts';
import type { GameState } from '../state.ts';
import { firstMistakeMade, forceFirstMistake } from '../story.ts';
import { msAtMinute } from '../tutorial.ts';
import type { StaffMember } from './hiring.ts';
import { isBenched } from './incidents.ts';
import { stationOpen } from './roles.ts';
import { judgementBps, misapplied, slipBps, type DoneAction, type MistakeKind } from './mistakes.ts';
import { DEFAULT_RULE_SET, RULE_STATIONS, evaluate, parseRuleSet, type Fallback, type FallbackAction, type Rule, type RuleSet, type RuleSource, type RuleStation, type SignalValues, type StationAction } from './rules.ts';
import { APPLICATIONS_WORK } from './stations/applications.ts';
import { AUTH_WORK } from './stations/auth.ts';
import { assignChargebacks, DISPUTES_WORK } from './stations/disputes.ts';
import { batchItemId, SETTLEMENT_WORK } from './stations/settlement.ts';

/** The money and queue events a staff member's action sets off. */
export type ActionEvent = PaymentEvent | DisputeEvent | PrearbEvent | SettlementEvent | BankEvent | OnboardingEvent;

export interface WorkApplied {
  readonly state: GameState;
  readonly events: readonly ActionEvent[];
}

/** How a station's queue is worked: one per rule station. */
export interface StationWork {
  readonly station: RuleStation;
  /** The items this member would work next, in order. */
  queue(state: GameState, member: StaffMember, params: Params): string[];
  /** This member's share of the station's queue, for overload: `sharing` members work it. */
  queueSize(state: GameState, member: StaffMember, sharing: number, params: Params): number;
  signals(state: GameState, itemId: string, params: Params): SignalValues;
  /** The call a “use your judgement” item should get. */
  rightCall(state: GameState, itemId: string, params: Params): StationAction;
  /** Whether doing this with the item costs money: a rule that does so is a “your rule” mistake. */
  costly(state: GameState, itemId: string, done: DoneAction, params: Params): boolean;
  /** When the item must be dealt with by. */
  deadline(state: GameState, itemId: string, params: Params): { readonly day: number; readonly minute: number };
  apply(state: GameState, itemId: string, done: DoneAction, member: StaffMember, params: Params): WorkApplied;
  /** What misapplying `action` on this item does, when it depends on the state; `misapplied` otherwise. */
  slip?(state: GameState, itemId: string, action: StationAction): DoneAction | null;
}

/** What misapplying `action` on the item does at this station now. */
function slipOf(work: StationWork, state: GameState, itemId: string, action: StationAction): DoneAction | null {
  return work.slip === undefined ? misapplied(work.station, action) : work.slip(state, itemId, action);
}

export const STATION_WORK: { readonly [S in RuleStation]: StationWork } = { authorisation: AUTH_WORK, disputes: DISPUTES_WORK, settlement: SETTLEMENT_WORK, applications: APPLICATIONS_WORK };

export interface StaffRules {
  readonly staffId: StaffHolder;
  readonly ruleSet: RuleSet;
  readonly day: number;
  readonly minute: number;
}

export interface StaffDecision {
  readonly id: string;
  readonly staffId: StaffHolder;
  readonly station: RuleStation;
  /** The payment, the chargeback, the day's batch (`settlement-day-N`), or the application. */
  readonly itemId: string;
  readonly day: number;
  readonly minute: number;
  /** The rule or the fallback that produced the decision (R49). */
  readonly source: RuleSource;
  /** A copy of that rule, or of the fallback, as it stood: the player may edit it later. */
  readonly rule: Rule | null;
  readonly fallback: Fallback | null;
  /** What the rule or fallback said to do. */
  readonly intended: FallbackAction;
  /** What the staff member did. */
  readonly done: DoneAction;
  readonly mistake: MistakeKind | null;
  /** The chance of a slip (a rule) or a wrong call (judgement) that applied; 0 for an escalation. */
  readonly errorBps: number;
  /** The member's queue when they decided, and their daily capacity: overload is the first beyond the second. */
  readonly queue: number;
  readonly capacity: number;
}

export interface Escalation {
  readonly id: string;
  readonly decisionId: string;
  readonly staffId: StaffHolder;
  readonly station: RuleStation;
  readonly itemId: string;
  readonly day: number;
  readonly minute: number;
  /** The player has until this business day's minute to deal with it. */
  readonly deadlineDay: number;
  readonly deadlineMinute: number;
}

/** A chargeback, or a pre-arbitration case, a staff member held past its deadline unworked: lost by default, a slip (R50, R51). */
export interface MissedDeadline {
  readonly staffId: StaffHolder;
  /** The chargeback, or the pre-arbitration case (`pa-`). */
  readonly chargebackId: string;
  readonly deadlineDay: number;
  readonly mistake: 'slip';
}

export interface WorkState {
  readonly rng: RngState;
  /** The business day `worked` counts. */
  readonly day: number;
  /** Items each member has worked on `day`. */
  readonly worked: readonly { readonly staffId: StaffHolder; readonly count: number }[];
  /** Each member's rules, once the player has set them; until then they use their judgement. */
  readonly rules: readonly StaffRules[];
  /** Every staff decision, oldest first. */
  readonly decisions: readonly StaffDecision[];
  /** Every escalation to the player, oldest first. */
  readonly escalations: readonly Escalation[];
  readonly missed: readonly MissedDeadline[];
  readonly nextDecision: number;
  readonly nextEscalation: number;
}

export type WorkEvent =
  | { readonly type: 'rulesSet'; readonly staffId: StaffHolder; readonly rules: number; readonly fallback: FallbackAction }
  | {
      readonly type: 'staffDecided';
      readonly decisionId: string;
      readonly staffId: StaffHolder;
      readonly station: RuleStation;
      readonly itemId: string;
      readonly done: DoneAction;
      readonly mistake: MistakeKind | null;
    }
  | {
      readonly type: 'itemEscalated';
      readonly escalationId: string;
      readonly staffId: StaffHolder;
      readonly station: RuleStation;
      readonly itemId: string;
      readonly deadlineDay: number;
      readonly deadlineMinute: number;
    }
  | { readonly type: 'deadlineMissed'; readonly staffId: StaffHolder; readonly chargebackId: string; readonly deadlineDay: number };

export function createWork(seed: number): WorkState {
  return { rng: createRng((seed ^ 0x1f83d9ab) >>> 0), day: 1, worked: [], rules: [], decisions: [], escalations: [], missed: [], nextDecision: 1, nextEscalation: 1 };
}

/** The rule station a member works, or null for a station staff cannot work by rules yet. */
export function stationOf(member: StaffMember, params: Params): RuleStation | null {
  const station = params.staff.roles[member.role].station;
  return (RULE_STATIONS as readonly string[]).includes(station) ? (station as RuleStation) : null;
}

/** A member's rules: the ones the player set, or “use your judgement” on everything until then. */
export function rulesOf(state: GameState, staffId: string): RuleSet {
  return state.work.rules.find((r) => r.staffId === staffId)?.ruleSet ?? DEFAULT_RULE_SET;
}

/** The rules a command sets, checked against the member's station; or why they are refused. */
export function parseSetRules(state: GameState, staffId: unknown, rules: unknown, params: Params): { staffId: StaffHolder; ruleSet: RuleSet } | string {
  if (typeof staffId !== 'string') return 'staff id must be text';
  const member = state.staff.members.find((m) => m.id === staffId);
  if (member === undefined) return `no staff member ${staffId.slice(0, 32)}`;
  const station = stationOf(member, params);
  if (station === null) return `${member.name} has no queue to work by rules yet`;
  if (!stationOpen(state, station)) return `${member.name} has no queue to work by rules: merchants arrive pre-approved`;
  const ruleSet = parseRuleSet(rules, station, params);
  if (typeof ruleSet === 'string') return ruleSet;
  return { staffId: member.id as StaffHolder, ruleSet };
}

/** Sets a member's rules from now on; decisions already made keep the rule they were made by. */
export function setRules(state: GameState, staffId: StaffHolder, ruleSet: RuleSet, at: { readonly day: number; readonly minute: number }): { state: GameState; events: WorkEvent[] } {
  const entry: StaffRules = { staffId, ruleSet, ...at };
  const rules = [...state.work.rules.filter((r) => r.staffId !== staffId), entry];
  return { state: { ...state, work: { ...state.work, rules } }, events: [{ type: 'rulesSet', staffId, rules: ruleSet.rules.length, fallback: ruleSet.fallback.action }] };
}

/** Items the member has worked today. */
export function workedToday(state: GameState, staffId: string): number {
  if (state.work.day !== state.clock.day) return 0;
  return state.work.worked.find((w) => w.staffId === staffId)?.count ?? 0;
}

/** How many items a member may have worked by `ms` into the day: their capacity times the share of the day gone. */
export function allowanceAt(capacity: number, ms: number, params: Params): number {
  return Math.floor((capacity * ms) / params.clock.realMsPerBusinessDay);
}

/** The members working `station`'s queue: those whose queue the player took back work nothing (R53). */
function membersAt(state: GameState, station: RuleStation, params: Params): StaffMember[] {
  return state.staff.members.filter((m) => stationOf(m, params) === station && !isBenched(state, m.id));
}

/** Item ids escalated to the player, at any time. */
function escalatedIds(state: GameState): Set<string> {
  return new Set(state.work.escalations.map((e) => e.itemId));
}

function countWorked(state: GameState, staffId: StaffHolder): GameState {
  const today = state.work.day === state.clock.day ? state.work.worked : [];
  const was = today.find((w) => w.staffId === staffId)?.count ?? 0;
  const worked = [...today.filter((w) => w.staffId !== staffId), { staffId, count: was + 1 }];
  return { ...state, work: { ...state.work, day: state.clock.day, worked } };
}

/**
 * One item decided by one member (R49, R50): the first matching rule or the fallback, a slip or a
 * judgement error drawn at their rate, the action applied, and the decision recorded. While the
 * first hire's first costly mistake is still to come, it is made here instead of drawn (R52, story.ts).
 */
export function decideItem(given: GameState, member: StaffMember, station: RuleStation, itemId: string, params: Params, events: (WorkEvent | ActionEvent)[]): GameState {
  const work = STATION_WORK[station];
  const ruleSet = rulesOf(given, member.id);
  const evaluation = evaluate(ruleSet, work.signals(given, itemId, params));
  const queue = work.queueSize(given, member, membersAt(given, station, params).length, params);
  const forced = forceFirstMistake(given, member, station, itemId, evaluation.action, params);
  const state = forced?.state ?? given;
  let rng = state.work.rng;
  let done: DoneAction;
  let mistake: MistakeKind | null = null;
  let errorBps = 0;
  if (evaluation.action === 'judgement') {
    const right = work.rightCall(state, itemId, params);
    errorBps = judgementBps(member.skill, params.work);
    if (forced !== null) done = forced.done;
    else {
      const draw = chanceBps(rng, errorBps);
      rng = draw.rng;
      const wrong = slipOf(work, state, itemId, right);
      done = draw.value && wrong !== null ? wrong : right;
    }
    if (done !== right) mistake = 'judgement';
  } else if (evaluation.action === 'escalate') {
    done = 'escalate';
  } else {
    errorBps = slipBps(member.skill, queue, member.capacity, params.work);
    if (forced !== null) done = forced.done;
    else {
      const draw = chanceBps(rng, errorBps);
      rng = draw.rng;
      const wrong = slipOf(work, state, itemId, evaluation.action);
      done = draw.value && wrong !== null ? wrong : evaluation.action;
    }
    if (done !== evaluation.action) mistake = 'slip';
    else if (work.costly(state, itemId, done, params)) mistake = 'yourRule';
  }
  const staffId = member.id as StaffHolder;
  const deadline = work.deadline(state, itemId, params);
  const at = { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) };
  const applied = work.apply({ ...state, work: { ...state.work, rng } }, itemId, done, member, params);
  events.push(...applied.events);
  const id = `dec-${state.work.nextDecision}`;
  const decision: StaffDecision = {
    id,
    staffId,
    station,
    itemId,
    ...at,
    source: evaluation.source,
    rule: evaluation.source.kind === 'rule' ? ruleSet.rules[evaluation.source.index] : null,
    fallback: evaluation.source.kind === 'fallback' ? ruleSet.fallback : null,
    intended: evaluation.action,
    done,
    mistake,
    errorBps,
    queue,
    capacity: member.capacity,
  };
  let next = countWorked(applied.state, staffId);
  let w = next.work;
  w = { ...w, decisions: [...w.decisions, decision], nextDecision: w.nextDecision + 1 };
  events.push({ type: 'staffDecided', decisionId: id, staffId, station, itemId, done, mistake });
  if (done === 'escalate') {
    const escalation: Escalation = { id: `esc-${w.nextEscalation}`, decisionId: id, staffId, station, itemId, ...at, deadlineDay: deadline.day, deadlineMinute: deadline.minute };
    w = { ...w, escalations: [...w.escalations, escalation], nextEscalation: w.nextEscalation + 1 };
    events.push({ type: 'itemEscalated', escalationId: escalation.id, staffId, station, itemId, deadlineDay: deadline.day, deadlineMinute: deadline.minute });
  }
  next = { ...next, work: w };
  return forced === null ? next : firstMistakeMade(next, id, station, itemId, params);
}

/**
 * Staff work their queues up to `ms` into today: each member, in hiring order, works items until
 * their allowance for the day so far is used or their queue is empty; the settlement analyst decides
 * the day's batch once `settlementRunMinute` has come. The state's clock is the moment they work at.
 */
export function workStaff(state: GameState, ms: number, params: Params): { state: GameState; events: (WorkEvent | ActionEvent)[] } {
  const events: (WorkEvent | ActionEvent)[] = [];
  if (state.staff.members.length === 0) return { state, events };
  let next = assignChargebacks(state, membersAt(state, 'disputes', params), escalatedIds(state));
  const settleFrom = msAtMinute(params.work.settlementRunMinute, params);
  const settler = membersAt(next, 'settlement', params)[0];
  for (const member of next.staff.members) {
    const station = stationOf(member, params);
    if (station === null || isBenched(next, member.id)) continue;
    const work = STATION_WORK[station];
    let allowance = station === 'settlement' ? (member === settler && ms >= settleFrom ? 1 : 0) : allowanceAt(member.capacity, ms, params) - workedToday(next, member.id);
    while (allowance > 0) {
      const [itemId] = work.queue(next, member, params);
      if (itemId === undefined) break;
      next = decideItem(next, member, station, itemId, params, events);
      allowance -= 1;
    }
  }
  return { state: next, events };
}

/**
 * How many more real milliseconds today until a member could next work an item they are waiting
 * on: their allowance rising by one with items in their queue, or the settlement run's minute. Null
 * when none will today. `tick` stops there, so each decision is made, and stamped, at its moment.
 */
export function msToNextWork(state: GameState, params: Params): number | null {
  if (state.staff.members.length === 0) return null;
  const now = state.clock.msIntoDay;
  const day = params.clock.realMsPerBusinessDay;
  const points: number[] = [];
  const escalated = escalatedIds(state);
  const settler = membersAt(state, 'settlement', params)[0];
  if (settler !== undefined) points.push(msAtMinute(params.work.settlementRunMinute, params));
  for (const member of state.staff.members) {
    const station = stationOf(member, params);
    if (station === null || station === 'settlement' || isBenched(state, member.id)) continue;
    // A disputes analyst's queue includes the chargebacks they are about to be given.
    const waiting =
      station === 'disputes'
        ? state.disputes.items.some(
            (c) =>
              (c.status === 'open' && (c.heldBy === member.id || (c.heldBy === 'player' && !escalated.has(c.id)))) ||
              (c.prearb?.status === 'open' && (c.prearb.heldBy === member.id || (c.prearb.heldBy === 'player' && !escalated.has(c.prearb.id)))),
          )
        : STATION_WORK[station].queue(state, member, params).length > 0;
    if (!waiting) continue;
    const worked = workedToday(state, member.id);
    if (worked >= member.capacity) continue;
    points.push(Math.ceil(((worked + 1) * day) / member.capacity));
  }
  const ahead = points.filter((p) => p > now && p <= day).map((p) => p - now);
  return ahead.length === 0 ? null : Math.min(...ahead);
}

/** Notes every chargeback or pre-arbitration case lost by default while a staff member held it: a missed deadline, a slip (R50, R51). */
export function noteMissedDeadlines(state: GameState, lost: readonly (DisputeEvent | PrearbEvent)[]): { state: GameState; events: WorkEvent[] } {
  const events: WorkEvent[] = [];
  const missed: MissedDeadline[] = [];
  for (const e of lost) {
    if ((e.type !== 'chargebackLostByDefault' && e.type !== 'prearbLostByDefault') || e.heldBy === 'player') continue;
    const id = e.type === 'prearbLostByDefault' ? e.caseId : e.chargebackId;
    missed.push({ staffId: e.heldBy, chargebackId: id, deadlineDay: e.deadlineDay, mistake: 'slip' });
    events.push({ type: 'deadlineMissed', staffId: e.heldBy, chargebackId: id, deadlineDay: e.deadlineDay });
  }
  if (missed.length === 0) return { state, events };
  return { state: { ...state, work: { ...state.work, missed: [...state.work.missed, ...missed] } }, events };
}

/** Whether the player has still to deal with an escalation: the item waits and its deadline has not passed. */
export function escalationOpen(state: GameState, e: Escalation): boolean {
  switch (e.station) {
    case 'authorisation':
      return state.payments.items.find((p) => p.id === e.itemId)?.status === 'held';
    case 'disputes': {
      const pa = findPrearb(state, e.itemId)?.prearb;
      if (pa !== undefined) return pa.status === 'open' && state.clock.day <= pa.deadlineDay;
      const c = state.disputes.items.find((x) => x.id === e.itemId);
      return c !== undefined && c.status === 'open' && state.clock.day <= c.deadlineDay;
    }
    case 'settlement':
      return e.itemId === batchItemId(state.clock.day) && state.settlement.lastRunDay !== state.clock.day;
    case 'applications':
      return findApplication(state, e.itemId)?.status === 'pending';
  }
}

/** The player's own queue of escalations (R54), nearest deadline first. */
export function openEscalations(state: GameState): Escalation[] {
  return state.work.escalations.filter((e) => escalationOpen(state, e)).sort((a, b) => a.deadlineDay - b.deadlineDay || a.deadlineMinute - b.deadlineMinute || a.day - b.day || a.minute - b.minute);
}
