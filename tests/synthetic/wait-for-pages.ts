// Waits until GitHub Pages serves this checkout's docs/ (the deploy just pushed), so the synthetic
// check that follows meets the new build and not the one before it (R82). It compares the live root
// page, and the preview page when there is one, with the files in docs/, asking past the CDN's cache.
//   node tests/synthetic/wait-for-pages.ts   (FLOAT_SITE_URL overrides the site; FLOAT_WAIT_S the wait, default 900)
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { GAME_URL } from '../../src/ui/share.ts';

const docs = resolve(import.meta.dirname, '../../docs');
const site = process.env.FLOAT_SITE_URL || GAME_URL;
const pages = ['', 'play/'].filter((p) => existsSync(resolve(docs, p, 'index.html')));
const deadline = Date.now() + Number(process.env.FLOAT_WAIT_S ?? 900) * 1000;

async function served(path: string): Promise<boolean> {
  const want = readFileSync(resolve(docs, path, 'index.html'), 'utf8');
  try {
    const res = await fetch(`${new URL(path, site).href}?deploy=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(30_000) });
    return res.ok && (await res.text()) === want;
  } catch {
    return false;
  }
}

for (;;) {
  const results = await Promise.all(pages.map(served));
  console.log(pages.map((p, i) => `/${p}: ${results[i] ? 'live' : 'not yet'}`).join(', '));
  if (results.every(Boolean)) break;
  if (Date.now() > deadline) {
    console.error(`GitHub Pages did not serve this build within the wait at ${site}`);
    process.exit(1);
  }
  await new Promise((r) => setTimeout(r, 15_000));
}
