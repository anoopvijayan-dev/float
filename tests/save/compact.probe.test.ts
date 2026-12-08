// Seeded sweep of what a foldable batch keeps (R73, P15), from hardener-50: seeds 50500-50539 x 3 play
// styles x save days 14-22 x 6 random sets of escalations naming one payment in each picked foldable
// batch (the first set picks every one, so nothing folds whole), with batches randomly given to a
// settlement analyst: 3510 cases, 1446 of them with every foldable batch keeping a payment. At each:
// every merchant's settled totals and its latest payout posting stay on record, balances are unchanged,
// every posting a line names is kept, compacting again changes nothing, and once the escalations are
// gone the save compacts to what the whole game does. With reviewer-46's bug put back (no carry when
// nothing folds whole) all three styles fail at seed 50500, day 14.
import { describe, expect, it } from "vitest";
import { PARAMS } from "../../src/params/params.ts";
import { compactState, foldThroughDay } from "../../src/save/compact.ts";
import { balances } from "../../src/sim/ledger.ts";
import type { SettlementBatch } from "../../src/sim/settlement.ts";
import type { GameState } from "../../src/sim/state.ts";
import { longRunner, type LongPlay } from "./compact.play.ts";

const totals = (batches: readonly SettlementBatch[]) => {
  const t = new Map<string, number[]>();
  for (const b of batches)
    for (const l of b.merchants) {
      const x = t.get(l.merchantId) ?? Array(11).fill(0);
      [
        l.captures,
        l.gross,
        l.msc,
        l.interchange,
        l.margin,
        l.refunds,
        l.recoveries,
        l.carried,
        l.reserveHold,
        l.payout,
        l.recovered,
      ].forEach((v, i) => (x[i] += v));
      t.set(l.merchantId, x);
    }
  return t;
};
// Independent: the highest-seq payout posting per merchant must still be named by some line.
const latestPayout = (s: GameState) => {
  const seq = new Map(s.ledger.postings.map((p) => [p.id, p.seq]));
  const best = new Map<string, string>();
  for (const b of s.settlement.batches)
    for (const l of b.merchants) {
      if (l.payoutPostingId === null) continue;
      const cur = best.get(l.merchantId);
      if (
        cur === undefined ||
        (seq.get(l.payoutPostingId) ?? -1) > (seq.get(cur) ?? -1)
      )
        best.set(l.merchantId, l.payoutPostingId);
    }
  return best;
};
let r = 0;
const rand = (seed: number) => {
  r = seed >>> 0;
  return () => {
    r = (Math.imul(r, 1664525) + 1013904223) >>> 0;
    return r / 2 ** 32;
  };
};

describe("probe", () => {
  const STYLES: LongPlay[] = [
    { hire: false },
    { hire: false, approveAll: true },
    { hire: true },
  ];
  for (const style of STYLES)
    it(`sweep ${JSON.stringify(style)}`, () => {
      let cases = 0;
      let emptyFolding = 0;
      for (let seed = 50500; seed < 50540; seed++) {
        const run = longRunner(seed, PARAMS, style);
        const rnd = rand(seed);
        for (const day of [14, 15, 16, 18, 22]) {
          const s0 = run.until(day);
          if (s0.bank.runEnd !== null) break;
          const H = foldThroughDay(s0, PARAMS);
          if (H < 1) continue;
          const foldable = s0.settlement.batches
            .slice(0, -5)
            .filter(
              (b) =>
                b.day <= H && b.paidDay !== null && b.paymentIds.length > 0,
            );
          for (let k = 0; k < 6; k++) {
            const p = k === 0 ? 1 : rnd();
            const pick = foldable
              .filter(() => rnd() < p)
              .map(
                (b) => b.paymentIds[Math.floor(rnd() * b.paymentIds.length)],
              );
            if (pick.length === foldable.length && foldable.length > 0)
              emptyFolding++;
            const staff = rnd() < 0.5;
            const s: GameState = {
              ...s0,
              settlement: staff
                ? {
                    ...s0.settlement,
                    batches: s0.settlement.batches.map((b) =>
                      rnd() < 0.5
                        ? { ...b, by: "staff-1" as SettlementBatch["by"] }
                        : b,
                    ),
                  }
                : s0.settlement,
              work: {
                ...s0.work,
                escalations: [
                  ...s0.work.escalations,
                  ...pick.map((id, i) => ({
                    id: `pe-${i}`,
                    decisionId: `pd-${i}`,
                    staffId: "staff-1" as const,
                    station: "authorisation" as const,
                    itemId: id,
                    day: H,
                    minute: 600,
                    deadlineDay: H,
                    deadlineMinute: 1020,
                  })),
                ],
              },
            };
            const at = `seed ${seed} day ${day} k ${k} picks ${pick.length}/${foldable.length} staff ${staff}`;
            cases++;
            const c = compactState(s, PARAMS);
            expect(totals(c.settlement.batches), at).toEqual(
              totals(s.settlement.batches),
            );
            expect(latestPayout(c), at).toEqual(latestPayout(s));
            expect(balances(c.ledger), at).toEqual(balances(s.ledger));
            expect(compactState(c, PARAMS), at).toStrictEqual(c);
            const ids = new Set(c.ledger.postings.map((x) => x.id));
            for (const b of c.settlement.batches)
              for (const l of b.merchants)
                for (const id of [l.payoutPostingId, l.postingId])
                  if (id !== null)
                    expect(ids.has(id), `${at} ${id}`).toBe(true);
            // Freeing every pick later: the save compacts as the whole game does.
            const drop = (g: GameState): GameState => ({
              ...g,
              work: { ...g.work, escalations: s0.work.escalations },
            });
            expect(compactState(drop(c), PARAMS).settlement, at).toStrictEqual(
              compactState(drop(s), PARAMS).settlement,
            );
          }
        }
      }
      expect(cases).toBeGreaterThan(1000);
      expect(emptyFolding).toBeGreaterThan(400);
    }, 600_000);
});
