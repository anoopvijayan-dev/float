// Seeded randomness held in the game state (R20). The core never calls Math.random: every draw
// takes the generator state and returns the value with the next state, so the same seed and the
// same commands always give the same game. The generator is sfc32, seeded through splitmix32.

/** Four 32-bit words; plain data, so it saves and compares like the rest of the state. */
export interface RngState {
  readonly s: readonly [number, number, number, number];
}

export interface Draw<T> {
  readonly value: T;
  readonly rng: RngState;
}

const UINT32 = 0x1_0000_0000;

export function isSeed(seed: unknown): seed is number {
  return typeof seed === 'number' && Number.isInteger(seed) && seed >= 0 && seed < UINT32;
}

function splitmix32(x: number): number {
  let z = (x + 0x9e3779b9) | 0;
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
  return (z ^ (z >>> 16)) >>> 0;
}

/** A generator from a 32-bit unsigned seed. Throws on anything else. */
export function createRng(seed: number): RngState {
  if (!isSeed(seed)) throw new RangeError(`seed must be an integer from 0 to 2^32 - 1 (got ${String(seed)})`);
  const a = splitmix32(seed);
  const b = splitmix32(a);
  const c = splitmix32(b);
  const d = splitmix32(c);
  let rng: RngState = { s: [a, b, c, d] };
  // Mix the seed in before the first value is used.
  for (let i = 0; i < 12; i++) rng = nextUint32(rng).rng;
  return rng;
}

/** The next value from 0 to 2^32 - 1. */
export function nextUint32(rng: RngState): Draw<number> {
  let [a, b, c, d] = rng.s;
  const t = (((a + b) | 0) + d) | 0;
  d = (d + 1) | 0;
  a = b ^ (b >>> 9);
  b = (c + (c << 3)) | 0;
  c = (c << 21) | (c >>> 11);
  c = (c + t) | 0;
  return { value: t >>> 0, rng: { s: [a >>> 0, b >>> 0, c >>> 0, d >>> 0] } };
}

/** A whole number from 0 to `n - 1`, with no bias (draws past the last full block are redrawn). */
export function nextBelow(rng: RngState, n: number): Draw<number> {
  if (!Number.isInteger(n) || n < 1 || n > UINT32) throw new RangeError(`n must be an integer from 1 to 2^32 (got ${n})`);
  const limit = UINT32 - (UINT32 % n);
  let current = rng;
  for (;;) {
    const draw = nextUint32(current);
    if (draw.value < limit) return { value: draw.value % n, rng: draw.rng };
    current = draw.rng;
  }
}

/** A whole number from `min` to `max`, both included. */
export function nextIntBetween(rng: RngState, min: number, max: number): Draw<number> {
  if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
    throw new RangeError(`need integers with min <= max (got ${min}, ${max})`);
  }
  const draw = nextBelow(rng, max - min + 1);
  return { value: min + draw.value, rng: draw.rng };
}

/** True with a chance of `bps` in 10,000 (basis points). 0 is never, 10,000 is always. */
export function chanceBps(rng: RngState, bps: number): Draw<boolean> {
  if (!Number.isInteger(bps) || bps < 0 || bps > 10_000) throw new RangeError(`bps must be an integer from 0 to 10000 (got ${bps})`);
  const draw = nextBelow(rng, 10_000);
  return { value: draw.value < bps, rng: draw.rng };
}
