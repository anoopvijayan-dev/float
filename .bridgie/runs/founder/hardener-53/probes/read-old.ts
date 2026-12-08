// Runs against the PREVIOUS build (5074048): its own loadGame/createSaver over storage the new build wrote.
import { readFileSync } from 'node:fs';
const root = process.argv[2];
const { loadGame, saveKeysFor } = await import(`${root}/src/save/load.ts`);
const { createSaver } = await import(`${root}/src/save/slots.ts`);
const { BUILD_ID } = await import(`${root}/src/save/serialise.ts`);
const { createInitialState } = await import(`${root}/src/sim/state.ts`);
const { PARAMS } = await import(`${root}/src/params/params.ts`);
const { MemoryStorage } = await import(`${root}/tests/save/memory-storage.ts`);
const all = JSON.parse(readFileSync(process.argv[3], 'utf8'));
const kinds: Record<string, number> = {}; let touched = 0, sepWrites = 0;
for (const o of all) {
  const st = new MemoryStorage();
  for (const [k, v] of Object.entries(o.items)) st.items.set(k, v as string);
  const before = new Map(st.items);
  const loaded = loadGame(st);
  kinds[loaded.kind] = (kinds[loaded.kind] ?? 0) + 1;
  if (loaded.kind === 'newer') {
    const keys = saveKeysFor(loaded);
    const saver = createSaver(st, BUILD_ID, null, keys);
    if (!saver.save(createInitialState(o.seed + 1, PARAMS))) throw new Error('old build could not save separately');
    if (!st.writes.every((k: string) => Object.values(keys).includes(k))) throw new Error(`wrote outside separate keys: ${st.writes}`);
    sepWrites += st.writes.length;
  }
  for (const [k, v] of before) if (st.items.get(k) !== v) touched++;
}
console.log(`old build ${BUILD_ID}: ${all.length} storages; outcomes ${JSON.stringify(kinds)}; main keys changed ${touched}; separate-slot writes ${sepWrites}`);
if (kinds.newer !== all.length || touched !== 0) process.exit(1);
