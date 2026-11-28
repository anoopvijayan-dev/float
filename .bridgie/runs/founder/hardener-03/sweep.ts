// Seeded probe of T02's arithmetic against independent models. Usage: node sweep.ts <worktree> [seed] [count]
import { pathToFileURL } from 'node:url';
const root = process.argv[2];
const SEED = Number(process.argv[3] ?? 20261128);
const COUNT = Number(process.argv[4] ?? 3000);
const imp = (p: string) => import(pathToFileURL(`${root}/${p}`).href);
const money = await imp('src/sim/money.ts');
const fmt = await imp('src/ui/format.ts');
const clock = await imp('src/sim/clock.ts');
const ledger = await imp('src/sim/ledger.ts');
const { PARAMS } = await imp('src/params/params.ts');

// Independent PRNG (mulberry32), not the code under test.
let s = SEED >>> 0;
const rnd = () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const int = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
const big = () => {
  const r = rnd();
  if (r < 0.2) return int(-3, 3);
  if (r < 0.4) return int(-100_000, 100_000);
  if (r < 0.6) return [Number.MAX_SAFE_INTEGER, -Number.MAX_SAFE_INTEGER, 2 ** 52, -(2 ** 52)][int(0, 3)] - int(0, 5) * (rnd() < 0.5 ? 1 : -1) * 0;
  return Math.trunc((rnd() * 2 - 1) * Number.MAX_SAFE_INTEGER);
};
const fails: Record<string, number> = {};
const examples: Record<string, unknown> = {};
const fail = (k: string, ex: unknown) => {
  fails[k] = (fails[k] ?? 0) + 1;
  examples[k] ??= ex;
};

// 1. mulDivHalfUp vs decimal long-division reference (round half away from zero).
const refMulDiv = (v: number, n: number, d: number): bigint | 'throw' => {
  const p = BigInt(v) * BigInt(n);
  const D = BigInt(d);
  const neg = p < 0n;
  const m = neg ? -p : p;
  const twice = (2n * m + D) / (2n * D); // floor(m/D + 1/2)
  const r = neg ? -twice : twice;
  return r > BigInt(Number.MAX_SAFE_INTEGER) || r < -BigInt(Number.MAX_SAFE_INTEGER) ? 'throw' : r;
};
for (let i = 0; i < COUNT; i++) {
  const v = big();
  const n = rnd() < 0.5 ? int(-20_000, 20_000) : big();
  const d = rnd() < 0.3 ? [1, 2, 3, 10_000, 7][int(0, 4)] : int(1, 1_000_000_000);
  const want = refMulDiv(v, n, d);
  let got: bigint | 'throw';
  try {
    got = BigInt(money.mulDivHalfUp(v, n, d));
  } catch {
    got = 'throw';
  }
  if (got !== want) fail('mulDivHalfUp', { v, n, d, got: String(got), want: String(want) });
  // Mirror: f(-v) == -f(v)
  if (want !== 'throw' && money.mulDivHalfUp(-v, n, d) !== -money.mulDivHalfUp(v, n, d) && !(want === 0n)) fail('mirror', { v, n, d });
}

// 2. formatMoney vs Intl en-GB on an exact decimal string.
const gb = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2 });
for (let i = 0; i < COUNT; i++) {
  const p = big();
  const a = BigInt(p < 0 ? -p : p);
  const dec = `${a / 100n}.${String(a % 100n).padStart(2, '0')}`;
  const want = (p < 0 ? '−' : '') + gb.format(dec as unknown as number);
  const got = fmt.formatMoney(p);
  if (got !== want) fail('formatMoney', { p, got, want });
}

// 3. clock: random splits vs closed form.
const D = PARAMS.clock.realMsPerBusinessDay;
for (let i = 0; i < COUNT; i++) {
  const start = { day: int(1, 500), msIntoDay: rnd() < 0.2 ? [0, D - 1][int(0, 1)] : int(0, D - 1) };
  let c = start;
  let total = 0;
  let ended = 0;
  const parts = int(0, 30);
  for (let k = 0; k < parts; k++) {
    const ms = [0, 1, D, D - c.msIntoDay, int(0, 3 * D), 50][int(0, 5)];
    const r = clock.advanceClock(c, ms, PARAMS.clock);
    ended += r.events.filter((e: { type: string }) => e.type === 'dayEnded').length;
    total += ms;
    c = r.clock;
  }
  const abs = start.msIntoDay + total;
  const want = { day: start.day + Math.floor(abs / D), msIntoDay: abs % D };
  if (c.day !== want.day || c.msIntoDay !== want.msIntoDay) fail('clock', { start, total, c, want });
  if (ended !== want.day - start.day) fail('clock-events', { start, total, ended });
  const minute = clock.minuteOfDay(c, PARAMS.clock);
  const wantMin = 540 + Math.floor(c.msIntoDay / 250);
  if (minute !== wantMin || minute < 540 || minute >= 1020) fail('minuteOfDay', { c, minute });
}

// 4. ledger: balances vs BigInt sums, including amounts near the safe-integer limit.
const ACC = ['cash', 'margin', 'fines', 'salaries'];
for (let t = 0; t < Math.ceil(COUNT / 30); t++) {
  let L = ledger.EMPTY_LEDGER;
  const want = new Map<string, bigint>();
  for (let i = 0; i < 30; i++) {
    const a = rnd() < 0.5 ? Number.MAX_SAFE_INTEGER - int(0, 1000) : int(1, 1_000_000);
    const acc = ACC[int(0, 3)];
    const other = ACC.filter((x) => x !== acc)[int(0, 2)];
    const sign = rnd() < 0.5 ? 1 : -1;
    L = ledger.post(L, { day: 1, minute: 540, memo: 'm', lines: [{ account: acc, amount: sign * a }, { account: other, amount: -sign * a }] }).ledger;
    want.set(acc, (want.get(acc) ?? 0n) + BigInt(sign * a));
    want.set(other, (want.get(other) ?? 0n) - BigInt(sign * a));
    for (const x of ACC) {
      const w = want.get(x) ?? 0n;
      const safe = w <= BigInt(Number.MAX_SAFE_INTEGER) && w >= -BigInt(Number.MAX_SAFE_INTEGER);
      let got: string;
      try {
        got = String(ledger.balance(L, x));
      } catch {
        got = 'throw';
      }
      if (safe ? got !== String(w) : got !== 'throw') fail('balance', { x, got, want: String(w), postings: i + 1 });
    }
    const anyUnsafe = [...want.values()].some((w) => w > BigInt(Number.MAX_SAFE_INTEGER) || w < -BigInt(Number.MAX_SAFE_INTEGER));
    let all: Map<string, number> | 'throw';
    try {
      all = ledger.balances(L);
    } catch {
      all = 'throw';
    }
    if (anyUnsafe) {
      if (all !== 'throw') fail('balances', { postings: i + 1, got: 'no throw' });
    } else if (all === 'throw') fail('balances', { postings: i + 1, got: 'throw' });
    else for (const [x, w] of want) if (String(all.get(x) ?? 0) !== String(w)) fail('balances', { x, got: all.get(x), want: String(w) });
  }
}

// 5. loop: odd elapsed values.
const { FixedStepLoop } = await imp('src/app/loop.ts');
for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
  let steps = 0;
  const loop = new FixedStepLoop({ stepMs: 50, maxFrameMs: 1000, onStep: () => steps++, scheduler: { request: () => 1, cancel: () => {} } });
  loop.advance(bad);
  loop.advance(100);
  const wantSteps = bad === Number.POSITIVE_INFINITY ? 22 : 2;
  if (steps !== wantSteps) fail('loop', { bad, steps, wantSteps });
}

console.log(JSON.stringify({ seed: SEED, count: COUNT, fails, examples }, null, 1));
