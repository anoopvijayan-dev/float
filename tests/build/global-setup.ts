// Builds the site twice into .e2e-site/: off/ (launch flag off) and on/ (launch flag on),
// each starting from a copy of the real docs/ folder.
import { cpSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildSite } from '../../scripts/build.ts';
import { DEFAULT_FLAGS } from '../../src/params/flags.ts';

export const SITE_DIR = resolve(import.meta.dirname, '../../.e2e-site');

export default async function globalSetup(): Promise<void> {
  rmSync(SITE_DIR, { recursive: true, force: true });
  for (const [name, launch] of [['off', false], ['on', true]] as const) {
    const docs = join(SITE_DIR, name);
    cpSync(resolve(import.meta.dirname, '../../docs'), docs, {
      recursive: true,
      filter: (src) => !/[\\/]docs[\\/](play|holding|assets)([\\/]|$)/.test(src),
    });
    const { gameDir } = await buildSite({ docsDir: docs, flags: { ...DEFAULT_FLAGS, launch }, logLevel: 'silent' });
    // A same-origin script (allowed by script-src) that tries eval, to prove the CSP forbids eval.
    // It lives only in the test copy of the site, never in docs/.
    writeFileSync(
      join(gameDir, 'eval-probe.js'),
      "try { eval('1'); window.__evalRan = true; } catch { window.__evalBlocked = true; }\n",
    );
  }
}
