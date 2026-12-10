import { PARAMS } from '/home/user/float/.bridgie/worktrees/founder/T27/src/params/params.ts';
import { serialiseSave } from '/home/user/float/.bridgie/worktrees/founder/T27/src/save/serialise.ts';
import { compactState } from '/home/user/float/.bridgie/worktrees/founder/T27/src/save/compact.ts';
import { playUntil } from '/home/user/float/.bridgie/worktrees/founder/T27/tests/save/compact.play.ts';
import { steady } from '/home/user/float/.bridgie/worktrees/founder/T27/tests/sim/steady.ts';
const params = { ...steady(PARAMS), money: { ...PARAMS.money, startingCashPence: 50_000_000 } };
for (const seed of process.argv.slice(3).map(Number)) {
  const s = playUntil(seed, params, 181, { hire: true, rules: process.argv[2] === 'rules' });
  const raw = serialiseSave(s, { build: 'x', generation: 1 }, params);
  const c = compactState(s, params);
  console.log(seed, 'day', s.clock.day, s.bank.runEnd?.cause ?? '-', 'staff', s.staff.members.length, 'decisions', s.work.decisions.length, JSON.stringify(c.work).length, 'saved', Buffer.byteLength(raw));
}
{
const s = playUntil(4, params, 181, { hire: true });
const c = compactState(s, params);
const walk = (o: any, prefix: string, depth: number) => { for (const [k, v] of Object.entries(o)) { const len = JSON.stringify(v).length; if (len > 8000) { console.log(prefix + k, len, Array.isArray(v) ? `[${v.length}]` : ''); if (depth > 0 && v && typeof v === 'object' && !Array.isArray(v)) walk(v, prefix + k + '.', depth - 1); } } };
walk(c, '', 2);
console.log(JSON.stringify(c.work.decisions.at(-1)));
console.log(JSON.stringify(c.incidents.items.at(-1)).slice(0, 600));
console.log(c.payments.items.length, c.merchants.length);
}
