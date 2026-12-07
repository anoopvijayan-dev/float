const wt = process.argv[2];
const { PARAMS } = await import(`${wt}/src/params/params.ts`);
const { compactState } = await import(`${wt}/src/save/compact.ts`);
const { ledgerAccounts } = await import(`${wt}/src/sim/explain.ts`);
const { longRunner } = await import(`${wt}/tests/save/compact.play.ts`);
for (const seed of [1, 2, 3]) {
  const s = longRunner(seed, PARAMS, { hire: false }).until(60);
  const a = ledgerAccounts(s).map((x: any) => x.account), b = ledgerAccounts(compactState(s, PARAMS)).map((x: any) => x.account);
  console.log(seed, JSON.stringify(a) === JSON.stringify(b) ? 'same order' : `differs:\n ${a}\n ${b}`);
}
