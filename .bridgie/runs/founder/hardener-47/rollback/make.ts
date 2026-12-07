import { writeFileSync } from 'node:fs';
import { PARAMS } from '/home/user/float/.bridgie/worktrees/founder/T27/src/params/params.ts';
import { serialiseSave } from '/home/user/float/.bridgie/worktrees/founder/T27/src/save/serialise.ts';
import { balances } from '/home/user/float/.bridgie/worktrees/founder/T27/src/sim/ledger.ts';
import { longRunner } from '/home/user/float/.bridgie/worktrees/founder/T27/tests/save/compact.play.ts';
const out: Record<string, unknown> = {};
for (const seed of [1, 4, 9]) for (const day of [40, 120, 181]) {
  const s = longRunner(seed, PARAMS, { hire: false }).until(day);
  out[`${seed}-${day}`] = { raw: serialiseSave(s, { build: 'b', generation: 1 }), balances: Object.fromEntries(balances(s.ledger)) };
}
writeFileSync(process.argv[2], JSON.stringify(out));
