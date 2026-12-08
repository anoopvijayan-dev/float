// Merchant applications, as an underwriter works them (R42, R47). Their queue is every application
// waiting for a decision, oldest first, shared with any other underwriter; one escalated to the
// player is the player's. An approval takes the merchant on with its type's standard reserve (the
// player can change it later on the merchants panel), sending payments from the next business day.
// An escalation leaves the application for the player, who has until it is withdrawn (R54).

import type { Params } from '../../../params/params.ts';
import { approveApplication, declineApplication, findApplication, pendingApplications, type Application } from '../../onboarding.ts';
import type { GameState } from '../../state.ts';
import type { StaffMember } from '../hiring.ts';
import type { SignalValues } from '../rules.ts';
import type { StationWork, WorkApplied } from '../work.ts';

function application(state: GameState, id: string): Application {
  const found = findApplication(state, id);
  if (found === undefined) throw new RangeError(`no application ${id}`);
  return found;
}

/** An application's signals as the rules see them: the ones the applications panel shows (R42). */
export function applicationSignals(a: Application, params: Params): SignalValues {
  return {
    businessType: a.type,
    riskCategory: params.merchants.types[a.type].riskCategory,
    monthsTrading: a.signals.monthsTrading,
    websiteCheck: a.signals.websiteCheck,
    directorCheck: a.signals.directorCheck,
    expectedMonthlyVolume: a.signals.expectedMonthlyVolumePence,
    averageTicket: a.signals.averageTicketPence,
  };
}

/** Applications an underwriter would work: waiting, and not escalated to the player. */
function underwriterQueue(state: GameState): Application[] {
  const escalated = new Set(state.work.escalations.filter((e) => e.station === 'applications').map((e) => e.itemId));
  return pendingApplications(state).filter((a) => !escalated.has(a.id));
}

export const APPLICATIONS_WORK: StationWork = {
  station: 'applications',
  queue: (state) => underwriterQueue(state).map((a) => a.id),
  queueSize: (state, _member, sharing) => Math.ceil(underwriterQueue(state).length / sharing),
  signals: (state, id, params) => applicationSignals(application(state, id), params),
  // The right call is the truth the checks only hint at: take on the sound, turn away the unsound.
  rightCall: (state, id) => (application(state, id).truth.sound ? 'approve' : 'decline'),
  // Taking on an unsound merchant costs its losses to come; turning away a sound one forgoes its margin.
  costly: (state, id, done) => {
    const a = application(state, id);
    return (done === 'approve' && !a.truth.sound) || (done === 'decline' && a.truth.sound);
  },
  deadline: (state, id, params) => ({ day: application(state, id).expiresDay, minute: params.clock.cutoffMinute }),
  apply(state: GameState, id: string, done, member: StaffMember, params: Params): WorkApplied {
    const by = member.id as `staff-${number}`;
    // The player holds it from now on, with its deadline; it stays waiting.
    if (done === 'escalate') return { state, events: [] };
    if (done === 'decline') return declineApplication(state, id, by, params);
    if (done !== 'approve') throw new RangeError(`an underwriter cannot ${done} an application`);
    return approveApplication(state, id, params.reserves.starting[application(state, id).type], by, params);
  },
};
