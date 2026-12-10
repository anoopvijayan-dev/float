import { PARAMS } from '/home/user/float/.bridgie/worktrees/founder/T27/src/params/params.ts';
import { compactState } from '/home/user/float/.bridgie/worktrees/founder/T27/src/save/compact.ts';
import { playUntil } from '/home/user/float/.bridgie/worktrees/founder/T27/tests/save/compact.play.ts';
const s = playUntil(Number(process.argv[2]), PARAMS, 181, { hire: false });
const c = compactState(s, PARAMS);
const walk = (o: any, prefix: string, depth: number) => { for (const [k, v] of Object.entries(o)) { const len = JSON.stringify(v).length; if (len > 4000) { console.log(prefix + k, len, Array.isArray(v) ? `[${v.length}]` : ''); if (depth > 0 && v && typeof v === 'object' && !Array.isArray(v)) walk(v, prefix + k + '.', depth - 1); } } };
walk(c, '', 2);
const H = c.clock.day - 13; const k = new Map<string, [number, number]>();
for (const p of c.ledger.postings) { const m = (p.day <= H ? 'old ' : 'new ') + p.memo.split(' ').slice(0, 2).join(' ').replace(/\d+/g, 'N'); const v = k.get(m) ?? [0, 0]; v[0]++; v[1] += JSON.stringify(p).length; k.set(m, v); }
console.log([...k].sort((a,b)=>b[1][1]-a[1][1]).slice(0,12));
console.log(JSON.stringify(c.ledger.postings.find(p=>p.memo.startsWith('Day 50 totals for'))));
console.log(c.payments.items.length, c.payments.items.filter(p=>p.decision && p.decision.day<=H).length, c.settlement.batches.length, c.reserves.holds.length, c.reserves.holds.filter(h=>h.releasedDay===null).length);
