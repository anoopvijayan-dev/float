// Seeded sweep of the run-ending cash check (R40) against an independent oracle. Random ledgers of
// cash debits and credits, some of them merchant lines of settlement batches with non-cash
// postings (reserve holds) between them, are split into a "before" and an "after" step. The oracle
// works out the movements on its own: each posting that touches cash is one, except that
// consecutive lines of one batch (ignoring postings that move no cash) are one movement, their
// net. The run ends at the first movement of the step that takes cash from zero or more to below
// zero, and checkCash must agree on whether it ends, the debit amount, the cash before and the
// posting named.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { checkCash } from '../../src/sim/bank.ts';
import { post } from '../../src/sim/ledger.ts';
import type { SettledMerchant, SettlementBatch } from '../../src/sim/settlement.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
// The run can end only after the first hire (R41); these tests are about how it ends.
import { hired } from './bank.fixtures.ts';

const SEED = 20261128;
const CASES = 2_000;

function rand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

interface Item {
  readonly id: string;
  readonly cash: number;
  readonly batch: string | null;
}

describe(`checkCash against an independent movement oracle (seed ${SEED}, ${CASES} cases)`, () => {
  it('ends the run exactly when a movement of the step takes cash below zero, netting each batch', () => {
    const r = rand(SEED);
    const base = hired(createInitialState(1, PARAMS));
    const stats = { ended: 0, kept: 0, savedByNetting: 0, endedOnBatch: 0, exactZero: 0 };
    for (let k = 0; k < CASES; k++) {
      // Start from a small cash balance so debits matter.
      let s: GameState = base;
      const startCash = int(r, 0, 3) === 0 ? 0 : int(r, 0, 5_000);
      const items: Item[] = [{ id: 'p0', cash: startCash, batch: null }];
      const seed = post(s.ledger, { day: 1, minute: 540, memo: 'start', lines: [{ account: 'founderCapital', amount: 500_000 - startCash }, { account: 'cash', amount: startCash - 500_000 }] });
      s = { ...s, ledger: seed.ledger };
      const batches: SettlementBatch[] = [];
      const n = int(r, 1, 12);
      let split = -1;
      for (let i = 0; i < n; i++) {
        if (split < 0 && r() < 0.3) split = s.ledger.postings.length;
        const kind = r();
        if (kind < 0.35) {
          // A settlement batch of 1 to 4 merchant lines, with non-cash holds between some.
          const id = `batch-${batches.length + 1}`;
          const lines: SettledMerchant[] = [];
          for (let j = int(r, 1, 4); j > 0; j--) {
            const amount = r() < 0.5 ? -int(r, 1, 4_000) : int(r, 1, 4_000);
            const made = post(s.ledger, { day: 1, minute: 600, memo: `${id} line`, lines: [{ account: 'cash', amount }, { account: 'margin', amount: -amount }] });
            s = { ...s, ledger: made.ledger };
            items.push({ id: made.posting.id, cash: amount, batch: id });
            lines.push({ postingId: made.posting.id } as unknown as SettledMerchant);
            if (r() < 0.4) {
              const hold = post(s.ledger, { day: 1, minute: 600, memo: 'hold', lines: [{ account: 'fines', amount: 10 }, { account: 'margin', amount: -10 }] });
              s = { ...s, ledger: hold.ledger };
              items.push({ id: hold.posting.id, cash: 0, batch: null });
            }
          }
          batches.push({ id, day: 1, minute: 600, by: 'player', paymentIds: [], merchants: lines, payoutDay: 2, paidDay: null });
        } else if (kind < 0.45) {
          const made = post(s.ledger, { day: 1, minute: 600, memo: 'non-cash', lines: [{ account: 'fines', amount: 5 }, { account: 'margin', amount: -5 }] });
          s = { ...s, ledger: made.ledger };
          items.push({ id: made.posting.id, cash: 0, batch: null });
        } else {
          const amount = r() < 0.6 ? -int(r, 1, 4_000) : int(r, 1, 4_000);
          const made = post(s.ledger, { day: 1, minute: 600, memo: 'move', lines: [{ account: 'cash', amount }, { account: 'fines', amount: -amount }] });
          s = { ...s, ledger: made.ledger };
          items.push({ id: made.posting.id, cash: amount, batch: null });
        }
      }
      if (split < 0) split = 2;
      const after: GameState = { ...s, settlement: { ...s.settlement, batches } };
      // `before`: the ledger up to the split, with only the batches whose lines are all in it.
      const beforePostings = after.ledger.postings.slice(0, split);
      const inBefore = new Set(beforePostings.map((p) => p.id));
      const firstNewSeq = after.ledger.postings[split]?.seq ?? after.ledger.nextSeq;
      const before: GameState = {
        ...after,
        ledger: { ...after.ledger, postings: beforePostings, nextSeq: firstNewSeq },
        settlement: { ...after.settlement, batches: batches.filter((b) => b.merchants.every((m) => inBefore.has(m.postingId as string))) },
      };
      // Skip cases whose "before" already went below zero: the game never plays on from there.
      const seqOf = new Map(after.ledger.postings.map((p) => [p.id, p.seq]));
      // Oracle movements.
      const moves: { id: string; cash: number; batch: string | null; lines: number }[] = [];
      for (const it of items) {
        if (it.cash === 0 && it.batch === null) continue;
        const last = moves.at(-1);
        if (it.batch !== null && last !== undefined && last.batch === it.batch) {
          moves[moves.length - 1] = { id: it.id, cash: last.cash + it.cash, batch: it.batch, lines: last.lines + 1 };
        } else moves.push({ ...it, lines: 1 });
      }
      let cash = 0;
      let badBefore = false;
      let expected: { id: string; amount: number; cashBefore: number; batch: string | null } | null = null;
      for (const m of moves) {
        const isNew = (seqOf.get(m.id) as number) >= firstNewSeq;
        if (cash >= 0 && cash + m.cash < 0) {
          if (!isNew) badBefore = true;
          else if (expected === null) expected = { id: m.id, amount: -m.cash, cashBefore: cash, batch: m.batch };
        }
        cash += m.cash;
      }
      // A batch split across before/after is not a state the game makes either.
      const straddles = batches.some((b) => {
        const ins = b.merchants.map((m) => inBefore.has(m.postingId as string));
        return ins.some(Boolean) && !ins.every(Boolean);
      });
      if (badBefore || straddles) continue;
      const out = checkCash(before, after);
      const end = out.state.bank.runEnd;
      if (expected === null) {
        expect(end, `case ${k}`).toBeNull();
        stats.kept++;
        // Would a line-by-line check have ended it?
        let c = 0;
        let lineEnd = false;
        for (const it of items) {
          if (c >= 0 && c + it.cash < 0 && (seqOf.get(it.id) as number) >= firstNewSeq) lineEnd = true;
          c += it.cash;
        }
        if (lineEnd) stats.savedByNetting++;
        if (c === 0) stats.exactZero++;
      } else {
        stats.ended++;
        if (expected.batch !== null) stats.endedOnBatch++;
        expect(end, `case ${k}`).not.toBeNull();
        expect(end!.cause).toBe('cashShortfall');
        expect(end!.debit, `case ${k}`).toMatchObject({ what: 'posting', amount: expected.amount, cashBefore: expected.cashBefore, postingId: expected.id });
        expect(out.events).toEqual([{ type: 'runEnded', cause: 'cashShortfall', day: 1, minute: 600 }]);
      }
    }
    expect(stats.ended).toBeGreaterThan(200);
    expect(stats.kept).toBeGreaterThan(200);
    expect(stats.savedByNetting).toBeGreaterThan(20);
    expect(stats.endedOnBatch).toBeGreaterThan(20);
    expect(stats.exactZero).toBeGreaterThan(0);
  });
});
