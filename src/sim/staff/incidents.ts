// Incidents (R53). When a staff decision later costs money, the game raises an incident that traces
// the cost to the decision, the staff member, the rule or slip behind it, and the ledger postings.
// A cost is one of:
// - a payment a staff member approved by mistake is charged back: the amount and the fee leave cash,
//   and what the merchant's funds cannot cover stays out of it (chargedBack);
// - a genuine payment a staff member declined by mistake: the margin it would have earned is
//   forgone, and the merchant loses satisfaction (falseDecline);
// - a chargeback a staff member accepted by mistake when the merchant's evidence would likely have
//   won it (chargebackAccepted);
// - a chargeback a staff member held past its deadline unworked, lost by default: a slip
//   (deadlineMissed);
// - the same two for a pre-arbitration case (R29): accepted by mistake when a final fight was worth
//   it (chargebackAccepted), or held past its deadline unworked (deadlineMissed). A case lost on a
//   payment a staff member approved by mistake adds what it took to that approval's cost;
// - a day's batch a staff member left unrun by mistake, so the cutoff passed and the payouts slip a
//   business day (payoutsDelayed);
// - a sound merchant application an underwriter declined by mistake: the margin a month of its
//   expected volume would have earned is forgone (soundDeclined);
// - an unsound merchant an underwriter approved by mistake has a payment charged back: the amount
//   and the fee leave cash, as for chargedBack, and are traced to the approval (unsoundApproved). A
//   payment a staff member also approved by mistake is traced to that approval instead;
// - a settlement analyst ran the day's batch over a reconciliation break still open, by mistake: the
//   break's amount is written off from cash (paidOverBreak, R34).
// Costs are read from the events each step makes, so they agree with the ledger. While an incident
// is open, further costs from the same staff member and the same cause (the same rule, or another
// slip or judgement call) join it rather than raising another.
//
// The player responds to an incident: edit the rule, coach the staff member (their skill rises by
// one level after some business days, at a cost from cash), move them to another station, take the
// queue back, hire more help, or let them go. A response closes every open incident of that member.

import type { MerchantTypeId, Params, StaffRole } from '../../params/params.ts';
import { minuteOfDay } from '../clock.ts';
import type { DisputeEvent, Holder, StaffHolder } from '../disputes.ts';
import type { PrearbEvent } from '../prearb.ts';
import { post, type Posting } from '../ledger.ts';
import { applyBps, mulDivHalfUp, type Pence } from '../money.ts';
import { decisionOutlook, findMerchant, type PaymentEvent } from '../payments.ts';
import { expectedMonthlyVolume, findApplication, onboardingOf } from '../onboarding.ts';
import type { SettlementEvent } from '../settlement.ts';
import type { GameState } from '../state.ts';
import type { StaffMember } from './hiring.ts';
import { roleOpen } from './roles.ts';
import type { MistakeKind } from './mistakes.ts';
import { RULE_STATIONS, type Fallback, type Rule, type RuleSource, type RuleStation } from './rules.ts';
import type { StaffDecision, WorkEvent } from './work.ts';

export const INCIDENT_CAUSES = ['chargedBack', 'falseDecline', 'chargebackAccepted', 'deadlineMissed', 'payoutsDelayed', 'soundDeclined', 'unsoundApproved', 'paidOverBreak'] as const;

export type IncidentCause = (typeof INCIDENT_CAUSES)[number];

/** `lost`: money left the ledger's cash or the merchant's funds; `forgone`: margin never earned; `delayed`: payouts paid late. */
export type CostKind = 'lost' | 'forgone' | 'delayed';

export const COST_KIND: { readonly [C in IncidentCause]: CostKind } = Object.freeze({
  chargedBack: 'lost',
  falseDecline: 'forgone',
  chargebackAccepted: 'lost',
  deadlineMissed: 'lost',
  payoutsDelayed: 'delayed',
  soundDeclined: 'forgone',
  unsoundApproved: 'lost',
  paidOverBreak: 'lost',
});

/** One cost an incident traces. */
export interface IncidentCost {
  readonly cause: IncidentCause;
  /** The staff decision behind it, or null for a deadline missed with no decision made. */
  readonly decisionId: string | null;
  readonly paymentId: string | null;
  readonly chargebackId: string | null;
  /** The day's batch, for payouts delayed. */
  readonly settlementDay: number | null;
  readonly day: number;
  readonly minute: number;
  /** The money the mistake moved, forwent or delayed. */
  readonly amount: Pence;
  /** Of `amount`, what came out of your cash, as it stands; null when no money moved (forgone or delayed). */
  readonly fromCash: Pence | null;
  /** The postings that moved it, in the order they were made; empty when no money moved. */
  readonly postingIds: readonly string[];
}

export const RESPONSES = ['editRule', 'coach', 'move', 'takeBack', 'hire', 'letGo'] as const;

export type IncidentResponseKind = (typeof RESPONSES)[number];

export interface IncidentResponse {
  readonly kind: IncidentResponseKind;
  readonly day: number;
  readonly minute: number;
  /** Where a moved staff member went; null for any other response. */
  readonly station: RuleStation | null;
}

export interface Incident {
  readonly id: string;
  readonly staffId: StaffHolder;
  /** The station the costs were made at. */
  readonly station: RuleStation;
  readonly mistake: MistakeKind;
  /** The rule or fallback behind the decision, and a copy of it as it stood; null for a missed deadline. */
  readonly source: RuleSource | null;
  readonly rule: Rule | null;
  readonly fallback: Fallback | null;
  readonly day: number;
  readonly minute: number;
  /** Every cost it traces, oldest first. */
  readonly costs: readonly IncidentCost[];
  readonly status: 'open' | 'closed';
  readonly response: IncidentResponse | null;
}

/** Coaching under way, or done. */
export interface Coaching {
  readonly staffId: StaffHolder;
  readonly incidentId: string;
  readonly startDay: number;
  /** Their skill rises by one level at the open of this business day. */
  readonly skillDay: number;
  readonly cost: Pence;
  readonly postingId: string;
  readonly done: boolean;
}

/** A staff member let go, and their pay for the part of the pay period they worked. */
export interface Leaver {
  readonly staffId: StaffHolder;
  readonly incidentId: string;
  readonly day: number;
  readonly minute: number;
  readonly days: number;
  readonly finalPay: Pence;
  /** Null when the final pay rounded to nothing. */
  readonly postingId: string | null;
}

export interface IncidentsState {
  /** Every incident, oldest first. */
  readonly items: readonly Incident[];
  readonly coaching: readonly Coaching[];
  readonly leavers: readonly Leaver[];
  /** Staff whose queue the player took back: they sit at their desk and work nothing. */
  readonly benched: readonly StaffHolder[];
  readonly nextId: number;
}

export const EMPTY_INCIDENTS: IncidentsState = Object.freeze({ items: Object.freeze([]), coaching: Object.freeze([]), leavers: Object.freeze([]), benched: Object.freeze([]), nextId: 1 });

export type IncidentEvent =
  | { readonly type: 'incidentRaised'; readonly incidentId: string; readonly staffId: StaffHolder; readonly mistake: MistakeKind; readonly cause: IncidentCause; readonly amount: Pence }
  | { readonly type: 'incidentCostAdded'; readonly incidentId: string; readonly cause: IncidentCause; readonly amount: Pence }
  | { readonly type: 'incidentClosed'; readonly incidentId: string; readonly response: IncidentResponseKind }
  | { readonly type: 'coachingStarted'; readonly staffId: StaffHolder; readonly cost: Pence; readonly skillDay: number; readonly postingId: string }
  | { readonly type: 'staffCoached'; readonly staffId: StaffHolder; readonly skill: number }
  | { readonly type: 'staffMoved'; readonly staffId: StaffHolder; readonly role: StaffRole }
  | { readonly type: 'queueTakenBack'; readonly staffId: StaffHolder }
  | { readonly type: 'queueGivenBack'; readonly staffId: StaffHolder }
  | { readonly type: 'staffLetGo'; readonly staffId: StaffHolder; readonly finalPay: Pence; readonly postingId: string | null };

/** The events incidents are read from. */
type Source = PaymentEvent | DisputeEvent | PrearbEvent | SettlementEvent | WorkEvent | { readonly type: string };

interface At {
  readonly day: number;
  readonly minute: number;
}

const isStaff = (holder: Holder): holder is StaffHolder => holder !== 'player';

/** A rule as the incident groups by: its place in the list and what it said. */
const sameRule = (a: Incident, d: StaffDecision) =>
  JSON.stringify(a.source) === JSON.stringify(d.source) && JSON.stringify(a.rule) === JSON.stringify(d.rule) && JSON.stringify(a.fallback) === JSON.stringify(d.fallback);

/** The open incident a new cost of this staff member, kind and rule joins, if there is one. */
function openFor(state: GameState, staffId: StaffHolder, mistake: MistakeKind, station: RuleStation, decision: StaffDecision | null): Incident | undefined {
  return state.incidents.items.find(
    (i) => i.status === 'open' && i.staffId === staffId && i.mistake === mistake && i.station === station && (mistake !== 'yourRule' || (decision !== null && sameRule(i, decision))),
  );
}

function addCost(state: GameState, staffId: StaffHolder, station: RuleStation, mistake: MistakeKind, decision: StaffDecision | null, cost: IncidentCost, events: IncidentEvent[]): GameState {
  const incidents = state.incidents;
  const open = openFor(state, staffId, mistake, station, decision);
  if (open !== undefined) {
    events.push({ type: 'incidentCostAdded', incidentId: open.id, cause: cost.cause, amount: cost.amount });
    const items = incidents.items.map((i) => (i === open ? { ...i, costs: [...i.costs, cost] } : i));
    return { ...state, incidents: { ...incidents, items } };
  }
  const incident: Incident = {
    id: `inc-${incidents.nextId}`,
    staffId,
    station,
    mistake,
    source: decision?.source ?? null,
    rule: decision?.rule ?? null,
    fallback: decision?.fallback ?? null,
    day: cost.day,
    minute: cost.minute,
    costs: [cost],
    status: 'open',
    response: null,
  };
  events.push({ type: 'incidentRaised', incidentId: incident.id, staffId, mistake, cause: cost.cause, amount: cost.amount });
  return { ...state, incidents: { ...incidents, items: [...incidents.items, incident], nextId: incidents.nextId + 1 } };
}

/** Changes the cost on chargeback `chargebackId` that `change` picks out, in whichever incident holds it. */
function updateCost(state: GameState, match: (c: IncidentCost) => boolean, change: (c: IncidentCost) => IncidentCost): GameState {
  let changed = false;
  const items = state.incidents.items.map((i) => {
    if (!i.costs.some(match)) return i;
    changed = true;
    return { ...i, costs: i.costs.map((c) => (match(c) ? change(c) : c)) };
  });
  return changed ? { ...state, incidents: { ...state.incidents, items } } : state;
}

/** The last staff decision on `itemId` at `station`. */
function decisionOn(state: GameState, station: RuleStation, itemId: string): StaffDecision | undefined {
  for (let i = state.work.decisions.length - 1; i >= 0; i--) {
    const d = state.work.decisions[i];
    if (d.station === station && d.itemId === itemId) return d;
  }
  return undefined;
}

/** The causes whose cost is a chargeback's amount and fee, followed through its win or recovery. */
const CHARGED_BACK: ReadonlySet<IncidentCause> = new Set(['chargedBack', 'unsoundApproved']);

/** The staff decision that approved merchant `merchantId`'s application by mistake when it was not sound, if one did. */
function mistakenApproval(state: GameState, merchantId: string): StaffDecision | undefined {
  const application = onboardingOf(state).applications.find((x) => x.decision?.merchantId === merchantId);
  if (application === undefined || application.truth.sound) return undefined;
  const decision = decisionOn(state, 'applications', application.id);
  return decision !== undefined && decision.done === 'approve' && decision.mistake !== null ? decision : undefined;
}

const atOf = (posting: Posting | undefined, fallback: At): At => (posting === undefined ? fallback : { day: posting.day, minute: posting.minute });

/**
 * Raises an incident for every cost a staff decision made in `events`, and follows the costs already
 * traced (a recovery, a win). `state` is the state after the events.
 */
export function noteIncidents(state: GameState, events: readonly Source[], params: Params): { state: GameState; events: IncidentEvent[] } {
  const raised: IncidentEvent[] = [];
  if (state.staff.members.length === 0 && state.staff.former.length === 0) return { state, events: raised };
  const postings = new Map(state.ledger.postings.map((p) => [p.id, p]));
  const now: At = { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) };
  let next = state;
  for (const e of events) {
    switch (e.type) {
      case 'staffDecided': {
        const d = e as Extract<WorkEvent, { type: 'staffDecided' }>;
        if (d.station === 'applications' && d.done === 'decline' && d.mistake !== null) {
          const application = findApplication(next, d.itemId);
          if (application === undefined || !application.truth.sound) break;
          const decision = next.work.decisions.find((x) => x.id === d.decisionId) as StaffDecision;
          const cost: IncidentCost = { cause: 'soundDeclined', decisionId: decision.id, paymentId: null, chargebackId: null, settlementDay: null, day: decision.day, minute: decision.minute, amount: monthlyMargin(application.type, params), fromCash: null, postingIds: [] };
          next = addCost(next, d.staffId, 'applications', d.mistake, decision, cost, raised);
          break;
        }
        if (d.station !== 'authorisation' || d.done !== 'decline' || d.mistake === null) break;
        const payment = next.payments.items.find((p) => p.id === d.itemId);
        if (payment === undefined || payment.truth.fraudulent) break;
        const decision = next.work.decisions.find((x) => x.id === d.decisionId) as StaffDecision;
        const forgone = decisionOutlook(payment, findMerchant(next, payment.merchantId), params).approveEarns;
        const cost: IncidentCost = { cause: 'falseDecline', decisionId: decision.id, paymentId: payment.id, chargebackId: null, settlementDay: null, day: decision.day, minute: decision.minute, amount: forgone, fromCash: null, postingIds: [] };
        next = addCost(next, d.staffId, 'authorisation', d.mistake, decision, cost, raised);
        break;
      }
      case 'chargebackArrived': {
        const a = e as Extract<DisputeEvent, { type: 'chargebackArrived' }>;
        const at = atOf(postings.get(a.postingId), now);
        const total = a.amount + a.fee;
        const base = { paymentId: a.paymentId, chargebackId: a.chargebackId, settlementDay: null, ...at, amount: total, fromCash: total, postingIds: [a.postingId] };
        const decision = decisionOn(next, 'authorisation', a.paymentId);
        if (decision !== undefined && decision.done === 'approve' && decision.mistake !== null) {
          next = addCost(next, decision.staffId, 'authorisation', decision.mistake, decision, { ...base, cause: 'chargedBack', decisionId: decision.id }, raised);
          break;
        }
        const approval = mistakenApproval(next, a.merchantId);
        if (approval === undefined) break;
        next = addCost(next, approval.staffId, 'applications', approval.mistake as MistakeKind, approval, { ...base, cause: 'unsoundApproved', decisionId: approval.id }, raised);
        break;
      }
      case 'chargebackWon': {
        const w = e as Extract<DisputeEvent, { type: 'chargebackWon' }>;
        next = updateCost(
          next,
          (c) => CHARGED_BACK.has(c.cause) && c.chargebackId === w.chargebackId,
          (c) => ({ ...c, fromCash: (c.fromCash ?? 0) - w.amountReturned, postingIds: [...c.postingIds, w.postingId] }),
        );
        break;
      }
      case 'chargebackRecovered': {
        const r = e as Extract<DisputeEvent, { type: 'chargebackRecovered' }>;
        const recovery = r.postingId === null ? [] : [r.postingId];
        next = updateCost(
          next,
          (c) => CHARGED_BACK.has(c.cause) && c.chargebackId === r.chargebackId,
          (c) => ({ ...c, fromCash: r.fromCash, postingIds: [...c.postingIds, ...recovery] }),
        );
        const c = next.disputes.items.find((x) => x.id === r.chargebackId);
        const outcome = c?.outcome;
        if (c === undefined || outcome == null || !isStaff(outcome.heldBy)) break;
        const at = atOf(r.postingId === null ? undefined : postings.get(r.postingId), { day: outcome.day, minute: outcome.minute });
        const base = { decisionId: null, paymentId: c.paymentId, chargebackId: c.id, settlementDay: null, ...at, amount: r.total, fromCash: r.fromCash, postingIds: [c.debitPostingId, ...recovery] };
        if (outcome.result === 'lostByDefault') {
          next = addCost(next, outcome.heldBy, 'disputes', 'slip', null, { ...base, cause: 'deadlineMissed' }, raised);
        } else if (outcome.result === 'accepted') {
          const decision = decisionOn(next, 'disputes', c.id);
          if (decision === undefined || decision.done !== 'accept' || decision.mistake === null) break;
          next = addCost(next, decision.staffId, 'disputes', decision.mistake, decision, { ...base, cause: 'chargebackAccepted', decisionId: decision.id }, raised);
        }
        break;
      }
      case 'prearbRecovered': {
        const r = e as Extract<PrearbEvent, { type: 'prearbRecovered' }>;
        const moved = [r.debitPostingId, ...(r.postingId === null ? [] : [r.postingId])];
        // A case lost on a payment approved by mistake costs that approval again what the first win gave back.
        next = updateCost(
          next,
          (c) => CHARGED_BACK.has(c.cause) && c.chargebackId === r.chargebackId,
          (c) => ({ ...c, fromCash: (c.fromCash ?? 0) + r.fromCash, postingIds: [...c.postingIds, ...moved] }),
        );
        const c = next.disputes.items.find((x) => x.id === r.chargebackId);
        const outcome = c?.prearb?.outcome;
        if (c === undefined || outcome == null || !isStaff(outcome.heldBy)) break;
        const at = atOf(postings.get(r.debitPostingId), { day: outcome.day, minute: outcome.minute });
        const base = { decisionId: null, paymentId: c.paymentId, chargebackId: c.id, settlementDay: null, ...at, amount: r.total, fromCash: r.fromCash, postingIds: moved };
        if (outcome.result === 'lostByDefault') {
          next = addCost(next, outcome.heldBy, 'disputes', 'slip', null, { ...base, cause: 'deadlineMissed' }, raised);
        } else if (outcome.result === 'accepted') {
          const decision = decisionOn(next, 'disputes', r.caseId);
          if (decision === undefined || decision.done !== 'accept' || decision.mistake === null) break;
          next = addCost(next, decision.staffId, 'disputes', decision.mistake, decision, { ...base, cause: 'chargebackAccepted', decisionId: decision.id }, raised);
        }
        break;
      }
      case 'breakPaidOver': {
        const b = e as Extract<SettlementEvent, { type: 'breakPaidOver' }>;
        if (!isStaff(b.by)) break;
        const at = atOf(postings.get(b.postingId), now);
        const decision = [...next.work.decisions].reverse().find((d) => d.station === 'settlement' && d.staffId === b.by && d.day === at.day && d.done === 'runOverBreak');
        if (decision === undefined || decision.mistake === null) break;
        const cost: IncidentCost = { cause: 'paidOverBreak', decisionId: decision.id, paymentId: b.paymentId, chargebackId: null, settlementDay: at.day, ...at, amount: b.amount, fromCash: b.amount, postingIds: [b.postingId] };
        next = addCost(next, decision.staffId, 'settlement', decision.mistake, decision, cost, raised);
        break;
      }
      case 'payoutsDelayed': {
        const p = e as Extract<SettlementEvent, { type: 'payoutsDelayed' }>;
        const decision = next.work.decisions.find((d) => d.station === 'settlement' && d.day === p.day);
        if (decision === undefined || decision.done !== 'skip' || decision.mistake === null) break;
        const cost: IncidentCost = { cause: 'payoutsDelayed', decisionId: decision.id, paymentId: null, chargebackId: null, settlementDay: p.day, day: p.day, minute: params.clock.cutoffMinute, amount: p.total, fromCash: null, postingIds: [] };
        next = addCost(next, decision.staffId, 'settlement', decision.mistake, decision, cost, raised);
        break;
      }
    }
  }
  return { state: next, events: raised };
}

/** The open incidents, newest first. */
export function openIncidents(state: GameState): Incident[] {
  return state.incidents.items.filter((i) => i.status === 'open').reverse();
}

/** What an incident has cost you so far: money lost from your cash, margin forgone, payouts delayed. */
export function incidentTotals(incident: Incident): { readonly lost: Pence; readonly fromCash: Pence; readonly forgone: Pence; readonly delayed: Pence } {
  let lost = 0;
  let fromCash = 0;
  let forgone = 0;
  let delayed = 0;
  for (const c of incident.costs) {
    const kind = COST_KIND[c.cause];
    if (kind === 'lost') {
      lost += c.amount;
      fromCash += c.fromCash ?? 0;
    } else if (kind === 'forgone') forgone += c.amount;
    else delayed += c.amount;
  }
  return { lost, fromCash, forgone, delayed };
}

/** Whether the member's queue was taken back by the player. */
export function isBenched(state: GameState, staffId: string): boolean {
  return state.incidents.benched.includes(staffId as StaffHolder);
}

/** Coaching under way for the member, if any. */
export function coachingOf(state: GameState, staffId: string): Coaching | undefined {
  return state.incidents.coaching.find((c) => c.staffId === staffId && !c.done);
}

/** The margin a month of a merchant type's expected volume earns: its service charge less interchange and scheme fees. */
export function monthlyMargin(type: MerchantTypeId, params: Params): Pence {
  return applyBps(expectedMonthlyVolume(type, params), params.merchants.types[type].mscBps - params.payments.interchangeAndSchemeBps);
}

/** The role that works `station`: one role per station. */
export function roleFor(station: RuleStation, params: Params): StaffRole {
  const role = (Object.keys(params.staff.roles) as StaffRole[]).find((r) => params.staff.roles[r].station === station);
  if (role === undefined) throw new RangeError(`no role works ${station}`);
  return role;
}

/** Why the member cannot be coached now, or null. */
export function coachError(state: GameState, member: StaffMember, params: Params): string | null {
  if (member.skill >= params.staff.maxSkill) return `${member.name} is already at the top skill level`;
  if (coachingOf(state, member.id) !== undefined) return `${member.name} is already being coached`;
  return null;
}

/** The stations the member could move to: every other station with a queue. */
export function moveTargets(state: GameState, member: StaffMember, params: Params): RuleStation[] {
  const here = params.staff.roles[member.role].station;
  return RULE_STATIONS.filter((s) => s !== here && roleOpen(state, roleFor(s, params), params));
}

/** “a”, “a or b”, “a, b or c”. */
const orList = (items: readonly string[]) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} or ${items[items.length - 1]}`);

/** Why `response` cannot be given to incident `incidentId` now, or null. */
export function responseError(state: GameState, incidentId: unknown, response: unknown, station: unknown, params: Params): string | null {
  if (typeof incidentId !== 'string' || incidentId.length === 0 || incidentId.length > 32) return 'incident id must be 1 to 32 characters';
  const incident = state.incidents.items.find((i) => i.id === incidentId);
  if (incident === undefined) return `no incident ${incidentId}`;
  if (incident.status !== 'open') return `incident ${incidentId} is already closed`;
  if (typeof response !== 'string' || !(RESPONSES as readonly string[]).includes(response)) return `response must be one of ${RESPONSES.join(', ')}`;
  const member = state.staff.members.find((m) => m.id === incident.staffId);
  if (member === undefined) return 'that staff member has left';
  if (response === 'move') {
    if (typeof station !== 'string' || !moveTargets(state, member, params).includes(station as RuleStation)) return `${member.name} can move to ${orList(moveTargets(state, member, params)) || 'no other station'}`;
  } else if (station !== undefined) return 'only a move takes a station';
  if (response === 'coach') return coachError(state, member, params);
  if (response === 'takeBack' && isBenched(state, member.id)) return `you already took back ${member.name}'s queue`;
  return null;
}

/** Gives every open chargeback the member holds back to the player. */
function handBack(state: GameState, staffId: StaffHolder): GameState {
  if (!state.disputes.items.some((c) => c.status === 'open' && c.heldBy === staffId)) return state;
  const items = state.disputes.items.map((c) => (c.status === 'open' && c.heldBy === staffId ? { ...c, heldBy: 'player' as const } : c));
  return { ...state, disputes: { ...state.disputes, items } };
}

const withoutRules = (state: GameState, staffId: StaffHolder): GameState => ({ ...state, work: { ...state.work, rules: state.work.rules.filter((r) => r.staffId !== staffId) } });
const unbench = (state: GameState, staffId: StaffHolder): GameState =>
  isBenched(state, staffId) ? { ...state, incidents: { ...state.incidents, benched: state.incidents.benched.filter((b) => b !== staffId) } } : state;

/** What letting the member go today pays them: their salary for the business days of this pay period they worked. */
export function finalPay(member: StaffMember, day: number, params: Params): { days: number; amount: Pence } {
  const period = params.staff.payPeriodDays;
  const periodStart = day - ((day - 1) % period);
  const days = day - Math.max(member.hiredDay, periodStart) + 1;
  return { days, amount: mulDivHalfUp(member.salaryPence, days, period) };
}

/** Gives the response; check `responseError` first. Closes every open incident of the same staff member. */
export function respond(state: GameState, incidentId: string, response: IncidentResponseKind, station: RuleStation | null, params: Params): { state: GameState; events: IncidentEvent[] } {
  const error = responseError(state, incidentId, response, station ?? undefined, params);
  if (error !== null) throw new RangeError(error);
  const incident = state.incidents.items.find((i) => i.id === incidentId) as Incident;
  const staffId = incident.staffId;
  const member = state.staff.members.find((m) => m.id === staffId) as StaffMember;
  const at: At = { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) };
  const events: IncidentEvent[] = [];
  let next = state;
  switch (response) {
    case 'coach': {
      const cost = params.incidents.coachCostPence;
      const made = post(next.ledger, {
        ...at,
        memo: `Coaching for ${member.name} after ${incidentId}`,
        lines: [
          { account: 'coaching', amount: cost },
          { account: 'cash', amount: -cost },
        ],
      });
      const coaching: Coaching = { staffId, incidentId, startDay: at.day, skillDay: at.day + params.incidents.coachDays, cost, postingId: made.posting.id, done: false };
      next = { ...next, ledger: made.ledger, incidents: { ...next.incidents, coaching: [...next.incidents.coaching, coaching] } };
      events.push({ type: 'coachingStarted', staffId, cost, skillDay: coaching.skillDay, postingId: made.posting.id });
      break;
    }
    case 'move': {
      const role = roleFor(station as RuleStation, params);
      const members = next.staff.members.map((m) => (m.id === staffId ? { ...m, role } : m));
      next = unbench(withoutRules(handBack({ ...next, staff: { ...next.staff, members } }, staffId), staffId), staffId);
      events.push({ type: 'staffMoved', staffId, role });
      break;
    }
    case 'takeBack':
      next = handBack({ ...next, incidents: { ...next.incidents, benched: [...next.incidents.benched, staffId] } }, staffId);
      events.push({ type: 'queueTakenBack', staffId });
      break;
    case 'letGo': {
      const pay = finalPay(member, at.day, params);
      let postingId: string | null = null;
      if (pay.amount > 0) {
        const made = post(next.ledger, {
          ...at,
          memo: `Final pay for ${member.name}: ${pay.days} business day${pay.days === 1 ? '' : 's'} of this pay period`,
          lines: [
            { account: 'salaries', amount: pay.amount },
            { account: 'cash', amount: -pay.amount },
          ],
        });
        next = { ...next, ledger: made.ledger };
        postingId = made.posting.id;
      }
      const leaver: Leaver = { staffId, incidentId, ...at, days: pay.days, finalPay: pay.amount, postingId };
      next = handBack(withoutRules(next, staffId), staffId);
      next = unbench(next, staffId);
      next = {
        ...next,
        staff: { ...next.staff, members: next.staff.members.filter((m) => m.id !== staffId), former: [...next.staff.former, member] },
        incidents: { ...next.incidents, leavers: [...next.incidents.leavers, leaver], coaching: next.incidents.coaching.filter((c) => c.staffId !== staffId || c.done) },
      };
      events.push({ type: 'staffLetGo', staffId, finalPay: pay.amount, postingId });
      break;
    }
    case 'editRule':
    case 'hire':
      break;
  }
  const record: IncidentResponse = { kind: response, ...at, station: response === 'move' ? station : null };
  const items = next.incidents.items.map((i) => {
    if (i.status !== 'open' || i.staffId !== staffId) return i;
    events.push({ type: 'incidentClosed', incidentId: i.id, response });
    return { ...i, status: 'closed' as const, response: record };
  });
  return { state: { ...next, incidents: { ...next.incidents, items } }, events };
}

/** Why the member's queue cannot be given back now, or null. */
export function giveBackError(state: GameState, staffId: unknown): string | null {
  if (typeof staffId !== 'string') return 'staff id must be text';
  if (!isBenched(state, staffId)) return `no queue of ${staffId.slice(0, 32)} was taken back`;
  return null;
}

/** The member works their queue again. Check `giveBackError` first. */
export function giveQueueBack(state: GameState, staffId: StaffHolder): { state: GameState; events: IncidentEvent[] } {
  return { state: unbench(state, staffId), events: [{ type: 'queueGivenBack', staffId }] };
}

/** At the open of business day `day`, coaching due ends and the member's skill rises by one level. */
export function finishCoaching(state: GameState, day: number, params: Params): { state: GameState; events: IncidentEvent[] } {
  const due = state.incidents.coaching.filter((c) => !c.done && c.skillDay <= day);
  if (due.length === 0) return { state, events: [] };
  const events: IncidentEvent[] = [];
  const ids = new Set(due.map((c) => c.staffId));
  const members = state.staff.members.map((m) => {
    if (!ids.has(m.id as StaffHolder)) return m;
    const skill = Math.min(params.staff.maxSkill, m.skill + 1);
    events.push({ type: 'staffCoached', staffId: m.id as StaffHolder, skill });
    return { ...m, skill };
  });
  const coaching = state.incidents.coaching.map((c) => (due.includes(c) ? { ...c, done: true } : c));
  return { state: { ...state, staff: { ...state.staff, members }, incidents: { ...state.incidents, coaching } }, events };
}

/** Every way the incident parameters break incidents or the first-mistake guarantee; empty when they are sound. */
export function incidentParamsErrors(p: Params['incidents'], params: Pick<Params, 'disputes'>): string[] {
  const errors: string[] = [];
  const whole = (n: number, from: number) => Number.isSafeInteger(n) && n >= from;
  if (!whole(p.coachCostPence, 1)) errors.push('coachCostPence must be whole pence, from 1');
  if (!whole(p.coachDays, 1)) errors.push('coachDays must be whole business days, from 1');
  if (!whole(p.firstMistakeChargebackDays, 1) || p.firstMistakeChargebackDays > Math.min(2, params.disputes.windowDays)) {
    errors.push('firstMistakeChargebackDays must be 1 or 2 business days, and no more than windowDays');
  }
  return errors;
}
