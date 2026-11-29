// Hiring (R45, R47). Hiring unlocks once the player has done each core job (reviewed a payment,
// responded to a chargeback and run a settlement), or at the cutoff of business day 3 at the
// latest, and the game then prompts the first hire. Each role works one station's queue and offers
// a slate of 2–3 fictional candidates, each with a skill level, a salary for each pay period and a
// daily capacity, all drawn from the staff stream of the seeded generator (R20). Hiring a candidate
// puts them at a desk at their station and draws a fresh slate for that role. Salaries are paid from
// cash on each payday (payroll.ts). Until the first hire the run cannot end (R41, bank.ts).
//
// The underwriter's station, merchant applications, has no queue until onboarding is built, so that
// role is listed but cannot be hired yet. How staff work their queue comes with the rules engine.

import { STAFF_ROLES, type Params, type StaffParams, type StaffRole } from '../../params/params.ts';
import { personName } from '../names.ts';
import { createRng, nextIntBetween, type RngState } from '../rng.ts';
import type { Pence } from '../money.ts';
import type { GameState } from '../state.ts';

/** The core jobs whose first doing unlocks hiring; the tutorial's steps by the same names. */
export const CORE_JOBS = ['reviewPayment', 'respondChargeback', 'runSettlement'] as const;

export type CoreJob = (typeof CORE_JOBS)[number];

/** The stations that have a queue to work today. */
export const OPEN_STATIONS: readonly StaffParams['roles'][StaffRole]['station'][] = Object.freeze(['authorisation', 'disputes', 'settlement']);

export interface Candidate {
  readonly id: string;
  readonly role: StaffRole;
  readonly name: string;
  /** From 1 to the parameters' maxSkill. */
  readonly skill: number;
  /** Paid for each pay period, from cash. */
  readonly salaryPence: Pence;
  /** Items a business day they can work. */
  readonly capacity: number;
}

export interface StaffMember extends Candidate {
  readonly hiredDay: number;
  readonly hiredMinute: number;
}

export interface HiringUnlock {
  readonly day: number;
  readonly minute: number;
  /** `coreJobs`: the player did each core job; `dayEnd`: the cutoff of the last day hiring waits for. */
  readonly why: 'coreJobs' | 'dayEnd';
}

export interface StaffState {
  /** The stream candidates are drawn from, apart from the payments' stream. */
  readonly rng: RngState;
  /** Which core jobs the player has done at least once. */
  readonly jobs: { readonly [J in CoreJob]: boolean };
  readonly unlocked: HiringUnlock | null;
  /** Whether the prompt to make the first hire is showing. */
  readonly prompt: boolean;
  /** The slate each open role offers now. Empty until hiring unlocks. */
  readonly candidates: readonly Candidate[];
  /** Everyone on staff, in the order they were hired. */
  readonly members: readonly StaffMember[];
  /** Everyone let go, in the order they left, as they were when they left. */
  readonly former: readonly StaffMember[];
  /** The number the next candidate's id takes. */
  readonly nextId: number;
}

export type StaffEvent =
  | { readonly type: 'hiringUnlocked'; readonly why: HiringUnlock['why']; readonly day: number; readonly minute: number }
  | { readonly type: 'staffHired'; readonly staffId: string; readonly role: StaffRole; readonly salaryPence: Pence }
  | { readonly type: 'hirePromptDismissed' };

export function createStaff(seed: number): StaffState {
  return {
    rng: createRng((seed ^ 0x5be0cd19) >>> 0),
    jobs: { reviewPayment: false, respondChargeback: false, runSettlement: false },
    unlocked: null,
    prompt: false,
    candidates: [],
    members: [],
    former: [],
    nextId: 1,
  };
}

/** Whether the player has made their first hire, after which the run can end (R41). */
export function firstHireMade(state: GameState): boolean {
  return state.staff.members.length > 0 || state.staff.former.length > 0;
}

/** Whether the role's station has a queue to work, so the role can be hired. */
export function roleOpen(role: StaffRole, params: Params): boolean {
  return OPEN_STATIONS.includes(params.staff.roles[role].station);
}

/** Every way the staff parameters break hiring or payroll; empty when they are sound. */
export function staffParamsErrors(p: StaffParams): string[] {
  const errors: string[] = [];
  const whole = (n: number, from: number) => Number.isSafeInteger(n) && n >= from;
  if (!whole(p.unlockByDay, 1)) errors.push('unlockByDay must be a whole business day from 1');
  if (!whole(p.candidatesPerRole.min, 1) || !whole(p.candidatesPerRole.max, p.candidatesPerRole.min)) errors.push('candidatesPerRole must be whole numbers from 1 with min <= max');
  if (!whole(p.maxSkill, 1)) errors.push('maxSkill must be a whole number from 1');
  if (!whole(p.salaryNoisePence, 0)) errors.push('salaryNoisePence must be whole pence, 0 or more');
  if (!whole(p.payPeriodDays, 1)) errors.push('payPeriodDays must be whole business days from 1');
  for (const role of STAFF_ROLES) {
    const r = p.roles[role];
    if (!whole(r.salaryBasePence - p.salaryNoisePence, 1) || !whole(r.salaryPerSkillPence, 0)) errors.push(`${role} salary must be whole pence, always above zero`);
    if (!whole(r.capacityBase, 1) || !whole(r.capacityPerSkill, 0)) errors.push(`${role} capacity must be whole items, from 1`);
  }
  return errors;
}

/** A salary and a capacity for `skill` in `role`, before the salary's noise. */
export function rateFor(role: StaffRole, skill: number, params: Params): { salaryPence: Pence; capacity: number } {
  const r = params.staff.roles[role];
  return { salaryPence: r.salaryBasePence + r.salaryPerSkillPence * (skill - 1), capacity: r.capacityBase + r.capacityPerSkill * (skill - 1) };
}

function takenNames(staff: StaffState, without: StaffRole | null): Set<string> {
  return new Set([...staff.members.map((m) => m.name), ...staff.candidates.filter((c) => c.role !== without).map((c) => c.name)]);
}

/** A fresh slate for `role`, replacing the one it had. */
function drawSlate(staff: StaffState, role: StaffRole, params: Params): StaffState {
  const p = params.staff;
  const taken = takenNames(staff, role);
  let rng = staff.rng;
  let nextId = staff.nextId;
  const count = nextIntBetween(rng, p.candidatesPerRole.min, p.candidatesPerRole.max);
  rng = count.rng;
  const slate: Candidate[] = [];
  for (let i = 0; i < count.value; i++) {
    const name = personName(rng, taken);
    const skill = nextIntBetween(name.rng, 1, p.maxSkill);
    const noise = nextIntBetween(skill.rng, -p.salaryNoisePence, p.salaryNoisePence);
    rng = noise.rng;
    taken.add(name.value);
    const rate = rateFor(role, skill.value, params);
    slate.push({ id: `staff-${nextId++}`, role, name: name.value, skill: skill.value, salaryPence: rate.salaryPence + noise.value, capacity: rate.capacity });
  }
  const others = staff.candidates.filter((c) => c.role !== role);
  return { ...staff, rng, nextId, candidates: [...others, ...slate] };
}

/** Unlocks hiring now, drawing each open role's slate and prompting the first hire. No change once unlocked. */
export function unlockHiring(state: GameState, at: { readonly day: number; readonly minute: number }, why: HiringUnlock['why'], params: Params): { state: GameState; events: StaffEvent[] } {
  if (state.staff.unlocked !== null) return { state, events: [] };
  let staff: StaffState = { ...state.staff, unlocked: { ...at, why }, prompt: !firstHireMade(state) };
  for (const role of STAFF_ROLES) if (roleOpen(role, params)) staff = drawSlate(staff, role, params);
  return { state: { ...state, staff }, events: [{ type: 'hiringUnlocked', why, ...at }] };
}

/** The player did a core job: noted, and once every one is done, hiring unlocks (R45). */
export function noteJob(state: GameState, job: CoreJob, at: { readonly day: number; readonly minute: number }, params: Params): { state: GameState; events: StaffEvent[] } {
  const jobs = state.staff.jobs[job] ? state.staff.jobs : { ...state.staff.jobs, [job]: true };
  const noted = jobs === state.staff.jobs ? state : { ...state, staff: { ...state.staff, jobs } };
  if (!CORE_JOBS.every((j) => jobs[j])) return { state: noted, events: [] };
  return unlockHiring(noted, at, 'coreJobs', params);
}

/** At the cutoff of business day `day`: hiring unlocks if this is the last day it waits for (R45). */
export function unlockAtDayEnd(state: GameState, day: number, params: Params): { state: GameState; events: StaffEvent[] } {
  if (day < params.staff.unlockByDay) return { state, events: [] };
  return unlockHiring(state, { day, minute: params.clock.cutoffMinute }, 'dayEnd', params);
}

/** Why `candidateId` cannot be hired now, or null when they can. */
export function hireError(state: GameState, candidateId: unknown, params: Params): string | null {
  if (typeof candidateId !== 'string') return 'candidate id must be text';
  if (state.staff.unlocked === null) return 'hiring has not unlocked yet';
  const candidate = state.staff.candidates.find((c) => c.id === candidateId);
  if (candidate === undefined) return `no candidate ${candidateId}`;
  if (!roleOpen(candidate.role, params)) return `the ${params.staff.roles[candidate.role].name} role has no queue yet`;
  return null;
}

/** Hires the candidate: they join at their station's desk, and their role's slate is drawn afresh. Check `hireError` first. */
export function hire(state: GameState, candidateId: string, at: { readonly day: number; readonly minute: number }, params: Params): { state: GameState; events: StaffEvent[] } {
  const error = hireError(state, candidateId, params);
  if (error !== null) throw new RangeError(error);
  const candidate = state.staff.candidates.find((c) => c.id === candidateId) as Candidate;
  const member: StaffMember = { ...candidate, hiredDay: at.day, hiredMinute: at.minute };
  const staff = drawSlate({ ...state.staff, prompt: false, members: [...state.staff.members, member] }, candidate.role, params);
  return { state: { ...state, staff }, events: [{ type: 'staffHired', staffId: member.id, role: member.role, salaryPence: member.salaryPence }] };
}

/** Closes the first-hire prompt; hiring stays open from the station list. */
export function dismissHirePrompt(state: GameState): { state: GameState; events: StaffEvent[] } {
  if (!state.staff.prompt) throw new RangeError('no hiring prompt is showing');
  return { state: { ...state, staff: { ...state.staff, prompt: false } }, events: [{ type: 'hirePromptDismissed' }] };
}

/** The staff at a station, in the order they were hired. */
export function staffAt(state: GameState, station: StaffParams['roles'][StaffRole]['station'], params: Params): StaffMember[] {
  return state.staff.members.filter((m) => params.staff.roles[m.role].station === station);
}
