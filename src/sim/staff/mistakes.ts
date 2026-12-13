// Staff mistakes (R50, R51). Every mistake is one of three kinds, named the same in copy and code:
// - your rule: the rule did what it said and that cost money, such as declining every cross-border card;
// - slip: the staff member misapplied a rule, at a rate set by skill and workload, such as approving
//   what the rule declines, letting an evidence deadline pass unworked, or running settlement over
//   an unresolved reconciliation break;
// - judgement: a wrong call on a “use your judgement” item, at a rate set by skill.
//
// A slip grows with overload: the slip rate rises by `overloadSlipBps` for each daily capacity the
// staff member's queue is larger than their capacity, in proportion and rounded half up (half a
// capacity over adds half of it), up to `maxSlipBps` (R51).

import type { Params, StaffParams, WorkParams } from '../../params/params.ts';
import { mulDivHalfUp } from '../money.ts';
import type { RuleStation, StationAction } from './rules.ts';

export const MISTAKE_KINDS = ['yourRule', 'slip', 'judgement'] as const;

export type MistakeKind = (typeof MISTAKE_KINDS)[number];

/** The names the game shows for each kind. */
export const MISTAKE_NAMES: { readonly [K in MistakeKind]: string } = Object.freeze({ yourRule: 'your rule', slip: 'slip', judgement: 'judgement' });

/**
 * What a staff member did with an item: one of the station's actions; `skip` when a slip left the
 * day's batch unrun; or `runOverBreak` when a slip ran it over the reconciliation breaks still open
 * instead of resolving them (R34, R50).
 */
export type DoneAction = StationAction | 'skip' | 'runOverBreak';

export const SLIP_ACTIONS = ['skip', 'runOverBreak'] as const;

/** The slip rate before overload: lower for each skill level above 1. */
export function baseSlipBps(skill: number, w: WorkParams): number {
  return w.slipBaseBps - w.slipPerSkillBps * (skill - 1);
}

/** How far the queue is beyond the day's capacity: 0 when it fits. */
export function overloadOf(queue: number, capacity: number): number {
  return Math.max(0, queue - capacity);
}

/** The slip rate for a staff member of this skill and capacity with this many items in their queue (R50, R51). */
export function slipBps(skill: number, queue: number, capacity: number, w: WorkParams): number {
  const overload = mulDivHalfUp(overloadOf(queue, capacity), w.overloadSlipBps, capacity);
  return Math.min(w.maxSlipBps, baseSlipBps(skill, w) + overload);
}

/** The rate of wrong calls on “use your judgement” items: lower for each skill level above 1 (R50). */
export function judgementBps(skill: number, w: WorkParams): number {
  return w.judgementBaseBps - w.judgementPerSkillBps * (skill - 1);
}

/** What misapplying a rule's action does instead. Escalating is handing the item on, so it never slips. */
export function misapplied(station: RuleStation, action: StationAction): DoneAction | null {
  switch (action) {
    case 'approve':
      return 'decline';
    case 'decline':
      return 'approve';
    case 'accept':
      return 'fight';
    case 'fight':
      return 'accept';
    case 'run':
      return station === 'settlement' ? 'skip' : null;
    case 'escalate':
      return null;
  }
}

/** Every way the work parameters break staff work; empty when they are sound. */
export function workParamsErrors(w: WorkParams, params: Pick<Params, 'clock'> & { readonly staff: Pick<StaffParams, 'maxSkill'> }): string[] {
  const errors: string[] = [];
  const whole = (n: number, from: number) => Number.isSafeInteger(n) && n >= from;
  const bps = (n: number) => whole(n, 0) && n <= 10_000;
  if (!whole(w.maxRules, 1)) errors.push('maxRules must be a whole number from 1');
  if (!whole(w.maxConditions, 1)) errors.push('maxConditions must be a whole number from 1');
  if (!bps(w.slipBaseBps) || !whole(w.slipPerSkillBps, 0) || !bps(baseSlipBps(params.staff.maxSkill, w))) errors.push('the slip rate must stay from 0 to 10000 basis points at every skill');
  if (!bps(w.overloadSlipBps) || !bps(w.maxSlipBps)) errors.push('overloadSlipBps and maxSlipBps must be from 0 to 10000 basis points');
  if (!bps(w.judgementBaseBps) || !whole(w.judgementPerSkillBps, 0) || !bps(judgementBps(params.staff.maxSkill, w))) errors.push('the judgement error rate must stay from 0 to 10000 basis points at every skill');
  if (!bps(w.fightFromBps)) errors.push('fightFromBps must be from 0 to 10000 basis points');
  if (!whole(w.settlementRunMinute, params.clock.openMinute) || w.settlementRunMinute >= params.clock.cutoffMinute) errors.push('settlementRunMinute must fall in the business day, before the cutoff');
  return errors;
}
