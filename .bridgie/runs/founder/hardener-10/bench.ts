const root = process.argv[2];
const { PARAMS } = await import(`${root}/src/params/params.ts`);
const { applyCommand, tick } = await import(`${root}/src/sim/core.ts`);
const { createInitialState } = await import(`${root}/src/sim/state.ts`);
const { authorisationQueue } = await import(`${root}/src/sim/payments.ts`);
const { disputesQueue } = await import(`${root}/src/sim/disputes.ts`);
let s = createInitialState(42, PARAMS); let c = 0;
const t0 = performance.now(); let last = t0; const per: string[] = [];
while (s.clock.day <= 90) {
  for (const p of authorisationQueue(s)) s = applyCommand(s, { id: `a${c++}`, type: 'approvePayment', payload: { paymentId: p.id } }, PARAMS).state;
  for (const d of disputesQueue(s)) s = applyCommand(s, { id: `a${c++}`, type: 'acceptChargeback', payload: { chargebackId: d.id } }, PARAMS).state;
  if (s.clock.msIntoDay > 100_000 && s.settlement.lastRunDay !== s.clock.day) s = applyCommand(s, { id: `a${c++}`, type: 'runSettlement', payload: {} }, PARAMS).state;
  const d = s.clock.day; s = tick(s, 50, PARAMS).state; // 50 ms frame steps, as the app does
  if (s.clock.day !== d && d % 30 === 0) { const n = performance.now(); per.push(`days ${d-29}-${d}: ${(n-last).toFixed(0)}ms`); last = n; }
}
console.log(root.split('/').pop(), `postings ${s.ledger.postings.length}`, per.join('; '), `total ${(performance.now()-t0).toFixed(0)}ms`);
