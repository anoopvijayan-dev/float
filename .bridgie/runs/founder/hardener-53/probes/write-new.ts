// Runs against the NEW build: plays seeded games with onboarding activity and writes saves through the real saver.
import { writeFileSync } from 'node:fs';
const root = process.argv[2];
const { PARAMS } = await import(`${root}/src/params/params.ts`);
const { createInitialState } = await import(`${root}/src/sim/state.ts`);
const { tick, applyCommand } = await import(`${root}/src/sim/core.ts`);
const { createSaver } = await import(`${root}/src/save/slots.ts`);
const { BUILD_ID } = await import(`${root}/src/save/serialise.ts`);
const { pendingApplications } = await import(`${root}/src/sim/onboarding.ts`);
const { MemoryStorage } = await import(`${root}/tests/save/memory-storage.ts`);
const SEED = 20261208; const N = Number(process.argv[3] ?? 200);
let a = SEED >>> 0; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const out = [];
let id = 0;
for (let g = 0; g < N; g++) {
  const seed = 1 + Math.floor(r() * 2 ** 30);
  const days = Math.floor(r() * 12);
  let s = createInitialState(seed, PARAMS, { tutorial: r() < 0.5, onboarding: r() < 0.85 });
  for (let d = 0; d < days; d++) {
    for (const ap of pendingApplications(s)) if (r() < 0.5) s = applyCommand(s, { id: `p${++id}`, type: r() < 0.6 ? 'approveApplication' : 'declineApplication', payload: r() < 0.6 ? { applicationId: ap.id, reserve: PARAMS.reserves.choices[Math.floor(r()*PARAMS.reserves.choices.length)] } : { applicationId: ap.id } }, PARAMS).state;
    s = tick(s, PARAMS.clock.realMsPerBusinessDay, PARAMS).state;
  }
  const st = new MemoryStorage();
  const saver = createSaver(st, BUILD_ID, null);
  const saves = 1 + Math.floor(r() * 3);
  for (let i = 0; i < saves; i++) if (!saver.save(s)) throw new Error('save failed');
  out.push({ seed, day: s.clock.day, apps: s.onboarding?.applications.length ?? 0, items: Object.fromEntries(st.items) });
}
writeFileSync(process.argv[4], JSON.stringify(out));
console.log(`wrote ${out.length} storages with build ${BUILD_ID}; apps total ${out.reduce((x, o) => x + o.apps, 0)}`);
