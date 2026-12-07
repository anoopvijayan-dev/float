import { PARAMS } from '/home/user/float/.bridgie/worktrees/founder/T27/src/params/params.ts';
import { compactState } from '/home/user/float/.bridgie/worktrees/founder/T27/src/save/compact.ts';
import { playUntil } from '/home/user/float/.bridgie/worktrees/founder/T27/tests/save/compact.play.ts';
import { steady } from '/home/user/float/.bridgie/worktrees/founder/T27/tests/sim/steady.ts';
const params = { ...steady(PARAMS), money: { ...PARAMS.money, startingCashPence: 50_000_000 } };
const s = playUntil(Number(process.argv[2]), params, 181, { hire: true, rules: true });
const c = compactState(s, params);
const sizes = Object.entries(c).map(([k, v]) => [k, JSON.stringify(v).length] as const).sort((a, b) => b[1] - a[1]);
console.log(sizes.slice(0, 12));
console.log('incidents', c.incidents.items.length, c.incidents.items.map(i => i.costs.length + ':' + i.status + ':' + i.mistake));
console.log(JSON.stringify(c.work.rules));
const H = c.clock.day - 13; const k = new Map<string, [number, number]>();
for (const p of c.ledger.postings) { const m = (p.day <= H ? 'old ' : 'new ') + p.memo.split(' ').slice(0, 2).join(' ').replace(/\d+/g, 'N'); const v = k.get(m) ?? [0, 0]; v[0]++; v[1] += JSON.stringify(p).length; k.set(m, v); }
console.log([...k].sort((a,b)=>b[1][1]-a[1][1]).slice(0,8));
