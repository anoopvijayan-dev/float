const root = process.argv[2];
const { PARAMS } = await import(`${root}/src/params/params.ts`);
const { createInitialState } = await import(`${root}/src/sim/state.ts`);
const { tick, applyCommand } = await import(`${root}/src/sim/core.ts`);
const { compactState } = await import(`${root}/src/save/compact.ts`);
const { pendingApplications } = await import(`${root}/src/sim/onboarding.ts`);
const base = { ...PARAMS, money: { ...PARAMS.money, startingCashPence: 50_000_000 } };
let id = 0;
for (const [label, P] of [['2 merchants', { ...base, onboarding: { ...base.onboarding, firstApplicationDay: 9999 } }], ['8 merchants', base]]) {
  const run = (s, type, payload) => applyCommand(s, { id: `s${++id}`, type, payload }, P).state;
  let s = createInitialState(1, P);
  while (s.clock.day <= 181 && s.bank.runEnd === null) {
    for (const a of pendingApplications(s)) s = run(s, 'approveApplication', { applicationId: a.id, reserve: P.reserves.starting[a.type] });
    for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, p.signals.riskScore < 50 ? 'approvePayment' : 'declinePayment', { paymentId: p.id });
    for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id });
    if (s.clock.msIntoDay >= P.clock.realMsPerBusinessDay - 12_000 && s.settlement.lastRunDay !== s.clock.day) s = run(s, 'runSettlement', {});
    s = tick(s, 6_000, P).state;
  }
  const c = compactState(s, P);
  const parts = Object.entries(c).map(([k, v]) => [k, JSON.stringify(v).length]).sort((a, b) => b[1] - a[1]).slice(0, 8);
  console.log(label, 'total', JSON.stringify(c).length, 'payments kept', c.payments.items.length, 'postings', c.ledger.postings.length, 'disputes', c.disputes.items.length, 'cmdIds', c.appliedCommandIds.length, JSON.stringify(parts));
}
