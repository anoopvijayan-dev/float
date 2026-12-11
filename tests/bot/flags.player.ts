// A scripted player for the flag matrix (R81): it plays a game, new or continued from a save, through
// the core boundary only, and works every system the build has on as well as the core path. Where
// player.ts's bots stop a business day after the first-review report, this one plays on to the day
// it is given, so the systems that come later (more hires, the office move) are reached too.
//
// Each step it does what a player who keeps up would: the tutorial's jobs when prompted, the first
// hire the prompt offers, then the core path's queues nobody on staff works (payments by risk score,
// chargebacks fought when the best evidence would likely win, settlement an hour before the cutoff),
// its escalations, and the report. On top it works each non-core system it finds on: decides merchant
// applications on their checks, resolves reconciliation breaks, answers pre-arbitration cases, hires
// up to the growth milestone once the report is in, and moves to the office when offered. It never
// reads a hidden truth.

import type { Params } from '../../src/params/params.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command, type CommandPayloads, type CommandType, type SimEvent } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { pendingApplications } from '../../src/sim/onboarding.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { prearbQueue, prearbWinBps, prearbWorthFighting, type PrearbCase } from '../../src/sim/prearb.ts';
import { openBreaks } from '../../src/sim/recon.ts';
import { hiresMade, officeOf } from '../../src/sim/staff/milestone.ts';
import { openRoles } from '../../src/sim/staff/roles.ts';
import { bestWinBps } from '../../src/sim/staff/stations/disputes.ts';
import { openEscalations, stationOf } from '../../src/sim/staff/work.ts';
import type { GameState } from '../../src/sim/state.ts';
import { firstReviewOpen } from '../../src/sim/story.ts';

/** Game time a step advances. */
export const STEP_MS = 1_000;

/** What happened along the way, counted from the events, so a test can see each system was played. */
export interface MatrixRun {
  readonly state: GameState;
  readonly events: readonly SimEvent[];
  /** Commands the core refused: the player only sends what the game offers, so none should be. */
  readonly rejected: readonly string[];
  /** The business day the first-review report showed, or null. */
  readonly reportDay: number | null;
}

/** Plays `start` on until `stopDay`'s cutoff or the run ends. `prefix` keeps command ids apart from an earlier run's. */
export function playOn(start: GameState, params: Params, stopDay: number, prefix = 'm'): MatrixRun {
  let state = start;
  let n = 0;
  const events: SimEvent[] = [];
  const rejected: string[] = [];
  const run = <T extends CommandType>(type: T, payload: CommandPayloads[T]): void => {
    const out = applyCommand(state, { id: `${prefix}-${(n += 1)}`, type, payload } as Command, params);
    events.push(...out.events);
    for (const e of out.events) if (e.type === 'commandRejected') rejected.push(`${type}: ${e.reason}`);
    state = out.state;
  };
  let reportDay: number | null = null;
  // One hire a business day at most after the first, so payroll grows as a player's would.
  let lastHireDay = 0;
  const works = (station: string) => state.staff.members.some((m) => stationOf(m, params) === station && !state.incidents.benched.some((b) => b === m.id));
  const decide = (paymentId: string, riskScore: number) => run(riskScore >= 60 ? 'declinePayment' : 'approvePayment', { paymentId });
  const answer = (id: string) => {
    const c = state.disputes.items.find((x) => x.id === id);
    if (c === undefined || c.status !== 'open') return;
    if (bestWinBps(c, params) >= params.work.fightFromBps && c.available.length > 0) run('fightChargeback', { chargebackId: id, evidence: [...c.available] });
    else run('acceptChargeback', { chargebackId: id });
  };

  while (state.bank.runEnd === null && state.clock.day <= stopDay) {
    const prompt = state.tutorial.prompt;
    if (prompt !== null) {
      if (prompt === 'welcome') run('dismissTutorialPrompt', { step: 'welcome' });
      else if (prompt === 'reviewPayment') {
        const p = authorisationQueue(state)[0];
        decide(p.id, p.signals.riskScore);
      } else if (prompt === 'respondChargeback') answer(disputesQueue(state)[0].id);
      else run('runSettlement', {});
      if (state.tutorial.prompt === prompt) run('dismissTutorialPrompt', { step: prompt });
      continue;
    }
    if (state.staff.prompt && state.staff.members.length === 0) {
      run('hire', { candidateId: state.staff.candidates[0].id });
      lastHireDay = state.clock.day;
      continue;
    }
    if (firstReviewOpen(state)) {
      reportDay = state.clock.day;
      run('keepPlaying', {});
      continue;
    }
    if (officeOf(state).prompt) {
      run('moveToOffice', {});
      continue;
    }
    // Hires after the report, the cheapest for one role nobody fills yet, a day apart, up to the growth milestone.
    if (reportDay !== null && state.clock.day > lastHireDay && hiresMade(state) < params.staff.officeMilestoneHires) {
      const role = openRoles(state, params).find((r) => !state.staff.members.some((m) => m.role === r));
      const candidate = state.staff.candidates.filter((c) => c.role === role).sort((a, b) => a.salaryPence - b.salaryPence)[0];
      if (candidate !== undefined) {
        run('hire', { candidateId: candidate.id });
        lastHireDay = state.clock.day;
        continue;
      }
    }
    for (const e of openEscalations(state)) {
      if (e.station === 'authorisation') {
        const p = state.payments.items.find((x) => x.id === e.itemId);
        if (p !== undefined) decide(p.id, p.signals.riskScore);
      } else if (e.station === 'disputes') answer(e.itemId);
      else if (e.station === 'settlement' && state.settlement.lastRunDay !== state.clock.day) run('runSettlement', {});
    }
    if (!works('authorisation')) for (const p of authorisationQueue(state)) decide(p.id, p.signals.riskScore);
    if (!works('disputes')) for (const c of disputesQueue(state).filter((x) => x.heldBy === 'player')) answer(c.id);
    // The non-core systems, each only where the build has it on: otherwise nothing waits here.
    if (!works('applications'))
      for (const a of pendingApplications(state)) {
        if (a.signals.directorCheck === 'clear' && a.signals.websiteCheck === 'consistent') run('approveApplication', { applicationId: a.id, reserve: params.reserves.starting[a.type] });
        else run('declineApplication', { applicationId: a.id });
      }
    for (const b of openBreaks(state)) run('resolveBreak', { breakId: b.id });
    for (const c of prearbQueue(state).filter((x) => x.prearb!.heldBy === 'player')) {
      const pre = c.prearb as PrearbCase;
      if (prearbWorthFighting(pre, prearbWinBps(c.reason, c.available, params)) && c.available.length > 0) run('fightPrearb', { caseId: pre.id, evidence: [...c.available] });
      else run('acceptPrearb', { caseId: pre.id });
    }
    if (!works('settlement') && state.settlement.lastRunDay !== state.clock.day && minuteOfDay(state.clock, params.clock) >= params.work.settlementRunMinute) run('runSettlement', {});
    const out = tick(state, STEP_MS, params);
    events.push(...out.events);
    state = out.state;
  }
  return { state, events, rejected, reportDay };
}
