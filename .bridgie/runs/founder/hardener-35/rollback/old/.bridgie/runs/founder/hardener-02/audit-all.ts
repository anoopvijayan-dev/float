import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { auditHtml } from '/home/user/float/.bridgie/worktrees/founder/T01/scripts/build.ts';
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : []; });
for (const p of walk(process.argv[2])) console.log(p, JSON.stringify(auditHtml(readFileSync(p, 'utf8'))));
