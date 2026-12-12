// Builds the site into docs/ (served by GitHub Pages) according to the launch flag (R80):
// - launch off: the game goes to docs/play/ (noindex) and the holding page stays at the root,
//   its inline styles moved to docs/holding.css so it too is served under the CSP;
// - launch on: the game takes the root and the holding page is kept at docs/holding/.
// Either way the model notes page is generated at docs/notes/ from the parameters the game uses (R59),
// and the build record at docs/record/ from the owner's publish list, failing the build rather than
// publish anything the list leaves out (R64).
// Every page the build writes carries the CSP and is audited before the build succeeds (R77).
// The build never empties docs/ as a whole: og.jpg, garage.jpg and .nojekyll stay.
// The game page carries link-preview metadata whose 1200 × 628 image (site/og/card.jpg, copied to
// docs/og/) sits at an absolute URL on the site, and the build fails unless the page at the root,
// game or holding page, carries a whole card whose image is on disk at the size it declares (R79).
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
import { GAME_URL } from '../src/ui/share.ts';

export { CSP, GAME_MARKER } from './csp.ts';

const HOLDING_DIR = 'holding';
const HOLDING_CSS = 'holding.css';
const PREVIEW_DIR = 'play';
const ASSETS_DIR = 'assets';
const OG_DIR = 'og';
const CARD_FILE = 'card.jpg';
const OG_SOURCE = resolve(import.meta.dirname, '..', 'site', OG_DIR);

/** The link-preview image's size: LinkedIn's large card (R79). */
export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 628;
/** Where the card's image is served, absolute because the crawler fetches it on its own. */
export const CARD_URL = `${GAME_URL}${OG_DIR}/${CARD_FILE}`;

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

/** Width and height of a JPEG (from its frame header) or PNG (from IHDR); null for anything else. */
export function imageSize(bytes: Uint8Array): { width: number; height: number } | null {
  const u16 = (i: number) => (bytes[i] << 8) | bytes[i + 1];
  if (bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { width: u16(16) * 65536 + u16(18), height: u16(20) * 65536 + u16(22) };
  }
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 <= bytes.length) {
    if (bytes[i] !== 0xff) return null;
    const marker = bytes[i + 1];
    // Fill bytes, and markers with no length.
    if (marker === 0xff) {
      i++;
      continue;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      i += 2;
      continue;
    }
    // Start of frame: every SOFn but DHT (C4), JPG (C8) and DAC (CC).
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { width: u16(i + 7), height: u16(i + 5) };
    }
    i += 2 + u16(i + 2);
  }
  return null;
}

const escapeAttr = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function metaContent(tags: Tag[], key: 'name' | 'property', value: string): string | undefined {
  return tags.find((t) => t.name === 'meta' && t.attrs.get(key)?.toLowerCase() === value)?.attrs.get('content');
}

/**
 * Adds the link-preview card (R79) to the game page: its own title and description, and the card
 * image at its absolute URL with the size LinkedIn's large card needs. Idempotent.
 */
export function addLinkPreview(html: string): string {
  const tags = parseTags(html.replace(/<!--[\s\S]*?-->/g, ''));
  if (metaContent(tags, 'property', 'og:image') !== undefined) return html;
  const title = /<title>([\s\S]*?)<\/title>/i.exec(html);
  const description = metaContent(tags, 'name', 'description');
  if (title === null || description === undefined) throw new Error('The game page needs a <title> and a meta description for its link card');
  const metas = [
    ['og:type', 'website'],
    ['og:title', decodeEntities(title[1].trim())],
    ['og:description', description],
    ['og:image', CARD_URL],
    ['og:image:width', String(CARD_WIDTH)],
    ['og:image:height', String(CARD_HEIGHT)],
    ['og:image:alt', 'Start a payments company in a garage: a free browser game'],
  ].map(([property, content]) => `<meta property="${property}" content="${escapeAttr(content)}">`);
  metas.push('<meta name="twitter:card" content="summary_large_image">');
  const anchor = /<meta\s+name="description"[^>]*>/i.exec(html) ?? /<\/title>/i.exec(html);
  if (anchor === null) throw new Error('The game page has no place for its link card');
  const at = anchor.index + anchor[0].length;
  return `${html.slice(0, at)}\n${metas.join('\n')}${html.slice(at)}`;
}

/**
 * What keeps a page at the site root from showing a large card on LinkedIn (R79): a missing title,
 * description or card type; an image that is not an absolute URL on this site, is not on disk under
 * docsDir, or is not the 1200 × 628 it must declare. [] when the card is whole.
 */
export function linkPreviewProblems(html: string, docsDir: string): string[] {
  const tags = parseTags(html.replace(/<!--[\s\S]*?-->/g, ''));
  const problems: string[] = [];
  for (const property of ['og:title', 'og:description']) {
    if ((metaContent(tags, 'property', property) ?? '').trim() === '') problems.push(`no ${property}`);
  }
  if (metaContent(tags, 'name', 'twitter:card') !== 'summary_large_image') problems.push('no large-image card (twitter:card summary_large_image)');
  const width = metaContent(tags, 'property', 'og:image:width');
  const height = metaContent(tags, 'property', 'og:image:height');
  if (width !== String(CARD_WIDTH) || height !== String(CARD_HEIGHT)) {
    problems.push(`og:image declared ${width ?? '?'} × ${height ?? '?'}, not ${CARD_WIDTH} × ${CARD_HEIGHT}`);
  }
  const image = metaContent(tags, 'property', 'og:image');
  if (image === undefined) return [...problems, 'no og:image'];
  if (!image.startsWith(GAME_URL) || image.length === GAME_URL.length || image.includes('..')) {
    return [...problems, `og:image ${image} is not an absolute URL on the site (${GAME_URL})`];
  }
  const file = join(docsDir, decodeURIComponent(new URL(image).pathname.slice(new URL(GAME_URL).pathname.length)));
  if (!existsSync(file)) return [...problems, `og:image ${image} is not in the site (no ${relative(docsDir, file)})`];
  const size = imageSize(readFileSync(file));
  if (size === null) problems.push(`og:image ${image} is not a JPEG or PNG`);
  else if (size.width !== CARD_WIDTH || size.height !== CARD_HEIGHT) {
    problems.push(`og:image ${image} is ${size.width} × ${size.height}, not ${CARD_WIDTH} × ${CARD_HEIGHT}`);
  }
  return problems;
}

/** Puts the link card's image at docs/og/, where CARD_URL points. */
function copyCard(docsDir: string): void {
  mkdirSync(join(docsDir, OG_DIR), { recursive: true });
  copyFileSync(join(OG_SOURCE, CARD_FILE), join(docsDir, OG_DIR, CARD_FILE));
}

function withLinkPreview(page: string): void {
  writeFileSync(page, addLinkPreview(readFileSync(page, 'utf8')));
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
    withLinkPreview(rootPage);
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
    withLinkPreview(join(gameDir, 'index.html'));
    audits.push([join(gameDir, 'index.html'), true], [rootPage, false]);
  }

  // The notes page belongs with the game: noindex while the game is only a preview (R80).
  audits.push([writeNotes(docsDir, PARAMS, flags), true]);
  // So is the build record (R64).
  audits.push([writeRecord(docsDir, flags), true]);

  copyCard(docsDir);

  const nojekyll = join(docsDir, '.nojekyll');
  if (!existsSync(nojekyll)) writeFileSync(nojekyll, '');

  const failures = audits.flatMap(([page, withGame]) =>
    [
      ...auditHtml(readFileSync(page, 'utf8'), { noindex: withGame ? !flags.launch : false }),
      ...missingLocalFiles(page).map((file) => `missing local file ${file}`),
    ].map((problem) => `${relative(docsDir, page)}: ${problem}`),
  );
  // Whatever the root serves, a link to it shows a large card (R79).
  failures.push(...linkPreviewProblems(readFileSync(rootPage, 'utf8'), docsDir).map((problem) => `index.html: ${problem}`));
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
