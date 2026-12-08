import { writeFileSync } from 'node:fs';
const root = process.argv[2];
const { PARAMS } = await import(`${root}/src/params/params.ts`);
const { createInitialState } = await import(`${root}/src/sim/state.ts`);
const { tick } = await import(`${root}/src/sim/core.ts`);
const { createSaver } = await import(`${root}/src/save/slots.ts`);
const { BUILD_ID } = await import(`${root}/src/save/serialise.ts`);
const { MemoryStorage } = await import(`${root}/tests/save/memory-storage.ts`);
let a = 777 >>> 0; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const out = [];
for (let g = 0; g < Number(process.argv[3]); g++) {
  const seed = 1 + Math.floor(r() * 2 ** 30);
  let s = createInitialState(seed, PARAMS, { tutorial: r() < 0.5 });
  const days = Math.floor(r() * 10);
  for (let d = 0; d < days; d++) s = tick(s, Math.floor(PARAMS.clock.realMsPerBusinessDay * (0.5 + r())), PARAMS).state;
  const st = new MemoryStorage(); const saver = createSaver(st, BUILD_ID, null);
  for (let i = 0, n = 1 + Math.floor(r() * 2); i < n; i++) saver.save(s);
  out.push({ seed, body: JSON.stringify(s), items: Object.fromEntries(st.items) });
}
writeFileSync(process.argv[4], JSON.stringify(out)); console.log(`old ${BUILD_ID} wrote ${out.length}`);
