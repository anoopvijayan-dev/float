// R70 after a rollback: this build (T29) saves twice into the main slots; the previous build
// (5074048, extracted to ../old) then loads that storage, as a player opening the reverted site would.
import { PARAMS } from '../../../../worktrees/founder/T29/src/params/params.ts';
import { BUILD_ID } from '../../../../worktrees/founder/T29/src/save/serialise.ts';
import { createSaver } from '../../../../worktrees/founder/T29/src/save/slots.ts';
import { tick } from '../../../../worktrees/founder/T29/src/sim/core.ts';
import { createInitialState } from '../../../../worktrees/founder/T29/src/sim/state.ts';
import { loadGame as oldLoad } from '../old/src/save/load.ts';
import { readSave as oldRead } from '../old/src/save/serialise.ts';
import { createSaver as oldSaver } from '../old/src/save/slots.ts';
import { createInitialState as oldNew } from '../old/src/sim/state.ts';
import { PARAMS as OLD_PARAMS } from '../old/src/params/params.ts';

const items = new Map<string, string>();
const writes: string[] = [];
const storage = { getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => { writes.push(k); items.set(k, v); } };
const s = tick(createInitialState(5, PARAMS), PARAMS.clock.realMsPerBusinessDay + 5_000, PARAMS).state;
const saver = createSaver(storage, BUILD_ID, null);
saver.save(s); saver.save(s);
const before = new Map(items);
writes.length = 0;
console.log('old readSave:', (() => { const r = oldRead(items.get('float.founder.save.a') ?? null); return r.ok ? 'ok' : r.reason; })());
const loaded = oldLoad(storage);
console.log('old loadGame kind:', loaded.kind, 'version:', (loaded as { version?: unknown }).version, 'keys:', JSON.stringify((loaded as { keys?: unknown }).keys));
if (loaded.kind === 'newer') {
  const o = oldSaver(storage, 'old', null, loaded.keys);
  console.log('old new game saved:', o.save(oldNew(1, OLD_PARAMS)));
}
console.log('writes by old build:', JSON.stringify(writes));
console.log('main slots untouched:', ['float.founder.save.a', 'float.founder.save.b', 'float.founder.save.meta'].every((k) => items.get(k) === before.get(k)));
