const root = process.argv[2];
const { PARAMS } = await import(`${root}/src/params/params.ts`);
const { createInitialState } = await import(`${root}/src/sim/state.ts`);
const { tick, applyCommand } = await import(`${root}/src/sim/core.ts`);
const { serialiseSave } = await import(`${root}/src/save/serialise.ts`);
const { pendingApplications } = await import(`${root}/src/sim/onboarding.ts`);
const P = { ...PARAMS, money: { ...PARAMS.money, startingCashPence: 50_000_000 } };
const LIMIT = 512 * 1024; let id = 0;
const run = (s, type, payload) => applyCommand(s, { id: `s${++id}`, type, payload }, P).state;
for (const seed of (process.argv[3] ?? '1,2,4').split(',').map(Number)) {
  for (const approveAll of [false, true]) {
    let s = createInitialState(seed, P, { onboarding: true });
    let maxM = 0;
    while (s.clock.day <= 181 && s.bank.runEnd === null) {
      for (const a of pendingApplications(s)) s = run(s, 'approveApplication', { applicationId: a.id, reserve: P.reserves.starting[a.type] });
      for (const p of s.payments.items.filter((x) => x.status === 'pending')) s = run(s, approveAll || p.signals.riskScore < 50 ? 'approvePayment' : 'declinePayment', { paymentId: p.id });
      for (const c of s.disputes.items.filter((x) => x.status === 'open')) s = run(s, 'acceptChargeback', { chargebackId: c.id });
      if (s.clock.msIntoDay >= P.clock.realMsPerBusinessDay - 12_000 && s.settlement.lastRunDay !== s.clock.day) s = run(s, 'runSettlement', {});
      maxM = Math.max(maxM, s.merchants.filter((m) => m.status === 'active').length);
      s = tick(s, 6_000, P).state;
    }
    const bytes = new TextEncoder().encode(serialiseSave(s, { build: 'b', generation: 1 }, P)).length;
    console.log(`seed ${seed} approveAll=${approveAll}: day ${s.clock.day} runEnd=${s.bank.runEnd?.reason ?? s.bank.runEnd?.kind ?? (s.bank.runEnd ? 'yes' : 'no')} merchants(max active)=${maxM} total=${s.merchants.length} payments=${s.payments.items.length} bytes=${bytes} (${(bytes / LIMIT * 100).toFixed(1)}% of 512KB)`);
  }
}
