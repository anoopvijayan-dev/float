// Bot playthroughs end to end under every build R81 must keep playable (src/app/flags.ts): every
// non-core system on, each one off alone, and all off. For every seed in every build the bot in
// flags.player.ts starts a new game as the shell does in that build and plays it to the first-review
// report and on, hiring up to the growth milestone, until the stop day or the run ends. It must:
// - send nothing the game refuses, and keep the books balanced after every step (P1);
// - play the whole core path, which no build can switch off: payments reviewed, a chargeback
//   answered, settlement run, a hire working by rules, a staff mistake, a sponsor bank review, and
//   the report, with play going on after it;
// - end, if it ends, only the way R40 ends a run, after the first hire (R41);
// - see each non-core system exactly as its flag says: played where on, absent where off.
import { describe, expect, it } from 'vitest';
import { flagMatrix, newGameOptions, type FlagConfig } from '../../src/app/flags.ts';
import { PARAMS } from '../../src/params/params.ts';
import type { SimEvent } from '../../src/sim/core.ts';
import { trialBalance } from '../../src/sim/ledger.ts';
import { onboardingOf } from '../../src/sim/onboarding.ts';
import { prearbChargebacks } from '../../src/sim/prearb.ts';
import { reconOf } from '../../src/sim/recon.ts';
import { inOffice, officeOf } from '../../src/sim/staff/milestone.ts';
import { createInitialState } from '../../src/sim/state.ts';
import { playOn, type MatrixRun } from './flags.player.ts';

const P = PARAMS;
const SEED = 20261211;
const GAMES = 40;
const STOP_DAY = 20;

const seeds = Array.from({ length: GAMES }, (_, i) => (Math.imul(SEED, i + 1) >>> 0) + 1);
const matrix = flagMatrix();
const runs = new Map<string, MatrixRun[]>(matrix.map((c) => [c.name, seeds.map((s) => playOn(createInitialState(s, P, newGameOptions(c.flags)), P, STOP_DAY))]));

const count = (events: readonly SimEvent[], type: SimEvent['type']) => events.filter((e) => e.type === type).length;
const applied = (events: readonly SimEvent[], commandType: string) => events.filter((e) => e.type === 'commandApplied' && e.commandType === commandType).length;

describe.each(matrix)(`bot playthrough end to end, $name (seed ${SEED}, ${GAMES} games to day ${STOP_DAY})`, (config: FlagConfig) => {
  const games = runs.get(config.name)!;

  it('sends nothing the game refuses, and the books balance at the end of every game (P1)', () => {
    expect(games.flatMap((g) => g.rejected)).toEqual([]);
    for (const g of games) expect(trialBalance(g.state.ledger)).toBe(0n);
  });

  it('plays the whole core path in every game: no build switches it off', () => {
    for (const g of games) {
      const e = g.events;
      const seed = `seed ${g.state.seed}`;
      // Payment review: the player decided payments, and payments were captured.
      expect(applied(e, 'approvePayment') + applied(e, 'declinePayment'), seed).toBeGreaterThan(0);
      expect(count(e, 'paymentCaptured'), seed).toBeGreaterThan(0);
      // Chargebacks, answered, and reserves held from payouts.
      expect(count(e, 'chargebackArrived'), seed).toBeGreaterThan(0);
      expect(applied(e, 'acceptChargeback') + applied(e, 'fightChargeback'), seed).toBeGreaterThan(0);
      expect(g.state.reserves.holds.length, seed).toBeGreaterThan(0);
      // Settlement, run by the player at least once.
      expect(applied(e, 'runSettlement'), seed).toBeGreaterThan(0);
      expect(count(e, 'settlementRan'), seed).toBeGreaterThan(0);
      // Hiring with rules: a hire whose every decision names the rule or fallback behind it (P6).
      expect(count(e, 'staffHired'), seed).toBeGreaterThan(0);
      expect(g.state.work.decisions.length, seed).toBeGreaterThan(0);
      // Staff mistakes: the first hire's guaranteed costly mistake, as an incident (R52, R53).
      expect(count(e, 'incidentRaised'), seed).toBeGreaterThan(0);
      expect(g.state.story.firstMistake?.status, seed).toBe('met');
      // Sponsor bank review, and the first-review report after it, with play going on.
      expect(count(e, 'bankReviewed'), seed).toBeGreaterThan(0);
      expect(count(e, 'firstReviewReported'), seed).toBe(1);
      expect(g.reportDay, seed).not.toBeNull();
      expect(g.state.clock.day, seed).toBeGreaterThan(g.reportDay!);
    }
  });

  it('ends a run, if at all, only as R40 ends one and only after the first hire (R40, R41)', () => {
    for (const g of games) {
      const end = g.state.bank.runEnd;
      if (end === null) {
        expect(g.state.clock.day).toBe(STOP_DAY + 1);
        continue;
      }
      expect(['cashShortfall', 'terminated']).toContain(end.cause);
      const firstHire = g.state.staff.members[0] ?? g.state.staff.former[0];
      expect(firstHire.hiredDay).toBeLessThanOrEqual(end.day);
      expect(count(g.events, 'runEnded')).toBe(1);
    }
  });

  it('plays merchant onboarding only when its flag is on (R42, R81)', () => {
    const decided = games.flatMap((g) => onboardingOf(g.state).applications.filter((a) => a.decision !== null).map((a) => a.decision!.by));
    expect(decided.length).toBeGreaterThan(0);
    if (config.flags.onboarding) {
      expect(decided.filter((by) => by === 'preApproved')).toEqual([]);
      expect(games.some((g) => applied(g.events, 'approveApplication') > 0)).toBe(true);
      expect(games.some((g) => applied(g.events, 'declineApplication') > 0)).toBe(true);
    } else {
      // Every application is pre-approved as it arrives: none waits, none is declined, nobody underwrites.
      expect(decided.filter((by) => by !== 'preApproved')).toEqual([]);
      for (const g of games) {
        expect(applied(g.events, 'approveApplication') + applied(g.events, 'declineApplication')).toBe(0);
        expect(count(g.events, 'applicationArrived')).toBe(count(g.events, 'applicationApproved'));
        expect(g.state.staff.members.filter((m) => m.role === 'underwriter')).toEqual([]);
      }
    }
  });

  it('finds reconciliation breaks only when their flag is on, and none is left holding a payout at the end (R34, R81)', () => {
    const found = games.reduce((t, g) => t + count(g.events, 'breakFound'), 0);
    if (config.flags.reconciliationBreaks) expect(found).toBeGreaterThan(0);
    else {
      expect(found).toBe(0);
      for (const g of games) expect(reconOf(g.state).breaks).toEqual([]);
    }
    for (const g of games) expect(reconOf(g.state).breaks.filter((b) => b.status === 'open' && b.day < g.state.clock.day)).toEqual([]);
  });

  it('opens pre-arbitration cases only when their flag is on (R29, R81)', () => {
    const opened = games.reduce((t, g) => t + count(g.events, 'prearbOpened'), 0);
    if (config.flags.preArbitration) expect(opened).toBeGreaterThan(0);
    else {
      expect(opened).toBe(0);
      for (const g of games) expect(prearbChargebacks(g.state)).toEqual([]);
    }
    // Fights are won either way: with pre-arbitration off the first win stands.
    expect(games.reduce((t, g) => t + count(g.events, 'chargebackWon'), 0)).toBeGreaterThan(0);
  });

  it('offers the office at the growth milestone only when its flag is on (R56, R81)', () => {
    const milestone = games.filter((g) => g.state.staff.members.length + g.state.staff.former.length >= P.staff.officeMilestoneHires);
    expect(milestone.length).toBeGreaterThan(0);
    for (const g of milestone) {
      if (config.flags.officeMove) {
        expect(count(g.events, 'officeOffered')).toBe(1);
        expect(inOffice(g.state)).toBe(true);
      } else {
        expect(count(g.events, 'officeOffered') + count(g.events, 'movedToOffice')).toBe(0);
        expect(officeOf(g.state)).toEqual({ enabled: false, offered: null, prompt: false, moved: null });
      }
    }
  });
});

describe('sound, played by the shell only', () => {
  it('leaves the game itself the same: every game with sound off equals the one with every system on', () => {
    const on = runs.get('all on')!;
    const off = runs.get('sound off')!;
    for (let i = 0; i < GAMES; i++) expect(off[i].state).toEqual(on[i].state);
  });

  it('while switching a game system off does change the game', () => {
    const on = runs.get('all on')!;
    for (const c of matrix.filter((x) => x.name !== 'all on' && x.name !== 'sound off')) {
      expect(runs.get(c.name)!.some((g, i) => JSON.stringify(g.state) !== JSON.stringify(on[i].state)), c.name).toBe(true);
    }
  });
});
