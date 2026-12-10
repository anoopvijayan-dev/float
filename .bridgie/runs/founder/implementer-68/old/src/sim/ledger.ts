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

/** A group postings are folded into: postings with the same key become one posting with this memo. */
export interface FoldGroup {
  readonly key: string;
  readonly memo: string;
}

/**
 * Folds postings into totals, for save compaction (R73). Every posting `groupOf` puts in a group,
 * and all of a group's postings must fall on one business day, becomes part of one posting: the net
 * of the group's lines on each account, in account order, leaving out an account that nets to zero.
 * The folded posting takes the place, id, seq and time of the group's last posting, so the ledger
 * stays in seq order. Every balance is unchanged; folding a group in parts or all at once gives the
 * same posting, and folding again changes nothing. A group that nets to nothing on every account, or
 * whose net on an account would pass `maxLine` pence, is left as it is. Returns `ledger` itself when
 * nothing folds; never changes it.
 */
export function foldPostings(ledger: LedgerState, groupOf: (posting: Posting) => FoldGroup | null, maxLine: number = Number.MAX_SAFE_INTEGER): LedgerState {
  const groups = new Map<string, { memo: string; postings: Posting[] }>();
  for (const posting of ledger.postings) {
    const group = groupOf(posting);
    if (group === null) continue;
    const found = groups.get(group.key);
    if (found === undefined) groups.set(group.key, { memo: group.memo, postings: [posting] });
    else if (found.postings[0].day !== posting.day) throw new LedgerError(`fold group ${JSON.stringify(group.key)} spans more than one business day`);
    else found.postings.push(posting);
  }
  // The folded posting of each group, by the id of the group's last posting; the others are dropped.
  const folded = new Map<string, Posting>();
  const dropped = new Set<string>();
  for (const { memo, postings } of groups.values()) {
    const lines = foldedLines(postings, maxLine);
    if (lines === null) continue;
    const last = postings[postings.length - 1];
    const posting: Posting = { id: last.id, seq: last.seq, currency: ledger.currency, day: last.day, minute: last.minute, memo, lines };
    validatePosting(posting);
    folded.set(last.id, posting);
    for (const p of postings) if (p !== last) dropped.add(p.id);
  }
  if (folded.size === 0) return ledger;
  const postings: Posting[] = [];
  for (const posting of ledger.postings) {
    if (dropped.has(posting.id)) continue;
    postings.push(folded.get(posting.id) ?? posting);
  }
  return { currency: ledger.currency, postings, nextSeq: ledger.nextSeq };
}

// The group's net on each account, in account order and leaving out zeros; null when there is none or
// one passes `maxLine`.
function foldedLines(postings: readonly Posting[], maxLine: number): PostingLine[] | null {
  const totals = new Map<AccountId, bigint>();
  for (const posting of postings) for (const line of posting.lines) totals.set(line.account, (totals.get(line.account) ?? 0n) + BigInt(line.amount));
  const limit = BigInt(Math.min(maxLine, Number.MAX_SAFE_INTEGER));
  const lines: PostingLine[] = [];
  for (const account of [...totals.keys()].sort()) {
    const net = totals.get(account) as bigint;
    if (net > limit || -net > limit) return null;
    if (net !== 0n) lines.push({ account, amount: Number(net) });
  }
  return lines.length === 0 ? null : lines;
}
