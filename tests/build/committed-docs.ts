// The committed docs/ as the build tests need it, before or after the launch commit (R80). Before
// launch the holding page is at the root; after it, the game is at the root and the holding page is
// kept at docs/holding/ for rollback. Tests that build a pre-launch site from the committed files
// start from the holding page either way, so a Deploy after launch, and the revert that rolls a
// launch back, run the same checks as before it.
import { copyFileSync, cpSync, existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { GAME_MARKER } from '../../scripts/csp.ts';

export const REAL_DOCS = resolve(import.meta.dirname, '../../docs');

/** Whether the committed docs/ was built with the launch flag on: the game serves the root. */
export const DOCS_LAUNCHED = readFileSync(join(REAL_DOCS, 'index.html'), 'utf8').includes(GAME_MARKER);

/** The folder of the committed holding page and its stylesheet: the root before launch, holding/ after. */
export const HOLDING_SOURCE = DOCS_LAUNCHED ? join(REAL_DOCS, 'holding') : REAL_DOCS;

const BUILT = ['play', 'holding', 'assets'];

/**
 * Copies the committed docs/ to `dest` as it stands before launch: the holding page and its
 * stylesheet at the root, and none of the built game (play/, holding/, assets/, plus `skip`).
 */
export function copyPreLaunchDocs(dest: string, skip: readonly string[] = []): void {
  const leave = new Set([...BUILT, ...skip]);
  cpSync(REAL_DOCS, dest, {
    recursive: true,
    filter: (src) => {
      const top = src.slice(REAL_DOCS.length + 1).split(/[\\/]/)[0];
      return !leave.has(top);
    },
  });
  if (DOCS_LAUNCHED) {
    copyFileSync(join(HOLDING_SOURCE, 'index.html'), join(dest, 'index.html'));
    if (existsSync(join(HOLDING_SOURCE, 'holding.css'))) copyFileSync(join(HOLDING_SOURCE, 'holding.css'), join(dest, 'holding.css'));
  }
}
