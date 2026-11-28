// R78: a production build carries no debug or cheat features. The debug module (seed override,
// time skip, state view) must be absent from every file the build writes, while a development
// build of the same source does carry it, which proves these markers would notice it.
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build as viteBuild } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildSite } from '../../scripts/build.ts';
import { DEBUG_GLOBAL } from '../../src/app/debug.ts';
import { DEFAULT_FLAGS } from '../../src/params/flags.ts';
import { createViteConfig } from '../../vite.config.ts';

// Strings only the debug module holds: its global, its console line and its URL parameter.
const MARKERS = [DEBUG_GLOBAL, 'float debug hooks', 'skipDays', "get('seed')", 'get("seed")'];
// Attributes only tests would read: the UI test contract drives the game by roles and labels.
const TEST_HOOKS = ['data-hud', 'dataset.hud', 'data-testid', 'dataset.testid'];

let tmp: string;

const filesUnder = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name));

const markersIn = (dir: string) => {
  const found: string[] = [];
  for (const file of filesUnder(dir)) {
    const text = readFileSync(file, 'utf8');
    for (const marker of [...MARKERS, ...TEST_HOOKS]) if (text.includes(marker)) found.push(`${file.slice(dir.length + 1)}: ${marker}`);
  }
  return found;
};

beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), 'float-nodebug-'));
});

afterAll(() => {
  rmSync(tmp, { recursive: true, force: true });
});

describe('production builds carry no debug hooks (R78)', () => {
  for (const launch of [false, true]) {
    it(`with the launch flag ${launch ? 'on' : 'off'}`, async () => {
      const docs = join(tmp, `docs-${launch}`);
      cpSync(resolve(import.meta.dirname, '../../docs'), docs, {
        recursive: true,
        filter: (src) => !/[\\/]docs[\\/](play|holding|assets)([\\/]|$)/.test(src),
      });
      const { gameDir } = await buildSite({ docsDir: docs, flags: { ...DEFAULT_FLAGS, launch }, logLevel: 'silent' });
      const scripts = filesUnder(gameDir).filter((f) => f.endsWith('.js'));
      expect(scripts.length).toBeGreaterThan(0);
      // One entry chunk: no lazily loaded debug chunk either. (Vitest sets NODE_ENV=test, which once
      // made import.meta.env.DEV true in this very build and emitted a debug chunk; main.ts tests MODE.)
      expect(scripts.map((f) => f.slice(gameDir.length + 1))).toEqual([expect.stringMatching(/^assets[\\/]index-[\w-]+\.js$/)]);
      expect(markersIn(docs)).toEqual([]);
    });
  }

  it('while a development build of the same source does carry them', async () => {
    const outDir = join(tmp, 'dev');
    const config = createViteConfig({ flags: DEFAULT_FLAGS, outDir, logLevel: 'silent' });
    await viteBuild({ ...config, mode: 'development' });
    const found = markersIn(outDir).map((f) => f.split(': ')[1]);
    expect(found).toEqual(expect.arrayContaining([DEBUG_GLOBAL, 'float debug hooks', 'skipDays']));
  });
});
