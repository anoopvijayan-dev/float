import { PARAMS } from '/home/user/float/.bridgie/worktrees/founder/T27/src/params/params.ts';
import { serialiseSave, readSave } from '/home/user/float/.bridgie/worktrees/founder/T27/src/save/serialise.ts';
import { playUntil } from '/home/user/float/.bridgie/worktrees/founder/T27/tests/save/compact.play.ts';
for (const seed of process.argv.slice(3).map(Number)) {
  const t = Date.now();
  const s = playUntil(seed, PARAMS, 181, { hire: process.argv[2] === 'hire' });
  const raw = serialiseSave(s, { build: 'x', generation: 1 });
  const full = JSON.stringify(s).length;
  const back = readSave(raw);
  console.log(seed, 'day', s.clock.day, 'end', s.bank.runEnd?.cause ?? '-', 'merchants', s.merchants.map(m=>m.status).join(','), 'full', full, 'saved', Buffer.byteLength(raw), 'ok', back.ok, (back as any).reason ?? '', Date.now() - t, 'ms');
}
