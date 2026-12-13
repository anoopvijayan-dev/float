// A writer process for compact.twowriters.test.ts: plays a long seeded game and saves it, compacted,
// through the tab saver into a file-backed store that another process writes at the same time.
// Usage: node compact.writer.ts <dir> <seed> <fromSave 0|1> <untilDay> <out.json>
import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { PARAMS } from '/home/user/float/.bridgie/worktrees/founder/T35/src/params/params.ts';
import { loadGame } from '/home/user/float/.bridgie/worktrees/founder/T35/src/save/load.ts';
import { BUILD_ID } from '/home/user/float/.bridgie/worktrees/founder/T35/src/save/serialise.ts';
import { createSaver, currentPosition } from '/home/user/float/.bridgie/worktrees/founder/T35/src/save/slots.ts';
import type { SaveStorage } from '/home/user/float/.bridgie/worktrees/founder/T35/src/save/storage.ts';
import { createTabSaver } from '/home/user/float/.bridgie/worktrees/founder/T35/src/save/tabs.ts';
import { balances } from '/home/user/float/.bridgie/worktrees/founder/T35/src/sim/ledger.ts';
import { longRunner } from '/home/user/float/.bridgie/worktrees/founder/T35/tests/save/compact.play.ts';

const [dir, seedText, fromSave, untilText, out] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
// Each key is a file, replaced whole by a rename, as localStorage replaces one key's value whole.
const file = (key: string) => join(dir, encodeURIComponent(key));
const storage: SaveStorage = {
  getItem: (key) => (existsSync(file(key)) ? readFileSync(file(key), 'utf8') : null),
  setItem: (key, value) => {
    const tmp = `${file(key)}.${process.pid}.tmp`;
    writeFileSync(tmp, value);
    renameSync(tmp, file(key));
  },
};
const seed = Number(seedText);
let start: import("../../src/sim/state.ts").GameState | undefined;
if (fromSave === '1') {
  const loaded = loadGame(storage);
  if (loaded.kind !== 'current' && loaded.kind !== 'backup') throw new Error(`nothing to continue: ${loaded.kind}`);
  start = loaded.state;
}
const runner = longRunner(seed, PARAMS, { hire: false }, start);
const saver = createSaver(storage, BUILD_ID, currentPosition(storage));
const tab = createTabSaver(storage, saver);
// `at` is when a save starts, `done` when it has returned (a claim has then been written).
const log: { day: number; saved: boolean; status: string; at: number; done: number }[] = [];
let claimed = false;
for (let day = runner.state.clock.day + 1; day <= Number(untilText); day++) {
  const s = runner.until(day);
  const at = Date.now();
  const saved = claimed ? tab.save(s) : tab.claim(s);
  claimed = true;
  log.push({ day: s.clock.day, saved, status: tab.status, gen: saver.last?.generation ?? 0, at, done: Date.now() });
}
writeFileSync(out, JSON.stringify({ log, day: runner.state.clock.day, balances: Object.fromEntries(balances(runner.state.ledger)) }));
