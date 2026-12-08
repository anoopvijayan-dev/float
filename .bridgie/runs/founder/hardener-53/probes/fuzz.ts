const root = process.argv[2];
const { PARAMS } = await import(`${root}/src/params/params.ts`);
const { createInitialState } = await import(`${root}/src/sim/state.ts`);
const { tick, applyCommand } = await import(`${root}/src/sim/core.ts`);
const { gameStateSchema } = await import(`${root}/src/save/schema/state.ts`);
const { pendingApplications } = await import(`${root}/src/sim/onboarding.ts`);
let a = 424242; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (xs) => xs[Math.floor(r() * xs.length)];
const base = tick(tick(tick(createInitialState(5, PARAMS), PARAMS.clock.realMsPerBusinessDay, PARAMS).state, PARAMS.clock.realMsPerBusinessDay, PARAMS).state, PARAMS.clock.realMsPerBusinessDay, PARAMS).state;
const app = pendingApplications(base)[0].id;
const junk = () => pick([undefined, null, 0, -1, 1e308, NaN, '', 'app-1', app, 'app-999', 'x'.repeat(5000), '__proto__', {}, [], [app], { toString: () => app }, true, { kind: 'rolling', bps: 500 }, { kind: 'fixed', targetPence: -5 }, { kind: 'rolling', bps: 500, extra: 1 }, { kind: 'none' }, ...PARAMS.reserves.choices]);
let rejected = 0, applied = 0, threw = 0, badMerchant = 0;
for (let i = 0; i < 3000; i++) {
  const type = pick(['approveApplication', 'declineApplication']);
  const payload = r() < 0.2 ? junk() : Object.fromEntries([['applicationId', junk()], ['reserve', junk()], ...(r() < 0.2 ? [[pick(['extra', '__proto__', 'constructor']), junk()]] : [])].filter(() => r() < 0.85));
  try {
    const out = applyCommand(base, { id: `f${i}`, type, payload }, PARAMS);
    if (out.events.some((e) => e.type === 'commandRejected')) { rejected++; if (out.state.merchants.length !== base.merchants.length) badMerchant++; }
    else { applied++; if (gameStateSchema.check(JSON.parse(JSON.stringify(out.state)), 'state') !== null) badMerchant++; }
  } catch (e) { threw++; console.log('THREW', type, JSON.stringify(payload)?.slice(0, 100), String(e).slice(0, 100)); }
}
console.log(`fuzz seed 424242: 3000 commands, applied ${applied}, rejected ${rejected}, threw ${threw}, bad-state ${badMerchant}`);
// schema mutations on onboarding
const body = JSON.parse(JSON.stringify(base)); let accepted = 0, refused = 0, sthrew = 0;
const leaves = []; const walk = (o, p) => { for (const k of Object.keys(o)) { const v = o[k]; leaves.push([...p, k]); if (v && typeof v === 'object') walk(v, [...p, k]); } }; walk(body.onboarding, ['onboarding']);
for (let i = 0; i < 2000; i++) {
  const c = JSON.parse(JSON.stringify(body)); const path = pick(leaves); let o = c; for (const k of path.slice(0, -1)) o = o[k];
  const last = path[path.length - 1]; const before = JSON.stringify(o[last]);
  const op = Math.floor(r() * 3); if (op === 0) delete o[last]; else if (op === 1) o[last] = junk(); else o[pick(['zz', '__proto__x', 'extra'])] = 1;
  try { const res = gameStateSchema.check(c, 'state'); if (res === null) { accepted++; if (op === 2) console.log('ACCEPTED unknown key at', path.join('.')); } else refused++; } catch (e) { sthrew++; console.log('SCHEMA THREW', path.join('.'), String(e)); }
}
console.log(`schema mutations: 2000, accepted ${accepted}, refused ${refused}, threw ${sthrew}`);
