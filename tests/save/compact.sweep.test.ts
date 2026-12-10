// Seeded sweep of save compaction (R73, P15), from hardening: 30 seeds x 4 play styles (unstaffed,
// unstaffed approving every payment, staffed, staffed with rules) saved on days on both sides of the
// first fold (14, 15) and on to day 181 (staffed runs end early). At each one: every ledger balance is
// unchanged, every payment whose chargeback window is still open is kept as the same object, the
// chargebacks are untouched, compacting again changes nothing, the save reads back through the full
// schema and plays its trial days, and the 180-day save is under 512 KB. On days 58 and 121 the game
// continued from the save reaches, 5 days on, what the uninterrupted game reaches, compacted.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { chargebackDone, compactState, foldThroughDay } from '../../src/save/compact.ts';
import { readSave, serialiseSave } from '../../src/save/serialise.ts';
import { trialRun } from '../../src/save/validate.ts';
import { balances } from '../../src/sim/ledger.ts';
import { lossesByReason } from '../../src/sim/story.ts';
import { longRunner, type LongPlay } from './compact.play.ts';

const W = PARAMS.disputes.windowDays;
const STYLES: readonly LongPlay[] = [{ hire: false }, { hire: false, approveAll: true }, { hire: true }, { hire: true, rules: true }];
const NAME = (style: LongPlay) => (style.hire ? (style.rules === true ? 'staffed with rules' : 'staffed') : style.approveAll === true ? 'approving every payment' : 'unstaffed');
const DAYS = [14, 15, 22, 37, 58, 90, 121, 150, 181];
const LIMIT = 512 * 1024;

describe('P15 and R73 over a seeded sweep of save points', () => {
  for (const style of STYLES) {
    it(`seeds 100-129, ${NAME(style)}`, () => {
      let points = 0;
      for (let seed = 100; seed < 130; seed++) {
        const r = longRunner(seed, PARAMS, style);
        for (const day of DAYS) {
          const s = r.until(day);
          if (s.bank.runEnd !== null) break;
          points++;
          const at = `seed ${seed} day ${day}`;
          const raw = serialiseSave(s, { build: 'b', generation: 1 });
          const c = compactState(s, PARAMS);
          expect(balances(c.ledger), at).toEqual(balances(s.ledger));
          const kept = new Set(c.payments.items);
          for (const p of s.payments.items) if (p.decision === null || p.decision.day + W >= s.clock.day) expect(kept.has(p), `${at} ${p.id}`).toBe(true);
          // Every chargeback something can still happen to stays as it was (P15).
          expect(c.disputes.scheduled, at).toBe(s.disputes.scheduled);
          const old = (d: number) => d <= foldThroughDay(s, PARAMS);
          const keptCb = new Set(c.disputes.items);
          for (const x of s.disputes.items) if (!chargebackDone(x, old)) expect(keptCb.has(x), `${at} ${x.id}`).toBe(true);
          expect(lossesByReason(c, c.ledger.postings), at).toEqual(lossesByReason(s, s.ledger.postings));
          expect(compactState(c, PARAMS), at).toStrictEqual(c);
          const read = readSave(raw);
          if (!read.ok) throw new Error(`${at}: ${read.reason}`);
          expect(trialRun(read.state, PARAMS), at).toBeNull();
          if (day === 181) expect(new TextEncoder().encode(raw).length, at).toBeLessThan(LIMIT);
          if (day === 58 || day === 121) {
            const continued = longRunner(seed, PARAMS, style, read.state).until(day + 5);
            const whole = longRunner(seed, PARAMS, style, s).until(day + 5);
            expect(balances(continued.ledger), at).toEqual(balances(whole.ledger));
            expect(compactState(continued, PARAMS), at).toStrictEqual(compactState(whole, PARAMS));
          }
        }
      }
      expect(points).toBeGreaterThan(style.hire ? 60 : 250);
    }, 300_000);
  }
});
