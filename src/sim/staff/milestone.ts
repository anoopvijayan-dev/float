// The growth milestone and the office move (R56; a non-core system, R81). When the company makes
// the hire the parameters name (the third, by default) it has outgrown the garage, and the game
// offers a move to an office: a second 3D space with a desk for each member of staff. Hires let go
// still count: the milestone is the third hire made, not the third person on staff. The player
// moves at once from the prompt, or puts it off and moves later; the move is free and cannot be
// undone. No money moves and nothing is drawn from the generator.
//
// With the system switched off by build flag nothing is offered and the game stays in the garage.
// A game saved in the office and played on by such a build is shown in the garage; it keeps its
// move, so a build with the flag back on shows the office again. A game saved before the office
// existed reads as the move off with nothing offered, until the build's flag switches it on, and
// then a game already past the milestone is offered the move at once.

import type { Params } from '../../params/params.ts';
import { minuteOfDay } from '../clock.ts';
import type { GameState } from '../state.ts';

export interface GameMoment {
  readonly day: number;
  readonly minute: number;
}

export interface OfficeState {
  /** False when the build switched the office move off: nothing is offered and the game stays in the garage. */
  readonly enabled: boolean;
  /** When the company reached the growth milestone and the move was offered, or null. */
  readonly offered: GameMoment | null;
  /** Whether the prompt to move is showing. */
  readonly prompt: boolean;
  /** When the company moved into the office, or null while it is in the garage. */
  readonly moved: GameMoment | null;
}

export type OfficeEvent =
  | { readonly type: 'officeOffered'; readonly day: number; readonly minute: number; readonly hires: number }
  | { readonly type: 'movedToOffice'; readonly day: number; readonly minute: number }
  | { readonly type: 'officePromptDismissed' };

export function createOffice(enabled: boolean): OfficeState {
  return { enabled, offered: null, prompt: false, moved: null };
}

/** What a game saved before the office existed reads as. */
export const OFFICE_ABSENT: OfficeState = Object.freeze(createOffice(false));

export function officeOf(state: GameState): OfficeState {
  return state.office ?? OFFICE_ABSENT;
}

/** Every hire made, those let go included. */
export function hiresMade(state: GameState): number {
  return state.staff.members.length + state.staff.former.length;
}

/** Whether the game is played in the office now: moved, and the build has the office. */
export function inOffice(state: GameState): boolean {
  const office = officeOf(state);
  return office.enabled && office.moved !== null;
}

/** Offers the move once the company has made the milestone hire; no change otherwise. */
export function reachMilestone(state: GameState, at: GameMoment, params: Params): { state: GameState; events: OfficeEvent[] } {
  const office = officeOf(state);
  const hires = hiresMade(state);
  if (!office.enabled || office.offered !== null || hires < params.staff.officeMilestoneHires) return { state, events: [] };
  return {
    state: { ...state, office: { ...office, offered: { day: at.day, minute: at.minute }, prompt: true } },
    events: [{ type: 'officeOffered', day: at.day, minute: at.minute, hires }],
  };
}

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];

/** Why the company cannot move to the office now, or null when it can. */
export function moveError(state: GameState, params: Params): string | null {
  const office = officeOf(state);
  if (!office.enabled) return 'the office move is switched off in this build';
  if (office.moved !== null) return 'the company is already in the office';
  if (office.offered === null) {
    const n = params.staff.officeMilestoneHires;
    return `the office is not on offer yet: it comes with your ${ORDINALS[n - 1] ?? `${n}th`} hire`;
  }
  return null;
}

/** Moves the company into the office. Check `moveError` first. */
export function moveToOffice(state: GameState, at: GameMoment): { state: GameState; events: OfficeEvent[] } {
  const office = officeOf(state);
  return {
    state: { ...state, office: { ...office, prompt: false, moved: { day: at.day, minute: at.minute } } },
    events: [{ type: 'movedToOffice', day: at.day, minute: at.minute }],
  };
}

/** Closes the prompt to move; the offer stands, and the move is made later from the desk. */
export function dismissOfficePrompt(state: GameState): { state: GameState; events: OfficeEvent[] } {
  const office = officeOf(state);
  if (!office.prompt) throw new RangeError('no office prompt is showing');
  return { state: { ...state, office: { ...office, prompt: false } }, events: [{ type: 'officePromptDismissed' }] };
}

/**
 * Plays a game on with the build's office flag. Switched off, the prompt closes and the game is shown
 * in the garage; switched on, a game already past the milestone is offered the move now.
 */
export function setOfficeEnabled(state: GameState, enabled: boolean, params: Params): { state: GameState; events: OfficeEvent[] } {
  const office = officeOf(state);
  if (office.enabled === enabled) return { state, events: [] };
  if (!enabled) return { state: { ...state, office: { ...office, enabled: false, prompt: false } }, events: [] };
  const on: GameState = { ...state, office: { ...office, enabled: true } };
  return reachMilestone(on, { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) }, params);
}
