import { describe, expect, it } from 'vitest';
import {
  balance,
  balances,
  EMPTY_LEDGER,
  FIXED_ACCOUNTS,
  isAccountId,
  LedgerError,
  merchantAccount,
  post,
  trialBalance,
  validatePosting,
  type AccountId,
  type LedgerState,
  type PostingLine,
} from '../../src/sim/ledger.ts';
import { createRng, nextBelow, nextIntBetween, type RngState } from '../../src/sim/rng.ts';

const at = { day: 1, minute: 540 };

function entry(lines: PostingLine[], memo = 'test') {
  return { ...at, memo, lines };
}

describe('double-entry ledger (R19)', () => {
  it('starts empty in GBP', () => {
    expect(EMPTY_LEDGER).toEqual({ currency: 'GBP', postings: [], nextSeq: 1 });
    expect(balance(EMPTY_LEDGER, 'cash')).toBe(0);
    expect(trialBalance(EMPTY_LEDGER)).toBe(0n);
  });

  it('adds balanced postings with ids in order and leaves the old ledger as it was', () => {
    const first = post(EMPTY_LEDGER, entry([{ account: 'cash', amount: 10_000 }, { account: 'founderCapital', amount: -10_000 }], 'capital'));
    expect(first.posting).toEqual({
      id: 'p1',
      seq: 1,
      currency: 'GBP',
      day: 1,
      minute: 540,
      memo: 'capital',
      lines: [
        { account: 'cash', amount: 10_000 },
        { account: 'founderCapital', amount: -10_000 },
      ],
    });
    const second = post(
      first.ledger,
      entry([
        { account: 'salaries', amount: 2_500 },
        { account: 'fines', amount: 500 },
        { account: 'cash', amount: -3_000 },
      ]),
    );
    expect(second.posting.id).toBe('p2');
    expect(second.ledger.nextSeq).toBe(3);
    expect(first.ledger.postings).toHaveLength(1);
    expect(EMPTY_LEDGER.postings).toHaveLength(0);
    expect(balance(second.ledger, 'cash')).toBe(7_000);
    expect(balance(second.ledger, 'founderCapital')).toBe(-10_000);
    expect(balance(second.ledger, 'salaries')).toBe(2_500);
    expect(balance(second.ledger, 'fines')).toBe(500);
    expect(balance(second.ledger, 'margin')).toBe(0);
    expect(balances(second.ledger)).toEqual(
      new Map<AccountId, number>([
        ['cash', 7_000],
        ['founderCapital', -10_000],
        ['salaries', 2_500],
        ['fines', 500],
      ]),
    );
    expect(trialBalance(second.ledger)).toBe(0n);
  });

  it('copies the lines, so changing the input later changes nothing', () => {
    const lines: PostingLine[] = [{ account: 'cash', amount: 5 }, { account: 'margin', amount: -5 }];
    const { ledger } = post(EMPTY_LEDGER, entry(lines));
    (lines[0] as { amount: number }).amount = 6;
    lines.push({ account: 'fines', amount: 1 });
    expect(balance(ledger, 'cash')).toBe(5);
    expect(ledger.postings[0].lines).toHaveLength(2);
  });

  it('refuses a posting that does not balance, even by a penny', () => {
    expect(() => validatePosting(entry([{ account: 'cash', amount: 100 }, { account: 'margin', amount: -99 }]))).toThrow(
      'posting does not balance: lines sum to 1 pence',
    );
    expect(() => validatePosting(entry([{ account: 'cash', amount: -100 }, { account: 'margin', amount: 99 }]))).toThrow(
      'lines sum to -1 pence',
    );
    expect(() => post(EMPTY_LEDGER, entry([{ account: 'cash', amount: 100 }, { account: 'margin', amount: -101 }]))).toThrow(LedgerError);
  });

  it('refuses fractions, zero lines, unknown accounts, a single line and a blank memo', () => {
    const bad: [PostingLine[], string, string][] = [
      [[{ account: 'cash', amount: 0.5 }, { account: 'margin', amount: -0.5 }], 'test', 'whole number of pence'],
      [[{ account: 'cash', amount: Number.NaN }, { account: 'margin', amount: 0 }], 'test', 'whole number of pence'],
      [[{ account: 'cash', amount: 0 }, { account: 'margin', amount: 0 }], 'test', 'zero line on cash'],
      [[{ account: 'cash', amount: 5 }, { account: 'margin', amount: -5 }, { account: 'fines', amount: 0 }], 'test', 'zero line on fines'],
      [[{ account: 'bank' as AccountId, amount: 5 }, { account: 'margin', amount: -5 }], 'test', 'unknown account "bank"'],
      [[{ account: 'cash', amount: 0 }], 'test', 'at least two lines'],
      [[], 'test', 'at least two lines'],
      [[{ account: 'cash', amount: 5 }, { account: 'margin', amount: -5 }], '  ', 'needs a memo'],
    ];
    for (const [lines, memo, message] of bad) {
      expect(() => validatePosting(entry(lines, memo))).toThrow(LedgerError);
      expect(() => validatePosting(entry(lines, memo))).toThrow(message);
    }
    expect(() =>
      validatePosting(entry([{ account: 'cash', amount: 1 }, { account: 'margin', amount: -1 }])),
    ).not.toThrow();
  });

  it('names merchant accounts and knows every valid account', () => {
    expect(merchantAccount('m-1', 'reserve')).toBe('merchant:m-1:reserve');
    expect(merchantAccount('abc', 'unsettled')).toBe('merchant:abc:unsettled');
    expect(() => merchantAccount('M 1', 'reserve')).toThrow(RangeError);
    expect(() => merchantAccount('', 'reserve')).toThrow(RangeError);
    for (const account of FIXED_ACCOUNTS) expect(isAccountId(account)).toBe(true);
    expect(FIXED_ACCOUNTS).toContain('cash');
    expect(FIXED_ACCOUNTS).toContain('collateral');
    expect(isAccountId(`merchant:${'a'.repeat(32)}:reserve`)).toBe(true);
    expect(isAccountId(`merchant:${'a'.repeat(33)}:reserve`)).toBe(false);
    expect(isAccountId('merchant::reserve')).toBe(false);
    expect(isAccountId('merchant:abc:other')).toBe(false);
    expect(isAccountId('xmerchant:abc:reserve')).toBe(false);
    expect(isAccountId('merchant:abc:reserve ')).toBe(false);
    expect(isAccountId('Cash')).toBe(false);
    expect(isAccountId(7)).toBe(false);
  });
});

// Hardener sweep (seed 20261128, 3000 cases): a Number running total that passes beyond the
// safe-integer range lost pence even when the final balance was back in range, and balances()
// returned unsafe values. Sums are now exact, and an unsafe balance is refused, not shown.
describe('balances near the safe-integer limit', () => {
  const M = Number.MAX_SAFE_INTEGER;
  const pair = (L: LedgerState, amount: number) =>
    post(L, entry([{ account: 'salaries', amount }, { account: 'cash', amount: -amount }])).ledger;

  it('is exact when the running total passes beyond the safe range and comes back', () => {
    let L = pair(EMPTY_LEDGER, M);
    L = pair(L, M - 1);
    expect(() => balance(L, 'salaries')).toThrow(RangeError);
    expect(() => balances(L)).toThrow(RangeError);
    L = pair(L, -M);
    expect(balance(L, 'salaries')).toBe(M - 1); // a Number running total gives M - 2
    expect(balances(L)).toEqual(new Map([['salaries', M - 1], ['cash', -(M - 1)]]));
    expect(trialBalance(L)).toBe(0n);
  });

  it('matches an exact BigInt sum over seeded random large postings (seed 20261128)', () => {
    let rng = createRng(20261128);
    const accounts: AccountId[] = ['cash', 'margin', 'fines', 'salaries'];
    let L: LedgerState = EMPTY_LEDGER;
    const want = new Map<AccountId, bigint>();
    const limit = BigInt(M);
    for (let i = 0; i < 400; i++) {
      const pick = nextBelow(rng, 12);
      rng = pick.rng;
      const size = nextIntBetween(rng, 1, 1_000_000);
      rng = size.rng;
      const amount = (pick.value % 2 === 0 ? 1 : -1) * (pick.value < 6 ? M - size.value : size.value);
      const a = accounts[pick.value % 4];
      const b = accounts[(pick.value + 1) % 4];
      L = post(L, entry([{ account: a, amount }, { account: b, amount: -amount }])).ledger;
      want.set(a, (want.get(a) ?? 0n) + BigInt(amount));
      want.set(b, (want.get(b) ?? 0n) - BigInt(amount));
      for (const account of accounts) {
        const w = want.get(account) ?? 0n;
        if (w > limit || w < -limit) expect(() => balance(L, account)).toThrow(RangeError);
        else expect(BigInt(balance(L, account))).toBe(w);
      }
      expect(trialBalance(L)).toBe(0n);
    }
  });
});

// P1 (ledger part): random postings, some deliberately wrong; after every one the ledger sums to
// zero and each balance equals the sum kept independently here.
describe('P1: the ledger always sums to zero and balances are the sums of their postings', () => {
  const ACCOUNTS: AccountId[] = [...FIXED_ACCOUNTS, merchantAccount('m1', 'unsettled'), merchantAccount('m1', 'reserve')];

  function draw(rng: RngState, n: number): [number, RngState] {
    const d = nextBelow(rng, n);
    return [d.value, d.rng];
  }

  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    it(`holds over 300 random postings (seed ${seed})`, () => {
      let rng = createRng(seed);
      let ledger: LedgerState = EMPTY_LEDGER;
      const expected = new Map<AccountId, number>();
      let rejected = 0;
      for (let i = 0; i < 300; i++) {
        let count: number;
        [count, rng] = draw(rng, 4);
        const lines: PostingLine[] = [];
        let total = 0;
        for (let j = 0; j < count + 1; j++) {
          let a: number;
          [a, rng] = draw(rng, ACCOUNTS.length);
          const amountDraw = nextIntBetween(rng, -1_000_000, 1_000_000);
          rng = amountDraw.rng;
          const amount = amountDraw.value === 0 ? 1 : amountDraw.value;
          lines.push({ account: ACCOUNTS[a], amount });
          total += amount;
        }
        let a: number;
        [a, rng] = draw(rng, ACCOUNTS.length);
        let corrupt: number;
        [corrupt, rng] = draw(rng, 5);
        // One in five is off by a penny and must be refused.
        const closing = -total + (corrupt === 0 ? 1 : 0);
        if (closing !== 0) lines.push({ account: ACCOUNTS[a], amount: closing });
        const before = ledger;
        let ok = false;
        try {
          ledger = post(ledger, entry(lines)).ledger;
          ok = true;
        } catch (e) {
          expect(e).toBeInstanceOf(LedgerError);
          expect(ledger).toBe(before);
          rejected += 1;
        }
        if (ok) for (const line of lines) expected.set(line.account, (expected.get(line.account) ?? 0) + line.amount);
        expect(trialBalance(ledger)).toBe(0n);
        for (const account of ACCOUNTS) expect(balance(ledger, account)).toBe(expected.get(account) ?? 0);
      }
      expect(rejected).toBeGreaterThan(0);
      expect(ledger.postings.length).toBeGreaterThan(200);
    });
  }
});
