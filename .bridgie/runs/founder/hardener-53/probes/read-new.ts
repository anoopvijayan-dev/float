import { readFileSync } from 'node:fs';
const root = process.argv[2];
const { loadGame } = await import(`${root}/src/save/load.ts`);
const { createSaver } = await import(`${root}/src/save/slots.ts`);
const { BUILD_ID } = await import(`${root}/src/save/serialise.ts`);
const { tick } = await import(`${root}/src/sim/core.ts`);
const { PARAMS } = await import(`${root}/src/params/params.ts`);
const { trialBalance } = await import(`${root}/src/sim/ledger.ts`);
const { MemoryStorage } = await import(`${root}/tests/save/memory-storage.ts`);
const all = JSON.parse(readFileSync(process.argv[3], 'utf8'));
let ok = 0, appsLater = 0;
for (const o of all) {
  const st = new MemoryStorage(); for (const [k, v] of Object.entries(o.items)) st.items.set(k, v as string);
  const before = new Map(st.items);
  const l = loadGame(st);
  if (l.kind !== 'current' || l.migratedFrom !== 1) throw new Error(`seed ${o.seed}: ${l.kind} ${l.migratedFrom}`);
  if (st.writes.length) throw new Error('load wrote');
  const orig = JSON.parse(o.body); orig.stateVersion = 2;
  if (JSON.stringify(l.state) !== JSON.stringify(orig)) throw new Error(`seed ${o.seed}: migrated state differs`);
  const saver = createSaver(st, BUILD_ID, l.position);
  const later = tick(l.state, PARAMS.clock.realMsPerBusinessDay * 3, PARAMS).state;
  if (trialBalance(later.ledger) !== 0n) throw new Error('unbalanced');
  appsLater += later.onboarding?.applications.length ?? 0;
  saver.save(later);
  // the original's slot is untouched by the first save (it goes to the other slot)
  const cur = JSON.parse(before.get('float.founder.save.meta')!).current;
  if (st.items.get(`float.founder.save.${cur}`) !== before.get(`float.founder.save.${cur}`)) throw new Error('original overwritten');
  const again = loadGame(st); if (again.kind !== 'current' || again.migratedFrom !== null) throw new Error('reload after save');
  ok++;
}
console.log(`new ${BUILD_ID}: ${ok}/${all.length} format-1 saves migrated exactly, original kept until next save, played on 3 days; applications after: ${appsLater}`);
