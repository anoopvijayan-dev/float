// Money arithmetic (R18). Every amount is a whole number of pence in GBP and every rate is in
// basis points. Products are worked in BigInt, so no step goes through a floating-point amount,
// and each computed fee or percentage is rounded half-up to the penny once, where it is posted.

/** A whole number of pence. Negative values are allowed where a sign means direction. */
export type Pence = number;

/** A rate in basis points: 100 bps is 1%. */
export type Bps = number;

export const BPS_PER_WHOLE = 10_000;

export function isPence(value: unknown): value is Pence {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

export function assertPence(value: unknown, what = 'amount'): Pence {
  if (!isPence(value)) throw new RangeError(`${what} must be a whole number of pence (got ${String(value)})`);
  return value;
}

/**
 * `value × numerator ÷ denominator`, rounded half-up to a whole number. Half-up means a half is
 * rounded away from zero (1.5 → 2, −1.5 → −2), so a negative amount mirrors its positive one.
 */
export function mulDivHalfUp(value: number, numerator: number, denominator: number): number {
  assertPence(value, 'value');
  if (!Number.isSafeInteger(numerator)) throw new RangeError(`numerator must be a whole number (got ${numerator})`);
  if (!Number.isSafeInteger(denominator) || denominator <= 0) {
    throw new RangeError(`denominator must be a positive whole number (got ${denominator})`);
  }
  const product = BigInt(value) * BigInt(numerator);
  const den = BigInt(denominator);
  const negative = product < 0n;
  const magnitude = negative ? -product : product;
  let quotient = magnitude / den;
  if ((magnitude % den) * 2n >= den) quotient += 1n;
  const result = Number(negative ? -quotient : quotient);
  return assertPence(result, 'result');
}

/** `amount` × `bps` ÷ 10,000, rounded half-up to the penny. */
export function applyBps(amount: Pence, bps: Bps): Pence {
  if (!Number.isSafeInteger(bps)) throw new RangeError(`rate must be a whole number of basis points (got ${bps})`);
  return mulDivHalfUp(amount, bps, BPS_PER_WHOLE);
}

/** The exact sum of whole-pence amounts; throws if any is not whole pence or the sum is unsafe. */
export function sumPence(amounts: readonly Pence[]): Pence {
  let total = 0;
  for (const amount of amounts) total = assertPence(total + assertPence(amount), 'sum');
  return total;
}
