// Hardener-48 probe: mid-day save points with a fixed seed, plus timing of a 180-day save.
// Usage: node --experimental-strip-types probe.ts <worktree>
const wt = process.argv[2];
const { PARAMS } = await import(`${wt}/src/params/params.ts`);
const { compactState } = await import(`${wt}/src/save/compact.ts`);
const { readSave, serialiseSave } = await import(`${wt}/src/save/serialise.ts`);
const { trialRun } = await import(`${wt}/src/save/validate.ts`);
const { balances, trialBalance } = await import(`${wt}/src/sim/ledger.ts`);
const { createRng, nextBelow } = await import(`${wt}/src/sim/rng.ts`);
const { tick } = await import(`${wt}/src/sim/core.ts`);
const { longRunner } = await import(`${wt}/tests/save/compact.play.ts`);

const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const bal = (s: any) => JSON.stringify([...balances(s.ledger)].sort());
const STYLES = [{ hire: false }, { hire: false, approveAll: true }, { hire: true }, { hire: true, rules: true }];
const SEED = Number(process.argv[4] ?? 482026);
let rng = createRng(SEED);
const draw = (n: number) => {
  const d = nextBelow(rng, n);
  rng = d.rng;
  return d.value;
};
let points = 0;
const fails: string[] = [];
const CASES = Number(process.argv[3] ?? 60);
for (let i = 0; i < CASES; i++) {
  const seed = 500 + draw(10_000);
  const style = STYLES[draw(STYLES.length)];
  const r = longRunner(seed, PARAMS, style);
  // A save point at a random day and a random time inside it (not the start of a day).
  const day = 14 + draw(80);
  let s = r.until(day);
  if (s.bank.runEnd !== null) continue;
  const ms = draw(PARAMS.clock.realMsPerBusinessDay);
  s = tick(s, ms, PARAMS).state;
  r.state = s;
  points++;
  const at = `seed ${seed} style ${JSON.stringify(style)} day ${day}+${ms}ms`;
  const c = compactState(s, PARAMS);
  if (bal(c) !== bal(s)) fails.push(`${at}: balances`);
  if (trialBalance(c.ledger) !== 0n) fails.push(`${at}: trial balance`);
  if (!eq(compactState(c, PARAMS), c)) fails.push(`${at}: not idempotent`);
  const raw = serialiseSave(s, { build: 'b', generation: 1 });
  const read = readSave(raw);
  if (!read.ok) {
    fails.push(`${at}: read ${read.reason}`);
    continue;
  }
  if (trialRun(read.state, PARAMS) !== null) fails.push(`${at}: trial run`);
  // Saved twice (save, load, play 1-3 days, save again) equals saved once at the end.
  const extra = 1 + draw(3);
  const cont = longRunner(seed, PARAMS, style, read.state);
  cont.until(s.clock.day + extra);
  const whole = r.until(s.clock.day + extra);
  if (whole.bank.runEnd !== null || cont.state.bank.runEnd !== null) continue;
  if (bal(cont.state) !== bal(whole)) fails.push(`${at}: continued balances differ`);
  if (!eq(compactState(cont.state, PARAMS), compactState(whole, PARAMS))) fails.push(`${at}: continued compacted state differs`);
}
console.log(JSON.stringify({ seed: SEED, cases: CASES, points, fails }));

// Timing: serialiseSave of a day-181 unstaffed game (the save on pagehide runs this).
const big = longRunner(1, PARAMS, { hire: false }).until(181);
const times: number[] = [];
let bytes = 0;
for (let i = 0; i < 5; i++) {
  const t = performance.now();
  bytes = serialiseSave(big, { build: 'b', generation: 1 }).length;
  times.push(Math.round(performance.now() - t));
}
const once = compactState(big, PARAMS);
const t2 = performance.now();
serialiseSave(once, { build: 'b', generation: 1 });
console.log(JSON.stringify({ day: big.clock.day, bytes, uncompactedBytes: JSON.stringify(big).length, msFullState: times, msAlreadyCompacted: Math.round(performance.now() - t2) }));
