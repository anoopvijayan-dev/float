// Seeded sweep of save compaction with pre-arbitration on (R29, R73, P15, P7), from hardening. The
// compaction sweeps in tests/save play with the build flag off, so they never meet a case; the
// shipped build has it on. Here the issuer contests most won fights, a player fights every
// chargeback it can and accepts, fights or ignores each case at random, and the game is saved on
// days on both sides of the first fold and well past it. At each save point, against independent
// reads of the uncompacted game:
// - every ledger balance is unchanged and the losses by reason agree;
// - no chargeback whose case is still open, being fought, or decided on a day not yet folded is
//   folded away, and every case kept is the same object;
// - compacting again changes nothing, and the save reads back through the full schema and plays on;
// - the game continued from the save reaches, some days on, what the uninterrupted game reaches.
import { describe, expect, it } from 'vitest';
import { PARAMS, type Params } from '../../src/params/params.ts';
import { compactState, foldThroughDay } from '../../src/save/compact.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { trialRun } from '../../src/save/validate.ts';
import { minuteOfDay } from '../../src/sim/clock.ts';
import { applyCommand, tick, type Command } from '../../src/sim/core.ts';
import { balances, trialBalance } from '../../src/sim/ledger.ts';
import { authorisationQueue } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { firstReviewOpen, lossesByReason } from '../../src/sim/story.ts';

const SEED = 31_0731;
const GAMES = 30;
const P: Params = { ...PARAMS, prearb: { ...PARAMS.prearb, contestBps: 7_000 } };
const DAYS = [14, 15, 22, 37, 50, 64];
const CONTINUE_AT = new Set([22, 37]);

function rand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** A player whose every choice comes from the game seed, so a continued run makes the same ones. */
function runner(seed: number, from?: GameState) {
  let state = from ?? createInitialState(seed, P, { preArbitration: true });
  // Choices keyed by item id, so the continued and the uninterrupted game choose alike.
  const choice = (id: string) => rand(seed ^ [...id].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16_777_619) >>> 0, 2_166_136_261))();
  const run = (type: Command['type'], payload: unknown, key: string) => {
    state = applyCommand(state, { id: `pc-${seed}-${key}`, type, payload } as Command, P).state;
  };
  const step = () => {
    if (state.staff.prompt) run('dismissHirePrompt', {}, `hp-${state.clock.day}-${state.clock.msIntoDay}`);
    if (firstReviewOpen(state)) run('keepPlaying', {}, `kp-${state.clock.day}`);
    for (const p of authorisationQueue(state)) run(p.signals.riskScore >= 60 ? 'declinePayment' : 'approvePayment', { paymentId: p.id }, p.id);
    for (const c of state.disputes.items.filter((x) => x.status === 'open')) {
      if (c.available.length > 0) run('fightChargeback', { chargebackId: c.id, evidence: [...c.available] }, c.id);
      else run('acceptChargeback', { chargebackId: c.id }, c.id);
    }
    for (const c of state.disputes.items.filter((x) => x.prearb?.status === 'open')) {
      const id = c.prearb?.id as string;
      const pick = choice(id);
      if (pick < 0.35) run('acceptPrearb', { caseId: id }, id);
      else if (pick < 0.75 && c.available.length > 0) run('fightPrearb', { caseId: id, evidence: [...c.available] }, id);
      // Otherwise left to be lost by default.
    }
    if (state.settlement.lastRunDay !== state.clock.day && minuteOfDay(state.clock, P.clock) >= P.work.settlementRunMinute) run('runSettlement', {}, `rs-${state.clock.day}`);
    state = tick(state, 5_000, P).state;
  };
  return {
    until(day: number) {
      while (state.bank.runEnd === null && state.clock.day < day) step();
      return state;
    },
  };
}

describe(`compaction with pre-arbitration on (seed ${SEED}, ${GAMES} games, save points ${DAYS.join(', ')})`, () => {
  it('keeps every live case and its money through save, fold and reload', () => {
    const r = rand(SEED);
    const seen = { points: 0, cases: 0, decided: 0, foldedWithCase: 0, keptLive: 0, continued: 0 };
    for (let g = 0; g < GAMES; g++) {
      const seed = 1 + Math.floor(r() * 2 ** 30);
      const game = runner(seed);
      for (const day of DAYS) {
        const s = game.until(day);
        if (s.bank.runEnd !== null) break;
        seen.points++;
        const at = `seed ${seed} day ${day}`;
        expect(trialBalance(s.ledger), at).toBe(0n);
        const c = compactState(s, P);
        expect(balances(c.ledger), at).toEqual(balances(s.ledger));
        expect(lossesByReason(c, c.ledger.postings), at).toEqual(lossesByReason(s, s.ledger.postings));
        // Independent of chargebackDone: a case's chargeback may fold only once the case is decided on a folded day.
        const through = foldThroughDay(s, P);
        const kept = new Set(c.disputes.items);
        for (const x of s.disputes.items) {
          const pa = x.prearb;
          if (pa === undefined) continue;
          if (day === DAYS[DAYS.length - 1]) seen.cases++;
          const live = pa.outcome === null || pa.outcome.day > through;
          if (live) {
            expect(kept.has(x), `${at} ${pa.id} on ${x.id} (${pa.status}) folded while live`).toBe(true);
            seen.keptLive++;
          } else if (!kept.has(x)) seen.foldedWithCase++;
          if (pa.outcome !== null && day === DAYS[DAYS.length - 1]) seen.decided++;
        }
        expect(compactState(c, P), at).toStrictEqual(c);
        const raw = serialiseSave(s, { build: 'b', generation: 1 }, P);
        const read = readSave(raw);
        if (!read.ok) throw new Error(`${at}: ${read.reason}`);
        expect(read.state, at).toEqual(c);
        expect(trialRun(read.state, P), at).toBeNull();
        if (CONTINUE_AT.has(day)) {
          const continued = runner(seed, read.state).until(day + 6);
          const whole = runner(seed, s).until(day + 6);
          expect(balances(continued.ledger), at).toEqual(balances(whole.ledger));
          // Every chargeback the continued game still holds has the same case as in the uninterrupted one.
          const wholeById = new Map(whole.disputes.items.map((x) => [x.id, x.prearb ?? null]));
          for (const x of continued.disputes.items) expect(x.prearb ?? null, `${at} ${x.id}`).toEqual(wholeById.get(x.id));
          expect(compactState(continued, P), at).toStrictEqual(compactState(whole, P));
          seen.continued++;
        }
      }
    }
    console.log(`prearb compaction sweep seed ${SEED}: ${JSON.stringify(seen)}`);
    for (const [k, v] of Object.entries(seen)) expect(v, k).toBeGreaterThan(0);
  }, 600_000);
});
