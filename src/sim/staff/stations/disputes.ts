// Disputes, as a disputes analyst works them. Every open chargeback not escalated to the player is
// held by a disputes analyst, the one holding fewest, so when its deadline passes unworked it is
// lost by default in their name (R30, R51). Each works the chargebacks they hold, nearest deadline
// first. A fight goes in with the best evidence the merchant can supply: every piece that answers
// the reason. An escalation hands the chargeback to the player, with its deadline (R54).
//
// A pre-arbitration case (R29) is worked the same way, in the same queue, by the same rules: its
// signals are its own amount, deadline and the win chance a final fight would have. The right call
// on one is to fight when that costs less on average than accepting, as a lost case also costs the
// larger fee.

import type { EvidenceKind, Params } from '../../../params/params.ts';
import { acceptChargeback, fightChargeback, replaceChargeback, winChanceBps, type Chargeback, type Holder } from '../../disputes.ts';
import { acceptPrearb, fightPrearb, findPrearb, prearbWinBps, prearbWorthFighting, type PrearbCase } from '../../prearb.ts';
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

/** The pre-arbitration case `caseId` and its chargeback. */
function prearbCase(state: GameState, caseId: string): { chargeback: Chargeback; prearb: PrearbCase } {
  const chargeback = findPrearb(state, caseId);
  if (chargeback === undefined) throw new RangeError(`no pre-arbitration case ${caseId}`);
  return { chargeback, prearb: chargeback.prearb as PrearbCase };
}

/** Whether a disputes item is a pre-arbitration case rather than a chargeback. */
export const isPrearbId = (itemId: string) => itemId.startsWith('pa-');

/** The win chance a final fight on a case with the best evidence would have. */
export function bestPrearbWinBps(c: Chargeback, params: Params): number {
  return prearbWinBps(c.reason, bestEvidence(c, params), params);
}

/** A case's signals as the rules see them: the same signals as a chargeback's, for the case. */
export function prearbSignals(state: GameState, chargeback: Chargeback, params: Params): SignalValues {
  const c = chargeback.prearb as PrearbCase;
  return {
    reason: chargeback.reason,
    amount: c.amount,
    winChance: bestPrearbWinBps(chargeback, params),
    threeDsEvidence: chargeback.available.includes('threeDsResult') ? 'yes' : 'no',
    daysToDeadline: Math.max(0, c.deadlineDay - state.clock.day),
  };
}

/** Whether the right call on an item is to fight it. */
function worthFighting(state: GameState, id: string, params: Params): boolean {
  if (!isPrearbId(id)) return bestWinBps(chargeback(state, id), params) >= params.work.fightFromBps;
  const { chargeback: c, prearb } = prearbCase(state, id);
  return prearbWorthFighting(prearb, bestPrearbWinBps(c, params));
}

/** An item in a disputes queue: a chargeback or a pre-arbitration case, with its deadline. */
interface Held {
  readonly id: string;
  readonly deadlineDay: number;
}

/** The open chargebacks and open cases `by` holds. */
function held(state: GameState, by: Holder): Held[] {
  const items: Held[] = [];
  for (const c of state.disputes.items) {
    if (c.status === 'open' && c.heldBy === by) items.push(c);
    if (c.prearb?.status === 'open' && c.prearb.heldBy === by) items.push(c.prearb);
  }
  return items;
}

// Nearest deadline first; then chargebacks before cases, each in the order they came.
const byDeadline = (a: Held, b: Held) => a.deadlineDay - b.deadlineDay || Number(isPrearbId(a.id)) - Number(isPrearbId(b.id)) || Number(a.id.slice(3)) - Number(b.id.slice(3));

/**
 * Gives every open chargeback and open case that is neither escalated nor already held by staff to
 * the disputes analyst holding fewest, the earliest hired on a tie. No change when there is no
 * disputes analyst.
 */
export function assignChargebacks(state: GameState, analysts: readonly StaffMember[], escalated: ReadonlySet<string>): GameState {
  if (analysts.length === 0) return state;
  const counts = new Map<string, number>(analysts.map((m) => [m.id, held(state, m.id as Holder).length]));
  const pick = (): Holder => {
    let chosen = analysts[0];
    for (const m of analysts) if ((counts.get(m.id) as number) < (counts.get(chosen.id) as number)) chosen = m;
    counts.set(chosen.id, (counts.get(chosen.id) as number) + 1);
    return chosen.id as Holder;
  };
  let changed = false;
  const items = state.disputes.items.map((c) => {
    let next = c;
    if (c.status === 'open' && c.heldBy === 'player' && !escalated.has(c.id)) next = { ...next, heldBy: pick() };
    const pa = c.prearb;
    if (pa !== undefined && pa.status === 'open' && pa.heldBy === 'player' && !escalated.has(pa.id)) next = { ...next, prearb: { ...pa, heldBy: pick() } };
    if (next !== c) changed = true;
    return next;
  });
  return changed ? { ...state, disputes: { ...state.disputes, items } } : state;
}

export const DISPUTES_WORK: StationWork = {
  station: 'disputes',
  queue: (state, member) =>
    held(state, member.id as Holder)
      .sort(byDeadline)
      .map((c) => c.id),
  queueSize: (state, member) => held(state, member.id as Holder).length,
  signals: (state, id, params) => (isPrearbId(id) ? prearbSignals(state, prearbCase(state, id).chargeback, params) : disputeSignals(state, chargeback(state, id), params)),
  // The right call is to fight what the best evidence gives a fair chance of winning, and accept the rest.
  rightCall: (state, id, params) => (worthFighting(state, id, params) ? 'fight' : 'accept'),
  // Accepting what the merchant's evidence would likely have won costs its amount.
  costly: (state, id, done, params) => done === 'accept' && worthFighting(state, id, params),
  deadline: (state, id, params) => ({ day: isPrearbId(id) ? prearbCase(state, id).prearb.deadlineDay : chargeback(state, id).deadlineDay, minute: params.clock.cutoffMinute }),
  apply(state: GameState, id: string, done, member: StaffMember, params: Params): WorkApplied {
    const by = member.id as Holder;
    if (isPrearbId(id)) {
      const { chargeback: c, prearb } = prearbCase(state, id);
      if (done === 'accept') return acceptPrearb(state, id, params, by);
      if (done === 'fight') return fightPrearb(state, id, bestEvidence(c, params), params, by);
      if (done !== 'escalate') throw new RangeError(`a disputes analyst cannot ${done} a pre-arbitration case`);
      // The player holds it from now on, with its deadline.
      return { state: replaceChargeback(state, { ...c, prearb: { ...prearb, heldBy: 'player' } }), events: [] };
    }
    if (done === 'accept') return acceptChargeback(state, id, params, by);
    if (done === 'fight') return fightChargeback(state, id, bestEvidence(chargeback(state, id), params), params, by);
    if (done !== 'escalate') throw new RangeError(`a disputes analyst cannot ${done} a chargeback`);
    // The player holds it from now on, with its deadline.
    const c = chargeback(state, id);
    return { state: { ...state, disputes: { ...state.disputes, items: state.disputes.items.map((x) => (x.id === id ? { ...c, heldBy: 'player' as const } : x)) } }, events: [] };
  },
};
