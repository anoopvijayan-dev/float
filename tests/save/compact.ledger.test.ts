// Folding ledger postings into totals (R73, P15): the postings in a group become one posting with the
// group's net on each account. Every balance, and the trial balance, is unchanged;
// folding is idempotent, and folding part of a group and then the rest gives what folding it all at
// once gives, so a game saved several times compacts to the same ledger as one saved once.
import { describe, expect, it } from 'vitest';
import { balances, EMPTY_LEDGER, foldPostings, merchantAccount, post, trialBalance, type AccountId, type LedgerState, type Posting, type PostingLine } from '../../src/sim/ledger.ts';
import { createRng, nextBelow, nextIntBetween, type RngState } from '../../src/sim/rng.ts';

function ledgerOf(entries: { day: number; minute: number; memo: string; lines: PostingLine[] }[]): LedgerState {
  let ledger = EMPTY_LEDGER;
  for (const e of entries) ledger = post(ledger, e).ledger;
  return ledger;
}

const m1u = merchantAccount('m1', 'unsettled');
const m1r = merchantAccount('m1', 'reserve');

// Day 1: two captures and a settlement for m1, and a payroll that touches no merchant. Day 2: a capture.
const SMALL = ledgerOf([
  { day: 1, minute: 540, memo: 'Capture pay-1', lines: [{ account: 'networkSettlement', amount: 1_000 }, { account: m1u, amount: -1_000 }] },
  { day: 1, minute: 600, memo: 'Payroll', lines: [{ account: 'salaries', amount: 700 }, { account: 'cash', amount: -700 }] },
  { day: 1, minute: 610, memo: 'Capture pay-2', lines: [{ account: 'networkSettlement', amount: 250 }, { account: m1u, amount: -250 }] },
  {
    day: 1,
    minute: 960,
    memo: 'Settlement batch-1',
    lines: [
      { account: 'networkSettlement', amount: -1_250 },
      { account: 'cash', amount: 1_239 },
      { account: m1u, amount: 19 },
      { account: 'margin', amount: -8 },
    ],
  },
  { day: 1, minute: 960, memo: 'Reserve hold', lines: [{ account: m1u, amount: 100 }, { account: m1r, amount: -100 }] },
  { day: 2, minute: 545, memo: 'Capture pay-3', lines: [{ account: 'networkSettlement', amount: 400 }, { account: m1u, amount: -400 }] },
]);

const touchesM1 = (p: Posting) => p.lines.some((l) => l.account.startsWith('merchant:m1:'));
const day1M1 = (p: Posting) => (p.day === 1 && touchesM1(p) ? { key: 'day-1:m1', memo: 'Daily totals for m1 on day 1' } : null);

describe('foldPostings', () => {
  it('folds a group into one posting with its net on each account, in account order and without zeros, at the place and id of its last posting', () => {
    const folded = foldPostings(SMALL, day1M1);
    expect(folded.postings.map((p) => p.id)).toEqual(['p2', 'p5', 'p6']);
    expect(folded.postings[1]).toEqual({
      id: 'p5',
      seq: 5,
      currency: 'GBP',
      day: 1,
      minute: 960,
      memo: 'Daily totals for m1 on day 1',
      // networkSettlement nets to zero on the day (1,000 + 250 captured, 1,250 settled), so it has no line.
      lines: [
        { account: 'cash', amount: 1_239 },
        { account: 'margin', amount: -8 },
        { account: m1r, amount: -100 },
        { account: m1u, amount: -1_131 },
      ],
    });
    // The postings outside the group are the same objects, unchanged.
    expect(folded.postings[0]).toBe(SMALL.postings[1]);
    expect(folded.postings[2]).toBe(SMALL.postings[5]);
    expect(folded.nextSeq).toBe(SMALL.nextSeq);
    expect(folded.currency).toBe('GBP');
  });

  it('leaves every balance and the trial balance unchanged', () => {
    const folded = foldPostings(SMALL, day1M1);
    expect(balances(folded)).toEqual(balances(SMALL));
    expect(trialBalance(folded)).toBe(0n);
  });

  it('changes nothing when no posting is in a group, and never changes the ledger it is given', () => {
    const before = structuredClone(SMALL);
    expect(foldPostings(SMALL, () => null)).toBe(SMALL);
    foldPostings(SMALL, day1M1);
    expect(SMALL).toEqual(before);
  });

  it('keeps separate groups apart', () => {
    const byDay = (p: Posting) => (touchesM1(p) ? { key: `day-${p.day}`, memo: `m1 on day ${p.day}` } : null);
    const folded = foldPostings(SMALL, byDay);
    expect(folded.postings.map((p) => [p.id, p.memo])).toEqual([
      ['p2', 'Payroll'],
      ['p5', 'm1 on day 1'],
      ['p6', 'm1 on day 2'],
    ]);
    // A group of one posting is written in the folded form: its lines sorted by account.
    expect(folded.postings[2].lines).toEqual([
      { account: m1u, amount: -400 },
      { account: 'networkSettlement', amount: 400 },
    ]);
  });

  it('is idempotent, and folding part of a group then the rest equals folding it all at once', () => {
    const once = foldPostings(SMALL, day1M1);
    expect(foldPostings(once, day1M1)).toEqual(once);
    // First only the captures, then the whole day: the earlier fold is folded in again.
    const capturesOnly = (p: Posting) => (p.memo.startsWith('Capture') ? day1M1(p) : null);
    const inTwo = foldPostings(foldPostings(SMALL, capturesOnly), day1M1);
    expect(inTwo).toEqual(once);
  });

  it('leaves a group unfolded when one of its totals would pass the largest line allowed, and folds it at exactly that line', () => {
    const big = ledgerOf([
      { day: 1, minute: 540, memo: 'a', lines: [{ account: 'cash', amount: 600 }, { account: 'founderCapital', amount: -600 }] },
      { day: 1, minute: 541, memo: 'b', lines: [{ account: 'cash', amount: 400 }, { account: 'founderCapital', amount: -400 }] },
    ]);
    const all = () => ({ key: 'all', memo: 'all' });
    expect(foldPostings(big, all, 1_000).postings).toEqual([
      { id: 'p2', seq: 2, currency: 'GBP', day: 1, minute: 541, memo: 'all', lines: [{ account: 'cash', amount: 1_000 }, { account: 'founderCapital', amount: -1_000 }] },
    ]);
    expect(foldPostings(big, all, 999)).toBe(big);
    // A credit net is held to the same limit.
    const credits = ledgerOf([
      { day: 1, minute: 540, memo: 'a', lines: [{ account: 'cash', amount: 1 }, { account: 'founderCapital', amount: -999 }, { account: 'fines', amount: 998 }] },
      { day: 1, minute: 541, memo: 'b', lines: [{ account: 'cash', amount: 1 }, { account: 'founderCapital', amount: -1 }] },
    ]);
    expect(foldPostings(credits, all, 999)).toBe(credits);
    expect(foldPostings(credits, all, 1_000).postings).toHaveLength(1);
  });

  it('leaves a group that nets to nothing on every account as it is', () => {
    const zero = ledgerOf([
      { day: 1, minute: 540, memo: 'in', lines: [{ account: 'cash', amount: 500 }, { account: m1u, amount: -500 }] },
      { day: 1, minute: 541, memo: 'out', lines: [{ account: m1u, amount: 500 }, { account: 'cash', amount: -500 }] },
      { day: 1, minute: 542, memo: 'other', lines: [{ account: 'fines', amount: 1 }, { account: 'cash', amount: -1 }] },
    ]);
    const firstTwo = (p: Posting) => (p.memo === 'other' ? null : { key: 'g', memo: 'g' });
    expect(foldPostings(zero, firstTwo)).toBe(zero);
    // With a third posting that does move money, the group folds to it alone.
    expect(foldPostings(zero, () => ({ key: 'g', memo: 'g' })).postings).toEqual([
      { id: 'p3', seq: 3, currency: 'GBP', day: 1, minute: 542, memo: 'g', lines: [{ account: 'cash', amount: -1 }, { account: 'fines', amount: 1 }] },
    ]);
  });

  it('folds a group whose postings fall on different days into one, on the day and seq of its last posting', () => {
    const folded = foldPostings(SMALL, (p) => (touchesM1(p) ? { key: 'm1', memo: 'm1 totals' } : null));
    expect(balances(folded)).toEqual(balances(SMALL));
    expect(folded.postings.map((p) => p.memo)).toEqual(['Payroll', 'm1 totals']);
    const last = SMALL.postings[SMALL.postings.length - 1];
    expect(folded.postings[1]).toMatchObject({ id: last.id, seq: last.seq, day: 2, minute: last.minute });
  });
});

describe('P15 for the ledger: folding never changes a balance (seeded random ledgers)', () => {
  const ACCOUNTS: AccountId[] = ['cash', 'margin', 'fines', 'networkSettlement', m1u, m1r, merchantAccount('m2', 'unsettled'), merchantAccount('m2', 'reserve')];

  function randomLedger(rng: RngState, count: number): LedgerState {
    let r = rng;
    const draw = (n: number) => {
      const d = nextBelow(r, n);
      r = d.rng;
      return d.value;
    };
    let ledger = EMPTY_LEDGER;
    for (let i = 0; i < count; i++) {
      const size = 2 + draw(3);
      const lines: PostingLine[] = [];
      let total = 0;
      for (let j = 0; j < size - 1; j++) {
        const a = nextIntBetween(r, -50_000, 50_000);
        r = a.rng;
        const amount = a.value === 0 ? 1 : a.value;
        lines.push({ account: ACCOUNTS[draw(ACCOUNTS.length)], amount });
        total += amount;
      }
      // The last line balances the rest, so the rest must not sum to zero.
      if (total === 0) lines[0] = { account: lines[0].account, amount: lines[0].amount === -1 ? -2 : lines[0].amount + 1 };
      const sum = lines.reduce((s, l) => s + l.amount, 0);
      lines.push({ account: ACCOUNTS[draw(ACCOUNTS.length)], amount: -sum });
      ledger = post(ledger, { day: 1 + Math.floor(i / 25), minute: 540 + (i % 25), memo: `random ${i}`, lines }).ledger;
    }
    return ledger;
  }

  for (const seed of [1, 7, 20261207]) {
    it(`keeps balances, the trial balance and idempotence (seed ${seed})`, () => {
      const ledger = randomLedger(createRng(seed), 200);
      const merchants = (p: Posting) => [...new Set(p.lines.flatMap((l) => (l.account.startsWith('merchant:') ? [l.account.split(':')[1]] : [])))].sort().join(',');
      const group = (p: Posting) => (p.day <= 6 ? { key: `${p.day}|${merchants(p)}`, memo: `day ${p.day} ${merchants(p)}` } : null);
      const folded = foldPostings(ledger, group);
      expect(balances(folded)).toEqual(balances(ledger));
      expect(trialBalance(folded)).toBe(0n);
      expect(folded.postings.filter((p) => p.day > 6)).toEqual(ledger.postings.filter((p) => p.day > 6));
      expect(folded.postings.length).toBeLessThan(ledger.postings.length);
      expect(foldPostings(folded, group)).toEqual(folded);
      // Every folded posting balances and has no zero line.
      for (const p of folded.postings) {
        expect(p.lines.reduce((s, l) => s + l.amount, 0)).toBe(0);
        expect(p.lines.every((l) => l.amount !== 0)).toBe(true);
      }
      // Seq order is kept.
      expect(folded.postings.map((p) => p.seq)).toEqual([...folded.postings.map((p) => p.seq)].sort((a, b) => a - b));
    });
  }
});
