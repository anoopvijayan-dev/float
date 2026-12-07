import { PARAMS } from '/home/user/float/.bridgie/worktrees/founder/T27/src/params/params.ts';
import { serialiseSave } from '/home/user/float/.bridgie/worktrees/founder/T27/src/save/serialise.ts';
import { playUntil } from '/home/user/float/.bridgie/worktrees/founder/T27/tests/save/compact.play.ts';
for (const seed of process.argv.slice(2).map(Number)) {
  const s = playUntil(seed, PARAMS, 181, { hire: true, rules: true });
  const raw = serialiseSave(s, { build: 'x', generation: 1 });
  console.log(seed, 'day', s.clock.day, s.bank.runEnd?.cause ?? '-', 'staff', s.staff.members.map(m=>m.role).join(), 'decisions', s.work.decisions.length, 'merchants', s.merchants.map(m=>m.status).join(), 'full', JSON.stringify(s).length, 'saved', Buffer.byteLength(raw));
}
