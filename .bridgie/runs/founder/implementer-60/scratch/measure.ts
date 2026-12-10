import { PARAMS } from '/home/user/float/.bridgie/worktrees/founder/T27/src/params/params.ts';
import { minuteOfDay } from '/home/user/float/.bridgie/worktrees/founder/T27/src/sim/clock.ts';
import { applyCommand, tick, type Command } from '/home/user/float/.bridgie/worktrees/founder/T27/src/sim/core.ts';
import { disputesQueue } from '/home/user/float/.bridgie/worktrees/founder/T27/src/sim/disputes.ts';
import { authorisationQueue } from '/home/user/float/.bridgie/worktrees/founder/T27/src/sim/payments.ts';
import { bestWinBps } from '/home/user/float/.bridgie/worktrees/founder/T27/src/sim/staff/stations/disputes.ts';
import { createInitialState } from '/home/user/float/.bridgie/worktrees/founder/T27/src/sim/state.ts';
import { serialiseSave } from '/home/user/float/.bridgie/worktrees/founder/T27/src/save/serialise.ts';
const params = PARAMS;
const seed = Number(process.argv[2] ?? 1);
let state = createInitialState(seed, params, { tutorial: false });
let n = 0;
const run = (type: string, payload: unknown) => { state = applyCommand(state, { id: `c${++n}`, type, payload } as Command, params).state; };
const days = Number(process.argv[3] ?? 180);
while (state.bank.runEnd === null && state.clock.day <= days) {
  if (state.staff.prompt) { if (process.argv[4] === 'hire' && state.staff.candidates.length) run('hire', { candidateId: state.staff.candidates[0].id }); else run('dismissHirePrompt', {}); }
  if (state.story && (state as any).story.firstReview && typeof (state as any).story.firstReview === 'object') {}
  for (const p of authorisationQueue(state)) run(p.signals.riskScore >= 60 ? 'declinePayment' : 'approvePayment', { paymentId: p.id });
  for (const c of disputesQueue(state)) { if (c.status !== 'open') continue; if (bestWinBps(c, params) >= params.work.fightFromBps && c.available.length) run('fightChargeback', { chargebackId: c.id, evidence: [...c.available] }); else run('acceptChargeback', { chargebackId: c.id }); }
  if (state.settlement.lastRunDay !== state.clock.day && minuteOfDay(state.clock, params.clock) >= params.work.settlementRunMinute) run('runSettlement', {});
  state = tick(state, 5000, params).state;
}
console.log('day', state.clock.day, 'runEnd', JSON.stringify(state.bank.runEnd)?.slice(0, 200));
const s = serialiseSave(state, { build: 'x', generation: 1 });
console.log('total', s.length);
const walk = (o: any, prefix: string, depth: number) => { for (const [k, v] of Object.entries(o)) { const len = JSON.stringify(v).length; if (len > 5000) { console.log(prefix + k, len, Array.isArray(v) ? `[${v.length}]` : ''); if (depth > 0 && v && typeof v === 'object' && !Array.isArray(v)) walk(v, prefix + k + '.', depth - 1); } } };
walk(state, '', 2);
console.log('merchants', state.merchants.length);
const kinds = new Map<string, [number, number]>();
for (const p of state.ledger.postings) { const k = p.memo.split(' ')[0] + ' ' + (p.memo.split(' ')[1] ?? ''); const v = kinds.get(k) ?? [0, 0]; v[0]++; v[1] += JSON.stringify(p).length; kinds.set(k, v); }
console.log([...kinds].sort((a, b) => b[1][1] - a[1][1]).slice(0, 15));
console.log(JSON.stringify(state.ledger.postings.slice(-6)));
console.log(JSON.stringify(state.settlement.batches.at(-1)).slice(0, 1500));
console.log(JSON.stringify(state.bank.assessments.at(-1)));
console.log(JSON.stringify(state.reserves.holds.at(-1)));
import { proto } from './proto.ts';
for (const opt of [{batches:false,holds:false,assess:false,split:false},{batches:true,holds:false,assess:false,split:false},{batches:true,holds:true,assess:true,split:false},{batches:false,holds:true,assess:true,split:false},{batches:true,holds:true,assess:true,split:true}]) {
const c = proto(state, 12, opt);
const s2 = serialiseSave(c, { build: 'x', generation: 1 });
console.log(JSON.stringify(opt), 'compacted', s2.length, 'postings', c.ledger.postings.length, 'payments', c.payments.items.length, 'batches', c.settlement.batches.length, 'holds', c.reserves.holds.length);
}
{ const c = proto(state, 12, {batches:true,holds:true,assess:true,split:false});
const H = state.clock.day - 13; const k = new Map<string, number>();
for (const p of c.ledger.postings) if (p.day <= H) { const m = p.memo.split(' ').slice(0, 2).join(' '); k.set(m, (k.get(m) ?? 0) + 1); }
console.log('protected old', [...k].sort((a,b)=>b[1]-a[1]).slice(0,10));
console.log('size', serialiseSave(c, { build: 'x', generation: 1 }).length);
walk(c, 'c.', 1);
console.log(JSON.stringify(c.settlement.batches.find(b=>b.day<H)));
}
