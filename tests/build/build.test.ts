import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CSP, auditHtml, buildSite } from '../../scripts/build.ts';
import { DEFAULT_FLAGS } from '../../src/params/flags.ts';

const REAL_DOCS = resolve(import.meta.dirname, '../../docs');
// The holding page as it was before the build first moved it under the CSP (commit 4192ac3).
const HOLDING_ORIGINAL = readFileSync(resolve(import.meta.dirname, 'fixtures/holding-original.html'), 'utf8');
const ORIGINAL_CSS = /<style>([\s\S]*?)<\/style>/.exec(HOLDING_ORIGINAL)![1];
const HOLDING_HEADLINE = 'Start a payments company in a garage.';
const GAME_MARKER = '<meta name="generator" content="float-game">';

const off = { ...DEFAULT_FLAGS, launch: false };
const on = { ...DEFAULT_FLAGS, launch: true };

let docs: string;

beforeEach(() => {
  docs = join(mkdtempSync(join(tmpdir(), 'float-build-')), 'docs');
  cpSync(REAL_DOCS, docs, { recursive: true });
  // Start from the original page, so every test also covers the first build after it.
  writeFileSync(join(docs, 'index.html'), HOLDING_ORIGINAL);
  rmSync(join(docs, 'holding.css'), { force: true });
});

afterEach(() => {
  rmSync(resolve(docs, '..'), { recursive: true, force: true });
});

const read = (...p: string[]) => readFileSync(join(docs, ...p), 'utf8');
const bodyOf = (html: string) => html.slice(html.indexOf('<body>'));
const headTags = (html: string) =>
  [...html.slice(0, html.indexOf('</head>')).matchAll(/<(meta|title)[^>]*>(?:[^<]*<\/title>)?/g)].map((m) => m[0]);
const scriptSrcs = (html: string) => [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]);

describe('buildSite with the launch flag off (R80)', () => {
  it('builds the game to /play/, marked noindex, with the CSP and no inline code (R77)', async () => {
    const result = await buildSite({ docsDir: docs, flags: off, logLevel: 'silent' });
    expect(result.gameDir).toBe(join(docs, 'play'));
    const html = read('play', 'index.html');
    expect(html).toContain(GAME_MARKER);
    expect(auditHtml(html, { noindex: true })).toEqual([]);
    const srcs = scriptSrcs(html);
    expect(srcs.length).toBe(1);
    expect(srcs[0]).toMatch(/^\.\/assets\/[\w-]+-[\w-]{8}\.js$/);
    expect(existsSync(join(docs, 'play', srcs[0]))).toBe(true);
  });

  it('keeps the holding page at the root with the same content, its styles moved to holding.css under the CSP (R77)', async () => {
    const before = ['garage.jpg', 'og.jpg'].map((f) => readFileSync(join(docs, f)));
    await buildSite({ docsDir: docs, flags: off, logLevel: 'silent' });
    const root = read('index.html');
    expect(auditHtml(root, { noindex: false })).toEqual([]);
    expect(bodyOf(root)).toBe(bodyOf(HOLDING_ORIGINAL));
    expect(headTags(root)).toEqual([
      '<meta charset="utf-8">',
      `<meta http-equiv="Content-Security-Policy" content="${CSP}">`,
      ...headTags(HOLDING_ORIGINAL).slice(1),
    ]);
    expect(root).toContain('<link rel="stylesheet" href="holding.css">');
    expect(read('holding.css')).toBe(`${ORIGINAL_CSS}\n`);
    expect(['garage.jpg', 'og.jpg'].map((f) => readFileSync(join(docs, f)))).toEqual(before);
    expect(existsSync(join(docs, '.nojekyll'))).toBe(true);
    expect(existsSync(join(docs, 'holding'))).toBe(false);
    expect(existsSync(join(docs, 'assets'))).toBe(false);
  });

  it('leaves an already moved holding page and its stylesheet byte-identical on a rebuild', async () => {
    await buildSite({ docsDir: docs, flags: off, logLevel: 'silent' });
    const [page, css] = [read('index.html'), read('holding.css')];
    await buildSite({ docsDir: docs, flags: off, logLevel: 'silent' });
    expect(read('index.html')).toBe(page);
    expect(read('holding.css')).toBe(css);
  });

  it('matches the holding page committed in docs/, so the live root already has the CSP', async () => {
    await buildSite({ docsDir: docs, flags: off, logLevel: 'silent' });
    expect(read('index.html')).toBe(readFileSync(join(REAL_DOCS, 'index.html'), 'utf8'));
    expect(read('holding.css')).toBe(readFileSync(join(REAL_DOCS, 'holding.css'), 'utf8'));
  });

  it('lists every built page and every one passes the audit', async () => {
    const result = await buildSite({ docsDir: docs, flags: off, logLevel: 'silent' });
    expect(result.pages).toEqual([join(docs, 'play', 'index.html'), join(docs, 'index.html'), join(docs, 'notes', 'index.html'), join(docs, 'record', 'index.html')]);
  });

  it('fails when a page links a local file that does not exist', async () => {
    await buildSite({ docsDir: docs, flags: off, logLevel: 'silent' });
    rmSync(join(docs, 'holding.css'));
    await expect(buildSite({ docsDir: docs, flags: off, logLevel: 'silent' })).rejects.toThrow(
      'index.html: missing local file holding.css',
    );
  });

  it('replaces stale preview assets on a rebuild', async () => {
    await buildSite({ docsDir: docs, flags: off, logLevel: 'silent' });
    cpSync(join(docs, 'play', 'index.html'), join(docs, 'play', 'assets', 'stale.js'));
    await buildSite({ docsDir: docs, flags: off, logLevel: 'silent' });
    expect(existsSync(join(docs, 'play', 'assets', 'stale.js'))).toBe(false);
  });

  it('creates .nojekyll when it is missing', async () => {
    rmSync(join(docs, '.nojekyll'));
    await buildSite({ docsDir: docs, flags: off, logLevel: 'silent' });
    expect(readFileSync(join(docs, '.nojekyll'), 'utf8')).toBe('');
  });
});

describe('buildSite with the launch flag on (R80)', () => {
  it('serves the game at the root, indexable, with the CSP (R77)', async () => {
    const result = await buildSite({ docsDir: docs, flags: on, logLevel: 'silent' });
    expect(result.gameDir).toBe(docs);
    const html = read('index.html');
    expect(html).toContain(GAME_MARKER);
    expect(html).not.toContain(HOLDING_HEADLINE);
    expect(auditHtml(html, { noindex: false })).toEqual([]);
    const [src] = scriptSrcs(html);
    expect(existsSync(join(docs, src))).toBe(true);
  });

  it('keeps the holding page at /holding/ with its image, a stylesheet and the CSP', async () => {
    await buildSite({ docsDir: docs, flags: on, logLevel: 'silent' });
    const holding = read('holding', 'index.html');
    expect(holding).toContain(HOLDING_HEADLINE);
    expect(holding).not.toContain(GAME_MARKER);
    expect(auditHtml(holding)).toEqual([]);
    expect(read('holding', 'holding.css')).toContain('--amber: #ffcf6e');
    expect(readFileSync(join(docs, 'holding', 'garage.jpg'))).toEqual(readFileSync(join(docs, 'garage.jpg')));
  });

  it('keeps og.jpg and .nojekyll, and removes the preview path', async () => {
    await buildSite({ docsDir: docs, flags: off, logLevel: 'silent' });
    expect(existsSync(join(docs, 'play'))).toBe(true);
    await buildSite({ docsDir: docs, flags: on, logLevel: 'silent' });
    expect(existsSync(join(docs, 'play'))).toBe(false);
    expect(existsSync(join(docs, 'og.jpg'))).toBe(true);
    expect(existsSync(join(docs, '.nojekyll'))).toBe(true);
  });

  it('lists the game root, the holding page, the notes page and the record as built pages', async () => {
    const result = await buildSite({ docsDir: docs, flags: on, logLevel: 'silent' });
    expect(result.pages).toEqual([join(docs, 'index.html'), join(docs, 'holding', 'index.html'), join(docs, 'notes', 'index.html'), join(docs, 'record', 'index.html')]);
  });

  it('is safe to run twice: the holding page is not replaced by the game', async () => {
    await buildSite({ docsDir: docs, flags: on, logLevel: 'silent' });
    const first = read('holding', 'index.html');
    const scripts = () => readdirSync(join(docs, 'assets')).filter((f) => f.endsWith('.js')).sort();
    const firstScripts = scripts();
    // The entry chunk and the 3D world's chunks (R3), and no more.
    expect(firstScripts.filter((f) => f.startsWith('index-'))).toHaveLength(1);
    await buildSite({ docsDir: docs, flags: on, logLevel: 'silent' });
    expect(read('holding', 'index.html')).toBe(first);
    // The second build leaves the same scripts, not a second copy beside the first.
    expect(scripts()).toEqual(firstScripts);
  });

  it('refuses to launch when the root is the game and no holding page is kept', async () => {
    await buildSite({ docsDir: docs, flags: on, logLevel: 'silent' });
    rmSync(join(docs, 'holding'), { recursive: true });
    await expect(buildSite({ docsDir: docs, flags: on, logLevel: 'silent' })).rejects.toThrow(
      'The root already serves the game and there is no holding page at holding/index.html to keep',
    );
  });
});

describe('turning the launch flag back off (rollback)', () => {
  it('puts the holding page back at the root and the game back at /play/', async () => {
    await buildSite({ docsDir: docs, flags: on, logLevel: 'silent' });
    const result = await buildSite({ docsDir: docs, flags: off, logLevel: 'silent' });
    const root = read('index.html');
    expect(root).toContain(HOLDING_HEADLINE);
    expect(root).not.toContain(GAME_MARKER);
    expect(auditHtml(root)).toEqual([]);
    expect(read('holding.css')).toBe(read('holding', 'holding.css'));
    expect(existsSync(join(docs, 'assets'))).toBe(false);
    expect(auditHtml(read('play', 'index.html'), { noindex: true })).toEqual([]);
    expect(result.pages).toEqual([join(docs, 'play', 'index.html'), join(docs, 'index.html'), join(docs, 'notes', 'index.html'), join(docs, 'record', 'index.html')]);
  });

  it('keeps the stylesheet with /holding/ when launching again after a rollback', async () => {
    await buildSite({ docsDir: docs, flags: on, logLevel: 'silent' });
    await buildSite({ docsDir: docs, flags: off, logLevel: 'silent' });
    rmSync(join(docs, 'holding'), { recursive: true });
    await buildSite({ docsDir: docs, flags: on, logLevel: 'silent' });
    const holding = read('holding', 'index.html');
    expect(holding).toContain('<link rel="stylesheet" href="holding.css">');
    expect(read('holding', 'holding.css')).toBe(`${ORIGINAL_CSS}\n`);
    expect(auditHtml(holding)).toEqual([]);
  });

  it('refuses when the root is the game and no holding page is kept', async () => {
    await buildSite({ docsDir: docs, flags: on, logLevel: 'silent' });
    rmSync(join(docs, 'holding'), { recursive: true });
    await expect(buildSite({ docsDir: docs, flags: off, logLevel: 'silent' })).rejects.toThrow(
      'The root serves the game and there is no holding page at holding/index.html to restore',
    );
  });
});

describe('two builds into one docs/ folder (shared state)', () => {
  // Before the lock, a launch-on and a launch-off build run together both succeeded and left the
  // root serving the game with the /play/ preview still in place (hardener run, 6 of 6 trials).
  it('lets only one of two concurrent builds write, and leaves a consistent site', async () => {
    const results = await Promise.allSettled([
      buildSite({ docsDir: docs, flags: on, logLevel: 'silent' }),
      buildSite({ docsDir: docs, flags: off, logLevel: 'silent' }),
    ]);
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(rejected).toHaveLength(1);
    expect(String((rejected[0] as PromiseRejectedResult).reason)).toContain('Another build is writing');
    expect(read('index.html')).toContain(GAME_MARKER);
    expect(existsSync(join(docs, 'play'))).toBe(false);
    expect(existsSync(join(docs, '.build.lock'))).toBe(false);
  });

  it('refuses to build while a lock is held, and names the way out', async () => {
    writeFileSync(join(docs, '.build.lock'), '4242\n');
    await expect(buildSite({ docsDir: docs, flags: off, logLevel: 'silent' })).rejects.toThrow(
      /Another build is writing .* pid 4242\)\. If no build is running, a crashed one left it: delete the lock/,
    );
    expect(read('index.html')).toBe(HOLDING_ORIGINAL);
  });

  it('releases the lock when a build fails', async () => {
    await buildSite({ docsDir: docs, flags: on, logLevel: 'silent' });
    rmSync(join(docs, 'holding'), { recursive: true });
    await expect(buildSite({ docsDir: docs, flags: off, logLevel: 'silent' })).rejects.toThrow('no holding page');
    expect(existsSync(join(docs, '.build.lock'))).toBe(false);
  });
});
