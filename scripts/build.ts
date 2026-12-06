// Builds the site into docs/ (served by GitHub Pages) according to the launch flag (R80):
// - launch off: the game goes to docs/play/ (noindex) and the holding page stays at the root,
//   its inline styles moved to docs/holding.css so it too is served under the CSP;
// - launch on: the game takes the root and the holding page is kept at docs/holding/.
// Either way the model notes page is generated at docs/notes/ from the parameters the game uses (R59),
// and the build record at docs/record/ from the owner's publish list, failing the build rather than
// publish anything the list leaves out (R64).
// Every page the build writes carries the CSP and is audited before the build succeeds (R77).
// The build never empties docs/ as a whole: og.jpg, garage.jpg and .nojekyll stay.
// Usage: node scripts/build.ts   (override a flag with FLOAT_FLAG_<NAME>=on|off)

import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as viteBuild, type LogLevel } from 'vite';
import { createViteConfig } from '../vite.config.ts';
import { resolveFlags, type Flags } from '../src/params/flags.ts';
import { PARAMS } from '../src/params/params.ts';
import { writeNotes } from './build-notes.ts';
import { writeRecord } from './build-record.ts';
import { CSP, GAME_MARKER } from './csp.ts';

export { CSP, GAME_MARKER } from './csp.ts';

const HOLDING_DIR = 'holding';
const HOLDING_CSS = 'holding.css';
const PREVIEW_DIR = 'play';
const ASSETS_DIR = 'assets';

interface Tag {
  name: string;
  attrs: Map<string, string>;
  index: number;
}

const ENTITIES: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };

function decodeEntities(value: string): string {
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? m;
    return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  });
}

function parseTags(html: string): Tag[] {
  const tags: Tag[] = [];
  // A quoted attribute value may contain '>', so the tag runs to the first '>' outside quotes.
  for (const m of html.matchAll(/<([a-zA-Z][\w-]*)((?:\s|\/)(?:"[^"]*"|'[^']*'|[^'">])*)?>/g)) {
    const attrs = new Map<string, string>();
    for (const a of (m[2] ?? '').matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      attrs.set(a[1].toLowerCase(), decodeEntities(a[2] ?? a[3] ?? a[4] ?? ''));
    }
    tags.push({ name: m[1].toLowerCase(), attrs, index: m.index });
  }
  return tags;
}

const FETCHING_LINK_RELS = /\b(stylesheet|modulepreload|preload|prefetch|preconnect|dns-prefetch|icon|manifest)\b/i;
const SRC_TAGS = new Set(['script', 'img', 'iframe', 'frame', 'audio', 'video', 'source', 'embed', 'track', 'input']);
const SRCSET_TAGS = new Set(['img', 'source']);

/** Candidate URLs in a srcset, as the HTML spec splits them: a URL runs to whitespace, so a comma
 * inside it (as in a data: URL) stays part of it; trailing commas end a candidate. */
function srcsetUrls(srcset: string): string[] {
  const urls: string[] = [];
  let i = 0;
  while (i < srcset.length) {
    while (i < srcset.length && /[\s,]/.test(srcset[i])) i++;
    let j = i;
    while (j < srcset.length && !/\s/.test(srcset[j])) j++;
    let url = srcset.slice(i, j);
    i = j;
    if (url.endsWith(',')) url = url.replace(/,+$/, '');
    else while (i < srcset.length && srcset[i] !== ',') i++;
    if (url !== '') urls.push(url);
  }
  return urls;
}

/** URLs the page itself fetches (not links the player chooses to open, not metadata). */
function fetchedUrls(tags: Tag[]): string[] {
  const urls: string[] = [];
  for (const t of tags) {
    const src = t.attrs.get('src');
    if (SRC_TAGS.has(t.name) && src !== undefined) urls.push(src);
    const srcset = t.attrs.get('srcset') ?? t.attrs.get('imagesrcset');
    if ((SRCSET_TAGS.has(t.name) || t.name === 'link') && srcset !== undefined) {
      urls.push(...srcsetUrls(srcset));
    }
    const poster = t.attrs.get('poster');
    if (t.name === 'video' && poster !== undefined) urls.push(poster);
    const data = t.attrs.get('data');
    if (t.name === 'object' && data !== undefined) urls.push(data);
    const href = t.attrs.get('href');
    if (t.name === 'link' && href !== undefined && FETCHING_LINK_RELS.test(t.attrs.get('rel') ?? '')) urls.push(href);
    if (t.name === 'base' && href !== undefined) urls.push(href);
    if (t.name === 'meta' && t.attrs.get('http-equiv')?.toLowerCase() === 'refresh') {
      const target = /url\s*=\s*['"]?([^'"]*)/i.exec(t.attrs.get('content') ?? '');
      if (target !== null) urls.push(target[1]);
    }
  }
  return urls;
}

// Resolving against a stand-in origin applies the browser's own URL rules (stripped tabs and
// newlines, backslashes as slashes, protocol-relative URLs), so no spelling slips past.
const SITE_ORIGIN = 'https://site.invalid';

function urlOf(url: string): URL | null {
  try {
    return new URL(url, `${SITE_ORIGIN}/page/`);
  } catch {
    return null;
  }
}

function isOtherOrigin(url: string): boolean {
  return urlOf(url)?.origin !== SITE_ORIGIN;
}

/** Checks a page against the site policy (R74, R77, R80). Returns the problems found, if any. */
export function auditHtml(html: string, options: { noindex?: boolean } = {}): string[] {
  const tags = parseTags(html.replace(/<!--[\s\S]*?-->/g, ''));
  const problems: string[] = [];

  const csp = tags.filter((t) => t.name === 'meta' && t.attrs.get('http-equiv')?.toLowerCase() === 'content-security-policy');
  const firstResource = tags.find((t) => t.name === 'script' || t.name === 'style' || t.name === 'link');
  const body = tags.find((t) => t.name === 'body');
  if (csp.length === 0) {
    problems.push('no Content-Security-Policy meta');
  } else {
    if (csp.some((t) => t.attrs.get('content') !== CSP)) problems.push('Content-Security-Policy differs from the site policy');
    if (firstResource !== undefined && firstResource.index < csp[0].index) {
      problems.push('Content-Security-Policy meta comes after a script, style or link');
    }
    // Browsers ignore a CSP meta outside <head>.
    if (body !== undefined && body.index < csp[0].index) problems.push('Content-Security-Policy meta is not in <head>');
  }
  if (tags.some((t) => t.name === 'script' && !t.attrs.has('src'))) problems.push('inline <script>');
  if (tags.some((t) => t.name === 'style')) problems.push('inline <style>');
  if (tags.some((t) => t.attrs.has('style'))) problems.push('inline style attribute');
  if (tags.some((t) => [...t.attrs.keys()].some((k) => k.startsWith('on')))) problems.push('inline event handler');
  if (
    tags.some((t) =>
      ['href', 'src', 'action', 'formaction', 'data'].some((k) => {
        const value = t.attrs.get(k);
        return value !== undefined && urlOf(value)?.protocol === 'javascript:';
      }),
    )
  ) {
    problems.push('javascript: URL');
  }
  for (const url of fetchedUrls(tags)) {
    if (isOtherOrigin(url)) problems.push(`third-party resource: ${url}`);
  }

  if (options.noindex !== undefined) {
    const noindex = tags.some(
      (t) => t.name === 'meta' && t.attrs.get('name')?.toLowerCase() === 'robots' && /\bnoindex\b/i.test(t.attrs.get('content') ?? ''),
    );
    if (options.noindex && !noindex) problems.push('no robots noindex meta');
    if (!options.noindex && noindex) problems.push('robots noindex on an indexable page');
  }
  return problems;
}

/** Moves the holding page's inline styles to holding.css and adds the CSP. Idempotent. */
export function transformHoldingPage(source: string): { html: string; css: string } {
  const blocks: string[] = [];
  let html = source.replace(/<style([^>]*)>([\s\S]*?)<\/style>\s*/gi, (_m, attrs: string, css: string) => {
    // Moved into one stylesheet, a media-scoped block would apply everywhere (hardener sweep, seed 20261128).
    if (/\bmedia\s*=/i.test(attrs)) throw new Error('The holding page has a <style media=...> block; move it to a stylesheet by hand');
    blocks.push(css);
    return blocks.length === 1 ? `<link rel="stylesheet" href="${HOLDING_CSS}">\n` : '';
  });
  if (auditHtml(html).includes('no Content-Security-Policy meta')) {
    const meta = `<meta http-equiv="Content-Security-Policy" content="${CSP}">`;
    const charset = /<meta\s+charset=[^>]*>/i.exec(html) ?? /<head[^>]*>/i.exec(html);
    if (charset === null) throw new Error('The holding page has no <head>');
    const at = charset.index + charset[0].length;
    html = `${html.slice(0, at)}\n${meta}${html.slice(at)}`;
  }
  return { html, css: blocks.length === 0 ? '' : `${blocks.join('\n')}\n` };
}

/** Relative files a page fetches, so a copy of it in another folder can take them along. */
function localFiles(html: string): string[] {
  return fetchedUrls(parseTags(html)).filter((u) => !/^([a-z][a-z\d+.-]*:|\/|#)/i.test(u) && !u.includes('..'));
}

/** Puts the holding page in pageDir under the CSP, with its styles in holding.css beside it. */
function writeHoldingPage(source: string, pageDir: string): void {
  const { html, css } = transformHoldingPage(source);
  writeFileSync(join(pageDir, 'index.html'), html);
  if (css !== '') writeFileSync(join(pageDir, HOLDING_CSS), css);
}

function keepHoldingPage(docsDir: string): void {
  const source = readFileSync(join(docsDir, 'index.html'), 'utf8');
  const dir = join(docsDir, HOLDING_DIR);
  mkdirSync(dir, { recursive: true });
  // Copy the files the page fetches (holding.css included, once the root page has been moved under
  // the CSP), then write the page; a stylesheet taken from inline styles replaces any copy.
  for (const file of localFiles(transformHoldingPage(source).html)) {
    const from = join(docsDir, file);
    if (existsSync(from)) {
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      copyFileSync(from, join(dir, file));
    }
  }
  writeHoldingPage(source, dir);
}

/** Local files a page links that are not on disk, so a page never ships with a missing asset. */
function missingLocalFiles(page: string): string[] {
  return localFiles(readFileSync(page, 'utf8')).filter((file) => !existsSync(join(dirname(page), file)));
}

function restoreHoldingPage(docsDir: string): void {
  const dir = join(docsDir, HOLDING_DIR);
  copyFileSync(join(dir, 'index.html'), join(docsDir, 'index.html'));
  if (existsSync(join(dir, HOLDING_CSS))) copyFileSync(join(dir, HOLDING_CSS), join(docsDir, HOLDING_CSS));
}

export interface BuildOptions {
  docsDir: string;
  flags: Flags;
  logLevel?: LogLevel;
}

export interface BuildResult {
  /** Where the game was written: docs/play/ before launch, docs/ after. The notes are at docs/notes/, the record at docs/record/. */
  gameDir: string;
  /** Every HTML page this build wrote, all of which passed the audit. */
  pages: string[];
}

/** Held for the whole build, so two builds can never interleave their writes in one docs/ folder. */
export const LOCK_FILE = '.build.lock';

export async function buildSite(options: BuildOptions): Promise<BuildResult> {
  const lock = join(options.docsDir, LOCK_FILE);
  try {
    writeFileSync(lock, `${process.pid}\n`, { flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    throw new Error(
      `Another build is writing ${options.docsDir} (lock ${LOCK_FILE}, pid ${readFileSync(lock, 'utf8').trim()}). ` +
        'If no build is running, a crashed one left it: delete the lock and build again.',
      { cause: error },
    );
  }
  try {
    return await buildLocked(options);
  } finally {
    rmSync(lock, { force: true });
  }
}

async function buildLocked({ docsDir, flags, logLevel }: BuildOptions): Promise<BuildResult> {
  const rootPage = join(docsDir, 'index.html');
  const keptHolding = join(docsDir, HOLDING_DIR, 'index.html');
  const rootIsGame = existsSync(rootPage) && readFileSync(rootPage, 'utf8').includes(GAME_MARKER);
  const audits: [string, boolean][] = [];
  let gameDir: string;

  if (flags.launch) {
    if (!rootIsGame) keepHoldingPage(docsDir);
    else if (!existsSync(keptHolding)) {
      throw new Error(`The root already serves the game and there is no holding page at ${HOLDING_DIR}/index.html to keep`);
    }
    rmSync(join(docsDir, PREVIEW_DIR), { recursive: true, force: true });
    rmSync(join(docsDir, ASSETS_DIR), { recursive: true, force: true });
    gameDir = docsDir;
    const config = createViteConfig({ flags, outDir: gameDir, logLevel });
    // Never empty docs/: it also holds the holding page, its images and .nojekyll.
    await viteBuild({ ...config, build: { ...config.build, emptyOutDir: false } });
    audits.push([rootPage, true], [keptHolding, false]);
  } else {
    if (rootIsGame) {
      if (!existsSync(keptHolding)) {
        throw new Error(`The root serves the game and there is no holding page at ${HOLDING_DIR}/index.html to restore`);
      }
      restoreHoldingPage(docsDir);
      rmSync(join(docsDir, ASSETS_DIR), { recursive: true, force: true });
    }
    // Every page the site serves carries the CSP (R77), the holding page at the root included.
    writeHoldingPage(readFileSync(rootPage, 'utf8'), docsDir);
    gameDir = join(docsDir, PREVIEW_DIR);
    await viteBuild(createViteConfig({ flags, outDir: gameDir, logLevel }));
    audits.push([join(gameDir, 'index.html'), true], [rootPage, false]);
  }

  // The notes page belongs with the game: noindex while the game is only a preview (R80).
  audits.push([writeNotes(docsDir, PARAMS, flags), true]);
  // So is the build record (R64).
  audits.push([writeRecord(docsDir, flags), true]);

  const nojekyll = join(docsDir, '.nojekyll');
  if (!existsSync(nojekyll)) writeFileSync(nojekyll, '');

  const failures = audits.flatMap(([page, withGame]) =>
    [
      ...auditHtml(readFileSync(page, 'utf8'), { noindex: withGame ? !flags.launch : false }),
      ...missingLocalFiles(page).map((file) => `missing local file ${file}`),
    ].map((problem) => `${relative(docsDir, page)}: ${problem}`),
  );
  if (failures.length > 0) throw new Error(`Built pages break the site policy:\n  ${failures.join('\n  ')}`);
  return { gameDir, pages: audits.map(([page]) => page) };
}

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const docsDir = resolve(import.meta.dirname, '..', 'docs');
  try {
    const flags = resolveFlags(process.env);
    const { gameDir, pages } = await buildSite({ docsDir, flags });
    console.log(`launch ${flags.launch ? 'on' : 'off'}: game at ${relative(docsDir, gameDir) || '.'}/`);
    for (const page of pages) console.log(`  CSP ok  ${relative(docsDir, page)}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
