// The event feed read from a compacted save (R57 with R73), from hardening: hardener-49's seeded sweep
// (seeds 482100-482124 x 4 play styles x 6 save days x 3 ways of giving the batches to a settlement
// analyst: every batch, every other batch, and every batch from the day of the first hire) found 942
// of 988 save points where the feed's account of a staff-run settlement batch changed after the save
// ("0 captures settled, £0.00 to pay" for a batch that settled 10), and chargeback entries that no
// longer named who approved the payment once it folded ("pay-25 was approved." for "approved by you on
// Day 3 · 10:20"). At every save point here: every entry the feed shows both before and after
// compacting reads the same, and every staff-run batch the feed can draw from reads as it did.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { compactState, foldThroughDay } from '../../src/save/compact.ts';
import { moneyCauses } from '../../src/sim/explain.ts';
import type { SettlementBatch } from '../../src/sim/settlement.ts';
import type { GameState } from '../../src/sim/state.ts';
import { feedEntries } from '../../src/ui/feed.ts';
import { longRunner, type LongPlay } from './compact.play.ts';

const STYLES: readonly LongPlay[] = [{ hire: false }, { hire: false, approveAll: true }, { hire: true }, { hire: true, rules: true }];
const DAYS = [15, 16, 18, 22, 30, 45];
const MODES = ['every batch', 'every other batch', 'from the first hire'] as const;

function byAnalyst(s: GameState, mode: (typeof MODES)[number]): GameState | null {
  const hired = s.staff.members[0]?.hiredDay;
  if (mode === 'from the first hire' && hired === undefined) return null;
  const staff = s.staff.members[0]?.id ?? 'staff-1';
  const mine = (b: SettlementBatch, i: number): boolean => mode === 'every batch' || (mode === 'every other batch' && i % 2 === 1) || (mode === 'from the first hire' && b.day >= (hired as number));
  return { ...s, settlement: { ...s.settlement, batches: s.settlement.batches.map((b, i): SettlementBatch => (mine(b, i) ? { ...b, by: staff as SettlementBatch['by'] } : b)) } };
}

const runOf = (b: SettlementBatch) => ({ by: b.by, day: b.day, captures: b.merchants.reduce((n, l) => n + l.captures, 0), payout: b.merchants.reduce((n, l) => n + l.payout, 0) });

describe('R57 through compaction: the feed after Continue reads as it did before the save', () => {
  for (const style of STYLES) {
    it(`seeds 482100-482124, ${JSON.stringify(style)}`, () => {
      let points = 0;
      let staffRuns = 0;
      let foldedPaymentsNamed = 0;
      for (let seed = 482100; seed < 482125; seed++) {
        const r = longRunner(seed, PARAMS, style);
        for (const day of DAYS) {
          const s0 = r.until(day);
          if (s0.bank.runEnd !== null) break;
          for (const mode of MODES) {
            const s = byAnalyst(s0, mode);
            if (s === null || foldThroughDay(s, PARAMS) < 1) continue;
            const at = `seed ${seed} day ${day} ${mode}`;
            points++;
            const c = compactState(s, PARAMS);
            const before = new Map(feedEntries(s, PARAMS).map((e) => [e.key, `${e.title}|${e.text}`]));
            for (const e of feedEntries(c, PARAMS)) if (before.has(e.key)) expect(`${e.title}|${e.text}`, `${at} ${e.key}`).toBe(before.get(e.key));
            // Every staff-run batch the feed draws from, shown or not.
            const was = new Map(s.settlement.batches.map((b) => [b.id, b]));
            for (const cause of moneyCauses(c, PARAMS.clock)) {
              if (cause.kind !== 'staffSettlement') continue;
              staffRuns++;
              expect(runOf(cause.batch), `${at} ${cause.batch.id}`).toEqual(runOf(was.get(cause.batch.id) as SettlementBatch));
            }
            const kept = new Set(c.payments.items.map((p) => p.id));
            foldedPaymentsNamed += c.disputes.items.filter((x) => !kept.has(x.paymentId)).length;
          }
        }
      }
      expect(points).toBeGreaterThan(style.hire ? 50 : 200);
      expect(staffRuns).toBeGreaterThan(1000);
      // The chargeback entries above include ones on payments that have folded.
      expect(foldedPaymentsNamed).toBeGreaterThan(0);
    }, 300_000);
  }
});
