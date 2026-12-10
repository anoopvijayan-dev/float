// The four roles and the stations they work (R47): payments analyst (the authorisation queue),
// disputes analyst, settlement and reconciliation analyst, and underwriter (merchant applications).
// A role can be hired, and a staff member moved to it, only while its station has a queue: the
// applications station has none when the build switches onboarding off, as merchants then arrive
// pre-approved (R81).

import { STAFF_ROLES, type Params, type StaffParams, type StaffRole } from '../../params/params.ts';
import { onboardingOf } from '../onboarding.ts';
import type { GameState } from '../state.ts';

export type StaffStation = StaffParams['roles'][StaffRole]['station'];

/** Whether the station has a queue to work in this game. */
export function stationOpen(state: GameState, station: StaffStation): boolean {
  return station !== 'applications' || onboardingOf(state).enabled;
}

/** Whether the role's station has a queue to work, so the role can be hired. */
export function roleOpen(state: GameState, role: StaffRole, params: Params): boolean {
  return stationOpen(state, params.staff.roles[role].station);
}

/** The roles that can be hired now, in the order the hiring screen lists them. */
export function openRoles(state: GameState, params: Params): StaffRole[] {
  return STAFF_ROLES.filter((role) => roleOpen(state, role, params));
}
