import { readFileSync } from 'node:fs';
const OLD = process.argv[3];
const { readSave } = await import(`${OLD}/src/save/serialise.ts`);
const { trialRun } = await import(`${OLD}/src/save/validate.ts`);
const { PARAMS } = await import(`${OLD}/src/params/params.ts`);
const { balances } = await import(`${OLD}/src/sim/ledger.ts`);
const { tick } = await import(`${OLD}/src/sim/core.ts`);
const saves = JSON.parse(readFileSync(process.argv[2], 'utf8'));
for (const [k, v] of Object.entries(saves) as [string, { raw: string; balances: Record<string, number> }][]) {
  const r = readSave(v.raw);
  if (!r.ok) { console.log(k, 'REFUSED', r.reason); continue; }
  const sort = (o: Record<string, number>) => JSON.stringify(Object.entries(o).sort()); const same = sort(Object.fromEntries(balances(r.state.ledger))) === sort(v.balances);
  let s = r.state; for (let i = 0; i < 200; i++) s = tick(s, 5000, PARAMS).state;
  console.log(k, 'read ok, balances same:', same, 'trialRun:', trialRun(r.state, PARAMS), 'plays 1000 s:', s.clock.day);
}
