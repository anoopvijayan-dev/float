// Seeded sweep over the page audit (R74, R77): pages are generated with known labels (which
// elements fetch from another origin, where the CSP sits), so the expected problems come from the
// generator and not from the code under test. The hardener's first run of this sweep (seed
// 20261128) found that a CSP meta in <body>, srcset, poster, object data, base href, meta refresh,
// backslash and tab-split URLs, and a '>' inside a quoted attribute all passed the audit.
import { describe, expect, it } from 'vitest';
import { CSP, auditHtml } from '../../scripts/build.ts';

const SEED = 20261128;
const PAGES = 2000;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LOCAL = ['./assets/a.js', 'assets/b-12345678.js', '/float/og.jpg', 'garage.jpg', '?v=1', 'x/../y.png', 'a%20b.png'];
// [as written in the attribute (entities allowed), as the audit reports it after decoding]
const FOREIGN: [string, string][] = [
  ['https://cdn.example/a.js', 'https://cdn.example/a.js'],
  ['//cdn.example/a.js', '//cdn.example/a.js'],
  ['\\\\cdn.example/a.js', '\\\\cdn.example/a.js'],
  ['HTTP://X.EXAMPLE/a', 'HTTP://X.EXAMPLE/a'],
  ['  https://pad.example/a', '  https://pad.example/a'],
  ['data:image/png;base64,AA', 'data:image/png;base64,AA'],
  ['blob:https://x.example/1', 'blob:https://x.example/1'],
  ['ht&#9;tps://tab.example/a', 'ht\ttps://tab.example/a'],
  ['https&#58;//colon.example/a', 'https://colon.example/a'],
  ['https:/\\one.example/a', 'https:/\\one.example/a'],
];

type Slot = { kind: string; fetches: boolean; head: boolean };
const SLOTS: Slot[] = [
  { kind: 'script', fetches: true, head: true },
  { kind: 'stylesheet', fetches: true, head: true },
  { kind: 'preload', fetches: true, head: true },
  { kind: 'canonical', fetches: false, head: true },
  { kind: 'og', fetches: false, head: true },
  { kind: 'img', fetches: true, head: false },
  { kind: 'srcset', fetches: true, head: false },
  { kind: 'poster', fetches: true, head: false },
  { kind: 'iframe', fetches: true, head: false },
  { kind: 'anchor', fetches: false, head: false },
];

function sweepPage(rand: () => number) {
  const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];
  const kase = (s: string) => (rand() < 0.3 ? s.toUpperCase() : s);
  const attr = (name: string, value: string) => {
    const q = rand();
    if (q < 0.5 || /[\s"'>]/.test(value)) return `${kase(name)}="${value}"`;
    if (q < 0.8) return `${kase(name)}='${value}'`;
    return `${kase(name)}=${value}`;
  };
  const decoy = () => (rand() < 0.3 ? ` ${attr('title', 'a>b')}` : '');

  const head: string[] = [];
  const body: string[] = [];
  const expected: string[] = [];
  const n = 1 + Math.floor(rand() * 6);
  for (let i = 0; i < n; i++) {
    const slot = pick(SLOTS);
    const foreign = rand() < 0.4;
    // In a srcset whitespace ends the URL, so only whitespace-free spellings stay one URL there.
    const pool = slot.kind === 'srcset' ? FOREIGN.filter(([, r]) => !/\s/.test(r)) : FOREIGN;
    const [written, reported] = foreign ? pick(pool) : [pick(LOCAL), ''];
    const t = kase;
    const el = {
      script: `<${t('script')}${decoy()} ${attr('src', written)}></script>`,
      stylesheet: `<${t('link')}${decoy()} ${attr('rel', 'stylesheet')} ${attr('href', written)}>`,
      preload: `<${t('link')} ${attr('rel', 'modulepreload')}${decoy()} ${attr('href', written)}>`,
      canonical: `<${t('link')} ${attr('rel', 'canonical')} ${attr('href', written)}>`,
      og: `<${t('meta')} ${attr('property', 'og:image')} ${attr('content', written)}>`,
      img: `<${t('img')}${decoy()} ${attr('src', written)} ${attr('alt', 'x')}>`,
      srcset: `<${t('img')} ${attr('srcset', `${written} 1x, garage.jpg 2x`)}>`,
      poster: `<${t('video')}${decoy()} ${attr('poster', written)}></video>`,
      iframe: `<${t('iframe')} ${attr('src', written)}></iframe>`,
      anchor: `<${t('a')} ${attr('href', written)}>link</a>`,
    }[slot.kind]!;
    (slot.head ? head : body).push(el);
    if (foreign && slot.fetches) expected.push(`third-party resource: ${reported}`);
  }
  if (rand() < 0.2) body.push(`<!-- <script src="https://commented.example/a.js"></script> -->`);

  const meta = `<meta ${attr('http-equiv', 'Content-Security-Policy')} content="${CSP}">`;
  const where = rand();
  const problems: string[] = [];
  let html: string;
  if (where < 0.1) {
    html = `<!doctype html><html><head><meta charset="utf-8">${head.join('')}</head><body>${meta}${body.join('')}</body></html>`;
    if (head.some((h) => /^<(script|link)/i.test(h))) problems.push('Content-Security-Policy meta comes after a script, style or link');
    problems.push('Content-Security-Policy meta is not in <head>');
  } else if (where < 0.2) {
    html = `<!doctype html><html><head><meta charset="utf-8">${head.join('')}</head><body>${body.join('')}</body></html>`;
    problems.push('no Content-Security-Policy meta');
  } else {
    html = `<!doctype html><html><head><meta charset="utf-8">${meta}${head.join('')}</head><body>${body.join('')}</body></html>`;
  }
  return { html, expected: [...problems, ...expected] };
}

describe(`auditHtml seeded sweep (seed ${SEED}, ${PAGES} pages)`, () => {
  it('reports exactly the generator-labelled problems on every page', () => {
    const rand = mulberry32(SEED);
    const mismatches: string[] = [];
    let thirdParty = 0;
    for (let i = 0; i < PAGES; i++) {
      const { html, expected } = sweepPage(rand);
      thirdParty += expected.filter((e) => e.startsWith('third-party')).length;
      const got = auditHtml(html);
      if (JSON.stringify([...got].sort()) !== JSON.stringify([...expected].sort())) {
        mismatches.push(`page ${i}: expected ${JSON.stringify(expected)} got ${JSON.stringify(got)}\n  ${html}`);
      }
    }
    expect(mismatches.slice(0, 5)).toEqual([]);
    expect(thirdParty).toBeGreaterThan(500);
  });
});

describe('auditHtml cases the sweep found', () => {
  const meta = `<meta http-equiv="Content-Security-Policy" content="${CSP}">`;
  const page = (head: string, body = '') => `<!doctype html><html><head><meta charset="utf-8">${meta}${head}</head><body>${body}</body></html>`;

  it('fails a CSP meta in <body>, which browsers ignore', () => {
    expect(auditHtml(`<html><head><meta charset="utf-8"></head><body>${meta}</body></html>`)).toEqual([
      'Content-Security-Policy meta is not in <head>',
    ]);
  });

  it('fails a base href or meta refresh to another origin', () => {
    expect(auditHtml(page('<base href="https://x.example/">'))).toEqual(['third-party resource: https://x.example/']);
    expect(auditHtml(page('<meta http-equiv="refresh" content="0; url=https://x.example/">'))).toEqual([
      'third-party resource: https://x.example/',
    ]);
  });

  it('fails an object data URL from another origin', () => {
    expect(auditHtml(page('', '<object data="https://x.example/a"></object>'))).toEqual(['third-party resource: https://x.example/a']);
  });

  it('catches a javascript: URL split by a tab', () => {
    expect(auditHtml(page('', '<a href="java&#9;script:go()">x</a>'))).toEqual(['javascript: URL']);
  });
});
