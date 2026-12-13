// Builds the site twice into .e2e-site/: off/ (launch flag off) and on/ (launch flag on),
// each starting from a copy of the real docs/ folder as it stands before launch (committed-docs.ts),
// so the e2e tests run the same after the launch commit as before it.
import { rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { copyPreLaunchDocs } from './committed-docs.ts';
import { buildSite } from '../../scripts/build.ts';
import { DEFAULT_FLAGS } from '../../src/params/flags.ts';

export const SITE_DIR = resolve(import.meta.dirname, '../../.e2e-site');

export default async function globalSetup(): Promise<void> {
  rmSync(SITE_DIR, { recursive: true, force: true });
  for (const [name, launch] of [['off', false], ['on', true]] as const) {
    const docs = join(SITE_DIR, name);
    copyPreLaunchDocs(docs);
    const { gameDir } = await buildSite({ docsDir: docs, flags: { ...DEFAULT_FLAGS, launch }, logLevel: 'silent' });
    // A same-origin script (allowed by script-src) that tries eval, to prove the CSP forbids eval.
    // It lives only in the test copy of the site, never in docs/.
    writeFileSync(
      join(gameDir, 'eval-probe.js'),
      "try { eval('1'); window.__evalRan = true; } catch { window.__evalBlocked = true; }\n",
    );
  }
}
