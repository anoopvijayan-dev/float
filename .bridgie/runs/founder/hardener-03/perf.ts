// Hot-path timings for T02. Usage: node perf.ts <worktree>
import { pathToFileURL } from 'node:url';
const root = process.argv[2];
const imp = (p: string) => import(pathToFileURL(`${root}/${p}`).href);
const core = await imp('src/sim/core.ts');
const ledger = await imp('src/sim/ledger.ts');
const { createInitialState } = await imp('src/sim/state.ts');
const { hudModel } = await imp('src/ui/hud.ts');
const { PARAMS } = await imp('src/params/params.ts');
const ms = (f: () => void) => {
  const t = performance.now();
  f();
  return +(performance.now() - t).toFixed(1);
};

// A: N commands through the dedupe envelope.
for (const n of [1_000, 10_000, 30_000]) {
  let st = createInitialState(1, PARAMS);
  const t = ms(() => {
    for (let i = 0; i < n; i++) st = core.applyCommand(st, { id: `s-${i}`, type: 'setCompanyName', payload: { name: 'A' } }, PARAMS).state;
  });
  console.log(`commands ${n}: ${t} ms total; ids JSON ${JSON.stringify(st.appliedCommandIds).length} bytes`);
}

// B: N postings, then the HUD's per-frame cash read.
for (const n of [1_000, 10_000, 50_000]) {
  let L = ledger.EMPTY_LEDGER;
  const t = ms(() => {
    for (let i = 0; i < n; i++) L = ledger.post(L, { day: 1, minute: 540, memo: 'x', lines: [{ account: 'cash', amount: 1 }, { account: 'margin', amount: -1 }] }).ledger;
  });
  const st = { ...createInitialState(1, PARAMS), ledger: L };
  const frames = 60;
  const h = ms(() => {
    for (let f = 0; f < frames; f++) hudModel(st, PARAMS);
  });
  console.log(`postings ${n}: post ${t} ms total; hudModel ${(h / frames).toFixed(3)} ms per frame`);
}

// C: one tick of a long elapsed time.
for (const days of [1_000, 100_000, 1_000_000]) {
  const st = createInitialState(1, PARAMS);
  let events = 0;
  const t = ms(() => {
    events = core.tick(st, days * PARAMS.clock.realMsPerBusinessDay, PARAMS).events.length;
  });
  console.log(`tick of ${days} days: ${t} ms, ${events} events`);
}
