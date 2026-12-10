// Diagnoses the probe failure: seed 7493, approving every payment, saved on day 28 at +113651 ms.
const wt = process.argv[2];
const { PARAMS } = await import(`${wt}/src/params/params.ts`);
const { compactState } = await import(`${wt}/src/save/compact.ts`);
const { readSave, serialiseSave } = await import(`${wt}/src/save/serialise.ts`);
const { tick } = await import(`${wt}/src/sim/core.ts`);
const { longRunner } = await import(`${wt}/tests/save/compact.play.ts`);
const style = { hire: false, approveAll: true };
const seed = Number(process.argv[3] ?? 7493), day = Number(process.argv[4] ?? 28), ms = Number(process.argv[5] ?? 113651), extra = Number(process.argv[6] ?? 1);
const r = longRunner(seed, PARAMS, style);
let s = r.until(day);
s = tick(s, ms, PARAMS).state;
r.state = s;
const read = readSave(serialiseSave(s, { build: 'b', generation: 1 }));
if (!read.ok) throw new Error(read.reason);
const cont = longRunner(seed, PARAMS, style, read.state);
for (const e of [1, 2, 3, extra]) {
  cont.until(s.clock.day + e);
  const whole = r.until(s.clock.day + e);
  const a = compactState(cont.state, PARAMS) as any, b = compactState(whole, PARAMS) as any;
  const diffs: string[] = [];
  const walk = (x: any, y: any, path: string) => {
    if (diffs.length > 12) return;
    if (JSON.stringify(x) === JSON.stringify(y)) return;
    if (typeof x !== 'object' || x === null || typeof y !== 'object' || y === null) return void diffs.push(`${path}: ${JSON.stringify(x)?.slice(0, 300)} vs ${JSON.stringify(y)?.slice(0, 300)}`);
    if (Array.isArray(x) && Array.isArray(y) && x.length !== y.length) {
      const ys = new Set(y.map((v: any) => JSON.stringify(v)));
      const xs = new Set(x.map((v: any) => JSON.stringify(v)));
      diffs.push(`${path}: length ${x.length} vs ${y.length}; only continued: ${x.filter((v: any) => !ys.has(JSON.stringify(v))).map((v: any) => JSON.stringify(v).slice(0, 400)).join(' | ')}; only whole: ${y.filter((v: any) => !xs.has(JSON.stringify(v))).map((v: any) => JSON.stringify(v).slice(0, 400)).join(' | ')}`);
      return;
    }
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], `${path}.${k}`);
  };
  walk(a, b, 'state');
  console.log(`day ${s.clock.day}+${e} (clock ${cont.state.clock.day}):`, diffs.length === 0 ? 'same' : diffs.join('\n  '));
}
