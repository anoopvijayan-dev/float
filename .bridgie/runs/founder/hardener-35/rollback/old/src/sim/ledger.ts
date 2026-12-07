// The one ledger (R19). Every movement of money is a balanced double-entry posting: its lines are
// whole pence (R18) and sum to zero. Debits are positive and credits negative, so an asset such as
// cash has a positive balance. Every balance the game shows is summed from the postings here;
// nothing keeps a separate running total that could drift from them.

import { assertPence, type Pence } from './money.ts';

/** Accounts that exist once per game. */
export const FIXED_ACCOUNTS = [
  'cash',
  'founderCapital',
  'networkSettlement',
  'collateral',
  'margin',
  'interchangeAndSchemeFees',
  'chargebackFees',
  'chargebackLosses',
  'fines',
  'salaries',
  'coaching',
  'founderLoan',
  'returnedToCardholders',
] as const;

export type FixedAccount = (typeof FIXED_ACCOUNTS)[number];

/** Accounts that exist once per merchant: its unsettled funds and the reserve held from it. */
export const MERCHANT_ACCOUNT_KINDS = ['unsettled', 'reserve'] as const;

export type MerchantAccountKind = (typeof MERCHANT_ACCOUNT_KINDS)[number];

export type AccountId = FixedAccount | `merchant:${string}:${MerchantAccountKind}`;

const MERCHANT_ACCOUNT = /^merchant:([a-z0-9-]{1,32}):(unsettled|reserve)$/;

export function merchantAccount(merchantId: string, kind: MerchantAccountKind): AccountId {
  const id = `merchant:${merchantId}:${kind}` as const;
  if (!isAccountId(id)) throw new RangeError(`bad merchant id ${JSON.stringify(merchantId)}`);
  return id;
}

export function isAccountId(value: unknown): value is AccountId {
  if (typeof value !== 'string') return false;
  return (FIXED_ACCOUNTS as readonly string[]).includes(value) || MERCHANT_ACCOUNT.test(value);
}

export interface PostingLine {
  readonly account: AccountId;
  /** Positive is a debit, negative a credit. Never zero. */
  readonly amount: Pence;
}

export interface Posting {
  readonly id: string;
  readonly seq: number;
  readonly currency: 'GBP';
  readonly day: number;
  readonly minute: number;
  readonly memo: string;
  readonly lines: readonly PostingLine[];
}

export interface LedgerState {
  readonly currency: 'GBP';
  readonly postings: readonly Posting[];
  readonly nextSeq: number;
}

export interface PostingInput {
  readonly day: number;
  readonly minute: number;
  readonly memo: string;
  readonly lines: readonly PostingLine[];
}

export class LedgerError extends Error {
  override name = 'LedgerError';
}

export const EMPTY_LEDGER: LedgerState = Object.freeze({ currency: 'GBP', postings: Object.freeze([]), nextSeq: 1 });

/** Throws a LedgerError unless the posting is balanced, whole pence, and on known accounts. */
export function validatePosting(input: PostingInput): void {
  if (input.lines.length < 2) throw new LedgerError('a posting needs at least two lines');
  if (input.memo.trim() === '') throw new LedgerError('a posting needs a memo');
  let total = 0n;
  for (const line of input.lines) {
    if (!isAccountId(line.account)) throw new LedgerError(`unknown account ${JSON.stringify(line.account)}`);
    try {
      assertPence(line.amount, `amount on ${line.account}`);
    } catch (e) {
      throw new LedgerError((e as Error).message);
    }
    if (line.amount === 0) throw new LedgerError(`zero line on ${line.account}`);
    total += BigInt(line.amount);
  }
  if (total !== 0n) throw new LedgerError(`posting does not balance: lines sum to ${total} pence`);
}

/** A new ledger with the posting added at the end. The input ledger is not changed. */
export function post(ledger: LedgerState, input: PostingInput): { ledger: LedgerState; posting: Posting } {
  validatePosting(input);
  const posting: Posting = {
    id: `p${ledger.nextSeq}`,
    seq: ledger.nextSeq,
    currency: ledger.currency,
    day: input.day,
    minute: input.minute,
    memo: input.memo,
    lines: input.lines.map((l) => ({ account: l.account, amount: l.amount })),
  };
  return { ledger: { currency: ledger.currency, postings: [...ledger.postings, posting], nextSeq: ledger.nextSeq + 1 }, posting };
}

// Sums are worked in BigInt: a running Number total that passes beyond the safe-integer range
// loses pence silently even when the final balance is back in range (hardener sweep, seed 20261128).

/** The balance of one account: the sum of its lines over every posting. Throws if it is not safe. */
export function balance(ledger: LedgerState, account: AccountId): Pence {
  let total = 0n;
  for (const posting of ledger.postings) {
    for (const line of posting.lines) if (line.account === account) total += BigInt(line.amount);
  }
  return toPence(total, `balance of ${account}`);
}

/** Every account that has a line, with its balance. Throws if any balance is not safe. */
export function balances(ledger: LedgerState): Map<AccountId, Pence> {
  const totals = new Map<AccountId, bigint>();
  for (const posting of ledger.postings) {
    for (const line of posting.lines) totals.set(line.account, (totals.get(line.account) ?? 0n) + BigInt(line.amount));
  }
  const result = new Map<AccountId, Pence>();
  for (const [account, total] of totals) result.set(account, toPence(total, `balance of ${account}`));
  return result;
}

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);

function toPence(total: bigint, what: string): Pence {
  if (total > MAX_SAFE || total < -MAX_SAFE) throw new RangeError(`${what} must be a whole number of pence (got ${total}, beyond the safe range)`);
  return Number(total);
}

/** The sum of every line in the ledger, which is zero for a sound ledger (P1). */
export function trialBalance(ledger: LedgerState): bigint {
  let total = 0n;
  for (const posting of ledger.postings) for (const line of posting.lines) total += BigInt(line.amount);
  return total;
}
