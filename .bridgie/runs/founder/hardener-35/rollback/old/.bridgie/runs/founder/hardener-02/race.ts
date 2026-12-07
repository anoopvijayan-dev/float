import { buildSite } from '/home/user/float/.bridgie/worktrees/founder/T01/scripts/build.ts';
import { DEFAULT_FLAGS } from '/home/user/float/.bridgie/worktrees/founder/T01/src/params/flags.ts';
const [docs, launch] = [process.argv[2], process.argv[3] === 'on'];
try { await buildSite({ docsDir: docs, flags: { ...DEFAULT_FLAGS, launch }, logLevel: 'silent' }); console.log('ok', launch); }
catch (e) { console.log('fail', launch, String(e).slice(0, 60)); }
