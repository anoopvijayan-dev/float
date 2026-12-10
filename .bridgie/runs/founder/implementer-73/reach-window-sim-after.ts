import { PLACEMENTS, SPAWN, stationInView, GARAGE } from '/home/user/float/.bridgie/worktrees/founder/T29/src/view3d/stations.ts';
import { walk } from '/home/user/float/.bridgie/worktrees/founder/T29/src/view3d/camera.ts';
const at = (p) => stationInView(p, PLACEMENTS);
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
function go(pose, mv, stepf, want, max = 400) {
  for (let i = 0; i < max; i++) { if (at(pose) === want) return [pose, true]; pose = walk(pose, mv, (stepf() / 1.8) * 1000, GARAGE); }
  return [pose, at(pose) === want];
}
for (const [a, depth, b] of [[0.03, 0.5, 0.36], [0.03, 1.0, 0.36], [0.03, 1.5, 0.36], [0.03, 3, 0.36]]) {
  let fails = 0; const N = 1000;
  for (let k = 0; k < N; k++) {
    let p = walk(SPAWN, { forward: 1, strafe: 0 }, ((a * rnd()) / 1.8) * 1000, GARAGE); let ok;
    const sa = () => a * (0.2 + 0.8 * rnd()); const sb = () => b * (0.1 + 0.9 * rnd());
    [p] = go(p, { forward: 1, strafe: 0 }, sa, 'authorisation');
    [p] = go(p, { forward: -1, strafe: 0 }, sa, null);
    [p] = go(p, { forward: 1, strafe: 0 }, sa, 'authorisation');
    p = walk(p, { forward: 1, strafe: 0 }, ((depth + rnd() * 0.9) / 1.8) * 1000, GARAGE);
    if (at(p) !== 'authorisation') { fails++; continue; }
    [p, ok] = go(p, { forward: 0, strafe: 1 }, sb, 'disputes'); if (!ok) { fails++; continue; }
    [p, ok] = go(p, { forward: 0, strafe: -1 }, sb, 'authorisation'); if (!ok) fails++;
  }
  console.log(`in/out ${a}, depth >=${depth}, strafe <=${b}: ${fails}/${N}`);
}
