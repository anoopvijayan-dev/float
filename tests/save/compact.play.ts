// A long, seeded run for the compaction tests (R73, P15): a player who keeps the game going for
// months. It reviews every payment by its risk score, answers every chargeback it holds (fights those
// its best evidence would likely win, accepts the rest), runs settlement an hour before the cutoff,
// answers what staff escalate, and either hires the first candidate the hiring prompt offers or turns
// the prompt down; or, playing carelessly, approves every payment it reviews. A payments analyst it hires can be given the same sense as rules: decline a risk
// score of 60 or more, approve the rest. It reads only what the screens show. Commands and time go in through the core
// boundary, as the shell sends them.

import type { Params } from '../../src/params/params.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command, type CommandPayloads, type CommandType } from '../../src/sim/core.ts';
import { disputesQueue } from '../../src/sim/disputes.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import type { RuleSet } from '../../src/sim/staff/rules.ts';
import { bestWinBps } from '../../src/sim/staff/stations/disputes.ts';
import { openEscalations } from '../../src/sim/staff/work.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { firstReviewOpen } from '../../src/sim/story.ts';

/** A payments analyst's rules with the player's own sense. */
export const SENSIBLE: RuleSet = { rules: [{ conditions: [{ signal: 'riskScore', comparison: 'ge', value: 60 }], action: 'decline' }], fallback: { action: 'approve' } };

export interface LongPlay {
  /** Hire the first candidate when the hiring prompt shows; otherwise turn it down. */
  readonly hire: boolean;
  /** Give a payments analyst rules: decline a risk score of 60 or more, approve the rest. Otherwise they use their judgement. */
  readonly rules?: boolean;
  /** Approve every payment the player reviews, whatever its risk: the most chargebacks a run can draw. */
  readonly approveAll?: boolean;
  /** Game time per step, in real milliseconds. */
  readonly stepMs?: number;
}

/** A step of a long run: the state after each command or tick, and how many commands were sent. */
export interface Runner {
  state: GameState;
  /** Plays on until business day `day` starts, or the run ends. */
  until(day: number): GameState;
}

export function longRunner(seed: number, params: Params, style: LongPlay, from?: GameState): Runner {
  let state = from ?? createInitialState(seed, params);
  // Command ids carry on from the state's own record, so a runner resumed from a save never reuses one:
  // from the number of the last id applied, as a save keeps only the latest ids (KEEP_COMMAND_IDS).
  const last = /^long-\d+-(\d+)$/.exec(state.appliedCommandIds.at(-1) ?? '');
  let n = last === null ? state.appliedCommandIds.length : Number(last[1]);
  const run = <T extends CommandType>(type: T, payload: CommandPayloads[T]) => {
    n += 1;
    state = applyCommand(state, { id: `long-${seed}-${n}`, type, payload } as Command, params).state;
  };
  const decide = (paymentId: string, riskScore: number) => run(style.approveAll !== true && riskScore >= 60 ? 'declinePayment' : 'approvePayment', { paymentId });
  const answer = (id: string) => {
    const c = state.disputes.items.find((x) => x.id === id);
    if (c === undefined || c.status !== 'open') return;
    if (bestWinBps(c, params) >= params.work.fightFromBps && c.available.length > 0) run('fightChargeback', { chargebackId: id, evidence: [...c.available] });
    else run('acceptChargeback', { chargebackId: id });
  };
  const step = () => {
    if (state.staff.prompt) {
      if (style.hire && state.staff.candidates.length > 0 && state.staff.members.length === 0) {
        const candidate = state.staff.candidates[0];
        run('hire', { candidateId: candidate.id });
        if (style.rules === true && params.staff.roles[candidate.role].station === 'authorisation') run('setRules', { staffId: candidate.id, rules: SENSIBLE });
      } else run('dismissHirePrompt', {});
    }
    if (firstReviewOpen(state)) run('keepPlaying', {});
    for (const e of openEscalations(state)) {
      if (e.station === 'authorisation') {
        const p = state.payments.items.find((x) => x.id === e.itemId);
        if (p !== undefined && (p.status === 'pending' || p.status === 'held')) decide(p.id, p.signals.riskScore);
      } else if (e.station === 'disputes') answer(e.itemId);
    }
    for (const p of authorisationQueue(state)) decide(p.id, p.signals.riskScore);
    for (const c of disputesQueue(state).filter((x) => x.heldBy === 'player')) answer(c.id);
    if (state.settlement.lastRunDay !== state.clock.day && minuteOfDay(state.clock, params.clock) >= params.work.settlementRunMinute) run('runSettlement', {});
    state = tick(state, style.stepMs ?? 5_000, params).state;
  };
  return {
    get state() {
      return state;
    },
    set state(s: GameState) {
      state = s;
    },
    until(day: number) {
      while (state.bank.runEnd === null && state.clock.day < day) step();
      return state;
    },
  };
}

/** A run played from a new game until business day `day` starts. */
export function playUntil(seed: number, params: Params, day: number, style: LongPlay = { hire: false }): GameState {
  return longRunner(seed, params, style).until(day);
}
