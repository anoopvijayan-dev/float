// Disputes, as a disputes analyst works them. Every open chargeback not escalated to the player is
// held by a disputes analyst, the one holding fewest, so when its deadline passes unworked it is
// lost by default in their name (R30, R51). Each works the chargebacks they hold, nearest deadline
// first. A fight goes in with the best evidence the merchant can supply: every piece that answers
// the reason. An escalation hands the chargeback to the player, with its deadline (R54).

import type { EvidenceKind, Params } from '../../../params/params.ts';
import { acceptChargeback, fightChargeback, winChanceBps, type Chargeback, type Holder } from '../../disputes.ts';
import type { GameState } from '../../state.ts';
import type { StaffMember } from '../hiring.ts';
import type { SignalValues } from '../rules.ts';
import type { StationWork, WorkApplied } from '../work.ts';

function chargeback(state: GameState, id: string): Chargeback {
  const found = state.disputes.items.find((c) => c.id === id);
  if (found === undefined) throw new RangeError(`no chargeback ${id}`);
  return found;
}

/** The evidence a staff member fights with: every piece the merchant can supply that answers the reason. */
export function bestEvidence(c: Chargeback, params: Params): EvidenceKind[] {
  return c.available.filter((k) => params.disputes.answerBps[c.reason][k] > 0);
}

/** The win chance a fight with the best evidence would have. */
export function bestWinBps(c: Chargeback, params: Params): number {
  return winChanceBps(c.reason, bestEvidence(c, params), params.disputes);
}

/** A chargeback's signals as the rules see them: the ones the disputes panel shows (R27, R28). */
export function disputeSignals(state: GameState, c: Chargeback, params: Params): SignalValues {
  return {
    reason: c.reason,
    amount: c.amount,
    winChance: bestWinBps(c, params),
    threeDsEvidence: c.available.includes('threeDsResult') ? 'yes' : 'no',
    daysToDeadline: Math.max(0, c.deadlineDay - state.clock.day),
  };
}

const held = (state: GameState, by: Holder) => state.disputes.items.filter((c) => c.status === 'open' && c.heldBy === by);

const byDeadline = (a: Chargeback, b: Chargeback) => a.deadlineDay - b.deadlineDay || Number(a.id.slice(3)) - Number(b.id.slice(3));

/**
 * Gives every open chargeback that is neither escalated nor already held by staff to the disputes
 * analyst holding fewest, the earliest hired on a tie. No change when there is no disputes analyst.
 */
export function assignChargebacks(state: GameState, analysts: readonly StaffMember[], escalated: ReadonlySet<string>): GameState {
  if (analysts.length === 0) return state;
  const counts = new Map<string, number>(analysts.map((m) => [m.id, held(state, m.id as Holder).length]));
  let changed = false;
  const items = state.disputes.items.map((c) => {
    if (c.status !== 'open' || c.heldBy !== 'player' || escalated.has(c.id)) return c;
    let pick = analysts[0];
    for (const m of analysts) if ((counts.get(m.id) as number) < (counts.get(pick.id) as number)) pick = m;
    counts.set(pick.id, (counts.get(pick.id) as number) + 1);
    changed = true;
    return { ...c, heldBy: pick.id as Holder };
  });
  return changed ? { ...state, disputes: { ...state.disputes, items } } : state;
}

export const DISPUTES_WORK: StationWork = {
  station: 'disputes',
  queue: (state, member) => held(state, member.id as Holder).sort(byDeadline).map((c) => c.id),
  queueSize: (state, member) => held(state, member.id as Holder).length,
  signals: (state, id, params) => disputeSignals(state, chargeback(state, id), params),
  // The right call is to fight what the best evidence gives a fair chance of winning, and accept the rest.
  rightCall: (state, id, params) => (bestWinBps(chargeback(state, id), params) >= params.work.fightFromBps ? 'fight' : 'accept'),
  // Accepting a chargeback the merchant's evidence would likely have won costs its amount.
  costly: (state, id, done, params) => done === 'accept' && bestWinBps(chargeback(state, id), params) >= params.work.fightFromBps,
  deadline: (state, id, params) => ({ day: chargeback(state, id).deadlineDay, minute: params.clock.cutoffMinute }),
  apply(state: GameState, id: string, done, member: StaffMember, params: Params): WorkApplied {
    const by = member.id as Holder;
    if (done === 'accept') return acceptChargeback(state, id, params, by);
    if (done === 'fight') return fightChargeback(state, id, bestEvidence(chargeback(state, id), params), params, by);
    if (done !== 'escalate') throw new RangeError(`a disputes analyst cannot ${done} a chargeback`);
    // The player holds it from now on, with its deadline.
    const c = chargeback(state, id);
    return { state: { ...state, disputes: { ...state.disputes, items: state.disputes.items.map((x) => (x.id === id ? { ...c, heldBy: 'player' as const } : x)) } }, events: [] };
  },
};
