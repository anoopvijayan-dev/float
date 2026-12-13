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

// The build record (R64) publishes the requirements and test results as text, and they name these
// markers in prose; it carries no script at all, which is checked instead.
const RECORD = /^record[\\/]/;

const markersIn = (dir: string) => {
  const found: string[] = [];
  for (const file of filesUnder(dir).filter((f) => !RECORD.test(f.slice(dir.length + 1)))) {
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
      // One entry chunk and the 3D world's chunks, which the title screen does not wait for (R3): no
      // lazily loaded debug chunk. (Vitest sets NODE_ENV=test, which once made import.meta.env.DEV
      // true in this very build and emitted a debug chunk; main.ts tests MODE.)
      const names = scripts.map((f) => f.slice(gameDir.length + 1)).sort();
      expect(names.filter((f) => /^assets[\\/]index-[\w-]+\.js$/.test(f))).toHaveLength(1);
      expect(names.filter((f) => !/^assets[\\/](index|scene|board)-[\w-]+\.js$/.test(f))).toEqual([]);
      expect(markersIn(docs)).toEqual([]);
      const record = filesUnder(join(docs, 'record')).map((f) => f.slice(docs.length + 1));
      expect(record.sort()).toEqual([join('record', 'icon.svg'), join('record', 'index.html'), join('record', 'record.css')]);
      expect(readFileSync(join(docs, 'record', 'index.html'), 'utf8')).not.toMatch(/<script/i);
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
