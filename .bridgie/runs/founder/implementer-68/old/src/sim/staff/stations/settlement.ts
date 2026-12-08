// Settlement, as a settlement and reconciliation analyst works it. Their one item a day is the day's
// batch: at `settlementRunMinute`, if settlement has not run and something waits for it, the first
// settlement analyst hired decides it by their rules. Running it is the player's run in their name,
// with the sponsor bank's collateral sized at once (R33, R37). A slip leaves it unrun, so the cutoff
// passes and the payouts slip a day (R35). An escalation leaves it to the player before the cutoff.

import type { Params } from '../../../params/params.ts';
import { settleCollateral } from '../../bank.ts';
import { minuteOfDay } from '../../clock.ts';
import type { Holder } from '../../disputes.ts';
import { runSettlement, settlementPreview, unsettledCaptures } from '../../settlement.ts';
import type { GameState } from '../../state.ts';
import type { StaffMember } from '../hiring.ts';
import type { SignalValues } from '../rules.ts';
import type { StationWork, WorkApplied } from '../work.ts';

/** The id of business day `day`'s batch as a work item. */
export const batchItemId = (day: number) => `settlement-day-${day}`;

/** The day's batch as the rules see it. */
export function settlementSignals(state: GameState): SignalValues {
  const captures = unsettledCaptures(state);
  return { capturesWaiting: captures.length, amountWaiting: captures.reduce((sum, p) => sum + p.signals.amount, 0) };
}

/** Whether the day's batch is still to be decided: not run, not decided by staff today, and something waiting for it. */
function batchWaiting(state: GameState, params: Params): boolean {
  const day = state.clock.day;
  if (state.settlement.lastRunDay === day) return false;
  if (state.work.decisions.some((d) => d.station === 'settlement' && d.day === day)) return false;
  return settlementPreview(state, params).length > 0;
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
    if (done !== 'run') throw new RangeError(`a settlement analyst cannot ${done} settlement`);
    const settled = runSettlement(state, params, member.id as Holder);
    const batch = settled.state.settlement.batches[settled.state.settlement.batches.length - 1];
    const collateral = settleCollateral(settled.state, batch.id, { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock) }, params);
    return { state: collateral.state, events: [...settled.events, ...collateral.events] };
  },
};
