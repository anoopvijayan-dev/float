// Probe: pairs of writers, second 400 ms later, as compact.twowriters.test.ts; reports generation collisions.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const W = join(import.meta.dirname, 'writer.ts');
const run = (args, d) => new Promise((res, rej) => setTimeout(() => { const c = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', W, ...args], { stdio: ['ignore', 'ignore', 'inherit'] }); c.on('exit', (x) => (x === 0 ? res() : rej(new Error('exit ' + x)))); }, d));
const N = Number(process.argv[2] ?? 10);
let bad = 0, coll = 0;
for (let i = 0; i < N; i++) {
  const root = mkdtempSync(join(tmpdir(), 'probe-2w-')); const st = join(root, 'store');
  await run([st, '4', '0', '30', join(root, 's.json')], 0);
  await Promise.all([run([st, '4', '1', '75', join(root, 'a.json')], 0), run([st, '4', '1', '90', join(root, 'b.json')], 400)]);
  const a = JSON.parse(readFileSync(join(root, 'a.json'))), b = JSON.parse(readFileSync(join(root, 'b.json')));
  const ga = new Set(a.log.map((l) => l.gen)); const shared = b.log.map((l) => l.gen).filter((g) => ga.has(g));
  const bothSaving = a.log.at(-1).status === 'saving' && b.log.at(-1).status === 'saving';
  if (shared.length) coll++;
  if (bothSaving) bad++;
  console.log(`run ${i}: a end ${a.log.at(-1).status} gen ${a.log.at(-1).gen}; b first claim gen ${b.log[0].gen} end ${b.log.at(-1).status}; generations written by both: [${shared.join(',')}]${bothSaving ? '  <-- both still saving' : ''}`);
  rmSync(root, { recursive: true, force: true });
}
console.log(`pairs ${N}: with a shared generation ${coll}; both ended saving ${bad}`);
