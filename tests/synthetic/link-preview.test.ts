// The root page's link card (R79): the build adds it to the game page, puts its 1200 × 628 image at an
// absolute URL on the site, and fails unless the page at the root carries a whole card.
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CARD_HEIGHT, CARD_URL, CARD_WIDTH, GAME_MARKER, addLinkPreview, buildSite, imageSize, linkPreviewProblems } from '../../scripts/build.ts';
import { DEFAULT_FLAGS } from '../../src/params/flags.ts';
import { GAME_URL } from '../../src/ui/share.ts';

const CARD = resolve(import.meta.dirname, '../../site/og/card.jpg');
const HOLDING = resolve(import.meta.dirname, '../../docs/index.html');
const GAME_SOURCE = '<!doctype html><html><head><meta charset="utf-8"><title>Fintech founder</title>\n<meta name="description" content="A browser game: &quot;garages&quot; &amp; staff.">\n</head><body></body></html>';

/** A minimal baseline JPEG header: SOI, an APP0 segment, then SOF0 (or the given marker) with this size. */
function jpeg(width: number, height: number, sof = 0xc0): Uint8Array {
  const app0 = [0xff, 0xe0, 0x00, 0x04, 0x00, 0x00];
  const sofSeg = [0xff, sof, 0x00, 0x0b, 0x08, height >> 8, height & 0xff, width >> 8, width & 0xff, 0x01, 0x01, 0x11, 0x00];
  return Uint8Array.from([0xff, 0xd8, ...app0, ...sofSeg, 0xff, 0xd9]);
}

function png(width: number, height: number): Uint8Array {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(b.buffer).setUint32(16, width);
  new DataView(b.buffer).setUint32(20, height);
  return b;
}

describe('imageSize', () => {
  it('reads the committed card as exactly 1200 × 628', () => {
    expect(imageSize(readFileSync(CARD))).toEqual({ width: 1200, height: 628 });
    expect([CARD_WIDTH, CARD_HEIGHT]).toEqual([1200, 628]);
  });

  it('reads JPEG frame headers (baseline and progressive), skipping other segments and fill bytes', () => {
    expect(imageSize(jpeg(1200, 628))).toEqual({ width: 1200, height: 628 });
    expect(imageSize(jpeg(1201, 627, 0xc2))).toEqual({ width: 1201, height: 627 });
    expect(imageSize(jpeg(300, 256, 0xcf))).toEqual({ width: 300, height: 256 });
    const filled = jpeg(640, 480);
    expect(imageSize(Uint8Array.from([0xff, 0xd8, 0xff, ...filled.slice(2)]))).toEqual({ width: 640, height: 480 });
  });

  it('steps over markers that carry no length (TEM, RST0–RST7, SOI)', () => {
    for (const marker of [0x01, 0xd0, 0xd7, 0xd8]) {
      const j = jpeg(800, 418);
      expect(imageSize(Uint8Array.from([0xff, 0xd8, 0xff, marker, ...j.slice(2)])), marker.toString(16)).toEqual({ width: 800, height: 418 });
    }
    // DD (define restart interval) has a length, so it is skipped as a segment, not as two bytes.
    const j = jpeg(800, 418);
    expect(imageSize(Uint8Array.from([0xff, 0xd8, 0xff, 0xdd, 0x00, 0x04, 0x00, 0x00, ...j.slice(2)]))).toEqual({ width: 800, height: 418 });
  });

  it('reads a frame header that ends the buffer right after its width, and not one cut a byte short', () => {
    const j = jpeg(1200, 628);
    // SOI(2) + APP0(6) + the frame header up to the last width byte (9).
    expect(imageSize(j.slice(0, 17))).toEqual({ width: 1200, height: 628 });
    expect(imageSize(j.slice(0, 16))).toBeNull();
  });

  it('does not take a DHT, JPG or DAC segment for a frame header', () => {
    for (const marker of [0xc4, 0xc8, 0xcc]) expect(imageSize(jpeg(1200, 628, marker))).toBeNull();
  });

  it('reads PNG headers, including sizes past 65,535', () => {
    expect(imageSize(png(1200, 628))).toEqual({ width: 1200, height: 628 });
    expect(imageSize(png(70_000, 1))).toEqual({ width: 70_000, height: 1 });
  });

  it('gives null for anything that is not a JPEG or PNG, or is cut short', () => {
    expect(imageSize(new TextEncoder().encode('GIF89a......................'))).toBeNull();
    expect(imageSize(Uint8Array.from([0xff, 0xd8]))).toBeNull();
    expect(imageSize(Uint8Array.from([0xff, 0xd8, 0x00, 0x00, 0, 0, 0, 0, 0, 0, 0, 0]))).toBeNull();
    expect(imageSize(png(1200, 628).slice(0, 23))).toBeNull();
  });
});

describe('addLinkPreview', () => {
  it("adds the card after the page's description, from the page's own title and description", () => {
    const html = addLinkPreview(GAME_SOURCE);
    expect(CARD_URL).toBe(`${GAME_URL}og/card.jpg`);
    expect(html).toContain(
      [
        '<meta name="description" content="A browser game: &quot;garages&quot; &amp; staff.">',
        '<meta property="og:type" content="website">',
        '<meta property="og:title" content="Fintech founder">',
        '<meta property="og:description" content="A browser game: &quot;garages&quot; &amp; staff.">',
        `<meta property="og:image" content="${GAME_URL}og/card.jpg">`,
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="628">',
        '<meta property="og:image:alt" content="Start a payments company in a garage: a free browser game">',
        '<meta name="twitter:card" content="summary_large_image">',
      ].join('\n'),
    );
  });

  it('is idempotent', () => {
    const once = addLinkPreview(GAME_SOURCE);
    expect(addLinkPreview(once)).toBe(once);
  });

  it('refuses a page with no title or description to take them from', () => {
    expect(() => addLinkPreview('<html><head><meta name="description" content="x"></head></html>')).toThrow(/title/);
    expect(() => addLinkPreview('<html><head><title>x</title></head></html>')).toThrow(/description/);
  });
});

describe('linkPreviewProblems', () => {
  let docs: string;
  beforeEach(() => {
    docs = mkdtempSync(join(tmpdir(), 'float-og-'));
    mkdirSync(join(docs, 'og'));
    copyFileSync(CARD, join(docs, 'og', 'card.jpg'));
  });
  afterEach(() => rmSync(docs, { recursive: true, force: true }));

  const game = () => addLinkPreview(GAME_SOURCE);

  it('passes the game page with its card on disk, and the holding page with og.jpg', () => {
    expect(linkPreviewProblems(game(), docs)).toEqual([]);
    copyFileSync(resolve(import.meta.dirname, '../../docs/og.jpg'), join(docs, 'og.jpg'));
    expect(linkPreviewProblems(readFileSync(HOLDING, 'utf8'), docs)).toEqual([]);
  });

  it('fails a page with no card at all, naming each part', () => {
    expect(linkPreviewProblems(GAME_SOURCE, docs)).toEqual([
      'no og:title',
      'no og:description',
      'no large-image card (twitter:card summary_large_image)',
      'og:image declared ? × ?, not 1200 × 628',
      'no og:image',
    ]);
  });

  it('fails an empty title or description, and a small card type', () => {
    expect(linkPreviewProblems(game().replace('content="Fintech founder"', 'content="  "'), docs)).toEqual(['no og:title']);
    expect(linkPreviewProblems(game().replace(/(og:description" content=")[^"]*/, '$1'), docs)).toEqual(['no og:description']);
    expect(linkPreviewProblems(game().replace('summary_large_image', 'summary'), docs)).toEqual(['no large-image card (twitter:card summary_large_image)']);
  });

  it('fails a declared size other than 1200 × 628, one side at a time', () => {
    expect(linkPreviewProblems(game().replace('content="1200"', 'content="1201"'), docs)).toEqual(['og:image declared 1201 × 628, not 1200 × 628']);
    expect(linkPreviewProblems(game().replace('content="628"', 'content="627"'), docs)).toEqual(['og:image declared 1200 × 627, not 1200 × 628']);
  });

  it('fails an image that is relative, on another site, the bare site root, or climbs out of it', () => {
    for (const image of ['og/card.jpg', 'https://cdn.example.com/float/og/card.jpg', GAME_URL, `${GAME_URL}../og/card.jpg`]) {
      expect(linkPreviewProblems(game().replace(CARD_URL, image), docs)).toEqual([`og:image ${image} is not an absolute URL on the site (${GAME_URL})`]);
    }
  });

  it('fails an image that is not in the site', () => {
    rmSync(join(docs, 'og', 'card.jpg'));
    expect(linkPreviewProblems(game(), docs)).toEqual([`og:image ${CARD_URL} is not in the site (no og/card.jpg)`]);
  });

  it('fails an image of the wrong size, or not an image, whatever the page declares', () => {
    writeFileSync(join(docs, 'og', 'card.jpg'), jpeg(1200, 627));
    expect(linkPreviewProblems(game(), docs)).toEqual([`og:image ${CARD_URL} is 1200 × 627, not 1200 × 628`]);
    writeFileSync(join(docs, 'og', 'card.jpg'), jpeg(1199, 628));
    expect(linkPreviewProblems(game(), docs)).toEqual([`og:image ${CARD_URL} is 1199 × 628, not 1200 × 628`]);
    writeFileSync(join(docs, 'og', 'card.jpg'), 'not an image');
    expect(linkPreviewProblems(game(), docs)).toEqual([`og:image ${CARD_URL} is not a JPEG or PNG`]);
  });
});

describe('buildSite and the link card (R79)', () => {
  let tmp: string;
  let docs: string;
  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'float-og-build-'));
    docs = join(tmp, 'docs');
    cpSync(resolve(import.meta.dirname, '../../docs'), docs, { recursive: true, filter: (src) => !/[\\/]docs[\\/](play|holding|assets|og)([\\/]|$)/.test(src) });
  });
  afterEach(() => rmSync(tmp, { recursive: true, force: true }));

  it('launched, serves the game at the root with a whole card, its image copied to og/card.jpg', async () => {
    await buildSite({ docsDir: docs, flags: { ...DEFAULT_FLAGS, launch: true }, logLevel: 'silent' });
    const root = readFileSync(join(docs, 'index.html'), 'utf8');
    expect(root).toContain(GAME_MARKER);
    expect(root).toContain(`<meta property="og:image" content="${CARD_URL}">`);
    expect(root.match(/property="og:image"/g)).toHaveLength(1);
    expect(linkPreviewProblems(root, docs)).toEqual([]);
    expect(readFileSync(join(docs, 'og', 'card.jpg'))).toEqual(readFileSync(CARD));
    // The holding page kept for rollback keeps its own card.
    expect(readFileSync(join(docs, 'holding', 'index.html'), 'utf8')).toContain('og.jpg');
  });

  it('before launch, gives the preview the same card and keeps the holding page card at the root', async () => {
    await buildSite({ docsDir: docs, flags: { ...DEFAULT_FLAGS, launch: false }, logLevel: 'silent' });
    expect(readFileSync(join(docs, 'play', 'index.html'), 'utf8')).toContain(`<meta property="og:image" content="${CARD_URL}">`);
    expect(linkPreviewProblems(readFileSync(join(docs, 'index.html'), 'utf8'), docs)).toEqual([]);
  });

  it('fails rather than publish a root page with no whole card', async () => {
    const root = join(docs, 'index.html');
    writeFileSync(root, readFileSync(root, 'utf8').replace(/<meta property="og:image" [^>]*>/, ''));
    await expect(buildSite({ docsDir: docs, flags: { ...DEFAULT_FLAGS, launch: false }, logLevel: 'silent' })).rejects.toThrow(/index\.html: no og:image/);
  });
});
