// Scripted players for the bot playthroughs (R46, P13). Each plays a new game with the tutorial, as
// the shell starts one, through the core boundary only: commands and elapsed time.
//
// - `prompted` does each core job once when the tutorial prompts it, makes the first hire the
//   hiring prompt offers, keeps the hire's default rules (“use your judgement”), and otherwise does
//   nothing: the least a cold player who follows the on-screen prompts does (P13).
// - `diligent` also works every queue no staff member works: it reviews payments by their risk
//   score, answers chargebacks (fights those its best evidence would likely win, accepts the rest),
//   and runs settlement an hour before the cutoff.
//
// Neither reads a payment's hidden truth. Both keep playing from the first-review report.
//
// Time to the first hire and to the report is measured as a cold player would feel it: the game
// time played, plus the time spent on screens that stop the clock (the title screen, each tutorial
// prompt, the hiring prompt and screen, the report). Those reading times are the estimates below,
// stated so they can be argued with; game time comes from the parameter file.

import type { Params } from '../../src/params/params.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command, type CommandPayloads, type CommandType, type SimEvent } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { bestWinBps } from '../../src/sim/staff/stations/disputes.ts';
import { openEscalations, stationOf } from '../../src/sim/staff/work.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { firstReviewOpen } from '../../src/sim/story.ts';

/** Real milliseconds a cold player spends on each screen that stops the clock (estimates). */
export const READING_MS = Object.freeze({
  /** Reading the title screen and starting. */
  title: 20_000,
  /** Reading one tutorial prompt, and finding its station. */
  prompt: 20_000,
  /** Reading the hiring prompt, comparing the candidates and hiring one. */
  hiring: 60_000,
  /** Reading the first-review report. */
  report: 60_000,
});

/** Game time the players advance per step: the shell's loop steps much finer, which changes nothing the core decides. */
export const STEP_MS = 1_000;

export type Style = 'prompted' | 'diligent';

export interface Playthrough {
  readonly seed: number;
  readonly style: Style;
  readonly state: GameState;
  /** Game time played and screen time, in real milliseconds, from opening the link. */
  readonly hireMs: number | null;
  readonly reportMs: number | null;
  /** The business day hiring unlocked and the first hire was offered. */
  readonly hiringOfferedDay: number | null;
  readonly hireDay: number | null;
  readonly firstMistakeDay: number | null;
  readonly reportDay: number | null;
  /** Every event, in order. */
  readonly events: readonly SimEvent[];
}

/** Game time played so far, in real milliseconds: whole business days and the part of today. */
export function gameMs(state: GameState, params: Params): number {
  return (state.clock.day - 1) * params.clock.realMsPerBusinessDay + state.clock.msIntoDay;
}

/** A player plays `seed` until `stopDay`'s cutoff, the run ends, or (by default) a business day after the report, reading each screen for `readingMs`. */
export function play(seed: number, style: Style, params: Params, stopDay = 20, readingMs: Readonly<Record<keyof typeof READING_MS, number>> = READING_MS): Playthrough {
  let state = createInitialState(seed, params, { tutorial: true });
  let n = 0;
  const events: SimEvent[] = [];
  const run = <T extends CommandType>(type: T, payload: CommandPayloads[T]): boolean => {
    const out = applyCommand(state, { id: `bot-${(n += 1)}`, type, payload } as Command, params);
    events.push(...out.events);
    state = out.state;
    return !out.events.some((e) => e.type === 'commandRejected');
  };
  let reading = readingMs.title;
  const clockMs = () => reading + gameMs(state, params);
  let hireMs: number | null = null;
  let reportMs: number | null = null;
  let reportDay: number | null = null;
  const worksStation = (station: string) => state.staff.members.some((m) => stationOf(m, params) === station && !state.incidents.benched.some((b) => b === m.id));
  const decide = (paymentId: string, riskScore: number) => run(riskScore >= 60 ? 'declinePayment' : 'approvePayment', { paymentId });
  const answer = (id: string) => {
    const c = state.disputes.items.find((x) => x.id === id);
    if (c === undefined || c.status !== 'open') return;
    if (bestWinBps(c, params) >= params.work.fightFromBps && c.available.length > 0) run('fightChargeback', { chargebackId: id, evidence: [...c.available] });
    else run('acceptChargeback', { chargebackId: id });
  };

  while (state.bank.runEnd === null && state.clock.day <= stopDay) {
    if (reportDay !== null && state.clock.day > reportDay + 1) break;
    // Screens that stop the clock first.
    const prompt = state.tutorial.prompt;
    if (prompt !== null) {
      reading += readingMs.prompt;
      if (prompt === 'welcome') run('dismissTutorialPrompt', { step: 'welcome' });
      else if (prompt === 'reviewPayment') {
        const p = authorisationQueue(state)[0];
        decide(p.id, p.signals.riskScore);
      } else if (prompt === 'respondChargeback') answer(disputesQueue(state)[0].id);
      else run('runSettlement', {});
      // A prompt whose job could not be done is dismissed, so the clock goes on.
      if (state.tutorial.prompt === prompt) run('dismissTutorialPrompt', { step: prompt });
      continue;
    }
    if (state.staff.prompt && state.staff.members.length === 0) {
      reading += readingMs.hiring;
      run('hire', { candidateId: state.staff.candidates[0].id });
      hireMs = clockMs();
      continue;
    }
    if (firstReviewOpen(state)) {
      reading += readingMs.report;
      reportMs = clockMs();
      reportDay = state.clock.day;
      run('keepPlaying', {});
      continue;
    }
    // Escalations land in the player's own queue (R54); both players answer them.
    for (const e of openEscalations(state)) {
      if (e.station === 'authorisation') {
        const p = state.payments.items.find((x) => x.id === e.itemId);
        if (p !== undefined) decide(p.id, p.signals.riskScore);
      } else if (e.station === 'disputes') answer(e.itemId);
      else if (state.settlement.lastRunDay !== state.clock.day) run('runSettlement', {});
    }
    if (style === 'diligent') {
      if (!worksStation('authorisation')) for (const p of authorisationQueue(state)) decide(p.id, p.signals.riskScore);
      if (!worksStation('disputes')) for (const c of disputesQueue(state).filter((x) => x.heldBy === 'player')) answer(c.id);
      if (!worksStation('settlement') && state.settlement.lastRunDay !== state.clock.day && minuteOfDay(state.clock, params.clock) >= params.work.settlementRunMinute) run('runSettlement', {});
    }
    const out = tick(state, STEP_MS, params);
    events.push(...out.events);
    state = out.state;
  }
  const hire = state.staff.members[0] ?? state.staff.former[0];
  const f = state.story.firstMistake;
  return {
    seed,
    style,
    state,
    hireMs,
    reportMs,
    hiringOfferedDay: state.staff.unlocked?.day ?? null,
    hireDay: hire?.hiredDay ?? null,
    firstMistakeDay: f?.status === 'met' ? f.incidentDay : null,
    reportDay,
    events,
  };
}

/** The median of some numbers. */
export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
