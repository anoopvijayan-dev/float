// Settlement, as a settlement and reconciliation analyst works it. Their one item a day is the day's
// batch: at `settlementRunMinute`, if settlement has not run and something waits for it, the first
// settlement analyst hired decides it by their rules. Running it is the player's run in their name,
// with the sponsor bank's collateral sized at once (R33, R37). A slip leaves it unrun, so the cutoff
// passes and the payouts slip a day (R35). An escalation leaves it to the player before the cutoff.
//
// Reconciliation (R34) is part of the same item: the batch waits while a reconciliation break is
// open, even with nothing captured. Run as their rule says, the analyst first resolves every open
// break, so the payouts they hold are paid at the next open, then runs the batch. A slip with breaks
// open runs the batch over them instead (R50): the payouts are released unresolved, and each break's
// amount is written off from cash.

import type { Params } from '../../../params/params.ts';
import { settleCollateral } from '../../bank.ts';
import { minuteOfDay } from '../../clock.ts';
import type { Holder } from '../../disputes.ts';
import { openBreaks, payOverBreaks, resolveBreaks } from '../../recon.ts';
import { runSettlement, settlementPreview, unsettledCaptures } from '../../settlement.ts';
import type { GameState } from '../../state.ts';
import type { StaffMember } from '../hiring.ts';
import { misapplied, type DoneAction } from '../mistakes.ts';
import type { SignalValues, StationAction } from '../rules.ts';
import type { StationWork, WorkApplied } from '../work.ts';

/** The id of business day `day`'s batch as a work item. */
export const batchItemId = (day: number) => `settlement-day-${day}`;

/** The day's batch as the rules see it. */
export function settlementSignals(state: GameState): SignalValues {
  const captures = unsettledCaptures(state);
  return { capturesWaiting: captures.length, amountWaiting: captures.reduce((sum, p) => sum + p.signals.amount, 0) };
}

/** Whether the day's batch is still to be decided: not run, not decided by staff today, and something waiting for it or a break open. */
function batchWaiting(state: GameState, params: Params): boolean {
  const day = state.clock.day;
  if (state.settlement.lastRunDay === day) return false;
  if (state.work.decisions.some((d) => d.station === 'settlement' && d.day === day)) return false;
  return settlementPreview(state, params).length > 0 || openBreaks(state).length > 0;
}

/** Runs the day's batch in `member`'s name when something waits for it, with the sponsor bank's collateral sized at once (R33, R37). */
function runBatch(state: GameState, by: Holder, params: Params): WorkApplied {
  if (settlementPreview(state, params).length === 0) return { state, events: [] };
  const settled = runSettlement(state, params, by);
  const batch = settled.state.settlement.batches[settled.state.settlement.batches.length - 1];
  const collateral = settleCollateral(settled.state, batch.id, { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) }, params);
  return { state: collateral.state, events: [...settled.events, ...collateral.events] };
}

export const SETTLEMENT_WORK: StationWork = {
  station: 'settlement',
  queue: (state, _member, params) => (batchWaiting(state, params) ? [batchItemId(state.clock.day)] : []),
  queueSize: (state, _member, _sharing, params) => (batchWaiting(state, params) ? 1 : 0),
  signals: (state) => settlementSignals(state),
  rightCall: () => 'run',
  // Running the batch never costs money; leaving it unrun is a slip or a judgement call, not a rule.
  costly: () => false,
  deadline: (state, _id, params) => ({ day: state.clock.day, minute: params.clock.cutoffMinute }),
  apply(state: GameState, _id: string, done, member: StaffMember, params: Params): WorkApplied {
    if (done === 'escalate' || done === 'skip') return { state, events: [] };
    const by = member.id as Holder;
    // Breaks are resolved, or paid over by a slip, before the batch runs, so only today's own breaks stay open.
    if (done === 'run' || done === 'runOverBreak') {
      const breaks = done === 'run' ? resolveBreaks(state, by, params) : payOverBreaks(state, by, params);
      const ran = runBatch(breaks.state, by, params);
      return { state: ran.state, events: [...breaks.events, ...ran.events] };
    }
    throw new RangeError(`a settlement analyst cannot ${done} settlement`);
  },
  // With a break open, a slip runs the batch over it; with none, a slip leaves the batch unrun.
  slip: (state: GameState, _id: string, action: StationAction): DoneAction | null => (action === 'run' && openBreaks(state).length > 0 ? 'runOverBreak' : misapplied('settlement', action)),
};
