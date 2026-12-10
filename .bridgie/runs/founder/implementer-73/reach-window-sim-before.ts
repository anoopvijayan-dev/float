import { PLACEMENTS, SPAWN, stationInView, GARAGE } from '/home/user/float/.bridgie/worktrees/founder/T29/src/view3d/stations.ts';
import { walk } from '/home/user/float/.bridgie/worktrees/founder/T29/src/view3d/camera.ts';
const at = (p) => stationInView(p, PLACEMENTS);
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
function go(pose, mv, stepf, want, max = 400) {
  for (let i = 0; i < max; i++) { if (at(pose) === want) return [pose, true]; pose = walk(pose, mv, (stepf() / 1.8) * 1000, GARAGE); }
  return [pose, at(pose) === want];
}
for (const [a, slip, half] of [[0.03, 0.1, 1], [0.03, 0.3, 1], [0.03, 1, 1], [0.03, 0.1, 0.5], [0.03, 1, 0.5], [0.09, 1, 1]]) {
  let fails = 0; const N = 400;
  for (let k = 0; k < N; k++) {
    let p = walk(SPAWN, { forward: 1, strafe: 0 }, ((a * rnd()) / 1.8) * 1000, GARAGE); let ok;
    const sa = () => a * half; const sb = () => 0.18 * half * (rnd() < slip ? 2 : 1);
    [p] = go(p, { forward: 1, strafe: 0 }, sa, 'authorisation');
    [p] = go(p, { forward: -1, strafe: 0 }, sa, null);
    [p] = go(p, { forward: 1, strafe: 0 }, sa, 'authorisation');
    [p, ok] = go(p, { forward: 0, strafe: 1 }, sb, 'disputes'); if (!ok) { fails++; continue; }
    [p, ok] = go(p, { forward: 0, strafe: -1 }, sb, 'authorisation'); if (!ok) fails++;
  }
  console.log(`in/out ${a}, slip ${slip}, strength ${half}: ${fails}/${N}`);
}
