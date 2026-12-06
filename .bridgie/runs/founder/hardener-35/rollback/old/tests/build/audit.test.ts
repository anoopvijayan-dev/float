import { describe, expect, it } from 'vitest';
import { CSP, auditHtml, transformHoldingPage } from '../../scripts/build.ts';

const meta = `<meta http-equiv="Content-Security-Policy" content="${CSP}">`;
const page = (head: string, body = '') =>
  `<!doctype html><html><head><meta charset="utf-8">${head}</head><body>${body}</body></html>`;

describe('CSP', () => {
  it('allows only the site origin for scripts, styles, images, fonts and connections (R77)', () => {
    expect(CSP).toBe(
      "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; " +
        "connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'",
    );
    expect(CSP).not.toMatch(/unsafe-inline|unsafe-eval|data:|blob:|https?:|\*/);
  });
});

describe('auditHtml', () => {
  it('passes a clean page', () => {
    expect(auditHtml(page(`${meta}<script type="module" src="./assets/a.js"></script>`))).toEqual([]);
  });

  it('fails a page with no CSP', () => {
    expect(auditHtml(page(''))).toEqual(['no Content-Security-Policy meta']);
  });

  it('fails a page whose CSP differs from the policy', () => {
    const weak = `<meta http-equiv="Content-Security-Policy" content="${CSP}; script-src 'unsafe-inline'">`;
    expect(auditHtml(page(weak))).toEqual(['Content-Security-Policy differs from the site policy']);
  });

  it('accepts the http-equiv in any case', () => {
    expect(auditHtml(page(`<meta http-equiv="content-security-policy" content="${CSP}">`))).toEqual([]);
  });

  it('fails when a script or stylesheet comes before the CSP', () => {
    expect(auditHtml(page(`<link rel="stylesheet" href="a.css">${meta}`))).toEqual([
      'Content-Security-Policy meta comes after a script, style or link',
    ]);
    expect(auditHtml(page(`<script src="a.js"></script>${meta}`))).toEqual([
      'Content-Security-Policy meta comes after a script, style or link',
    ]);
  });

  it('fails an inline script, but not a script with a src', () => {
    expect(auditHtml(page(meta, '<script>alert(1)</script>'))).toEqual(['inline <script>']);
    expect(auditHtml(page(meta, '<script type="module">import "./a.js"</script>'))).toEqual(['inline <script>']);
    expect(auditHtml(page(meta, '<script src="./a.js"></script>'))).toEqual([]);
  });

  it('fails a style element and a style attribute', () => {
    expect(auditHtml(page(`${meta}<style>p{}</style>`))).toEqual(['inline <style>']);
    expect(auditHtml(page(meta, '<p style="color:red">x</p>'))).toEqual(['inline style attribute']);
  });

  it('fails inline event handlers and javascript: URLs', () => {
    expect(auditHtml(page(meta, '<button onclick="go()">x</button>'))).toEqual(['inline event handler']);
    expect(auditHtml(page(meta, '<a href="javascript:go()">x</a>'))).toEqual(['javascript: URL']);
  });

  it('fails a script, stylesheet or image from another origin', () => {
    expect(auditHtml(page(meta, '<script src="https://cdn.example/a.js"></script>'))).toEqual([
      'third-party resource: https://cdn.example/a.js',
    ]);
    expect(auditHtml(page(`${meta}<link rel="stylesheet" href="//fonts.example/a.css">`))).toEqual([
      'third-party resource: //fonts.example/a.css',
    ]);
    expect(auditHtml(page(meta, '<img src="http://x.example/a.png">'))).toEqual([
      'third-party resource: http://x.example/a.png',
    ]);
  });

  it('allows links the player chooses and absolute URLs in metadata (R74)', () => {
    const html = page(
      `${meta}<meta property="og:image" content="https://example.github.io/float/og.jpg">`,
      '<a href="https://www.linkedin.com/">profile</a>',
    );
    expect(auditHtml(html)).toEqual([]);
  });

  it('ignores markup inside comments', () => {
    expect(auditHtml(page(meta, '<!-- <script>x</script> -->'))).toEqual([]);
  });

  it('checks noindex only when asked', () => {
    expect(auditHtml(page(meta), { noindex: true })).toEqual(['no robots noindex meta']);
    expect(auditHtml(page(`${meta}<meta name="robots" content="noindex, nofollow">`), { noindex: true })).toEqual([]);
    expect(auditHtml(page(`${meta}<meta name="robots" content="index">`), { noindex: true })).toEqual([
      'no robots noindex meta',
    ]);
  });

  it('fails a page marked noindex when it must be indexable', () => {
    expect(auditHtml(page(`${meta}<meta name="robots" content="noindex">`), { noindex: false })).toEqual([
      'robots noindex on an indexable page',
    ]);
  });

  it('reports every problem', () => {
    expect(auditHtml(page('<style>a{}</style>', '<script>x</script>'))).toEqual([
      'no Content-Security-Policy meta',
      'inline <script>',
      'inline <style>',
    ]);
  });
});

describe('transformHoldingPage', () => {
  const holding = page(
    '<title>Holding</title>\n<style>\n  body { color: red; }\n</style>\n<style>p { margin: 0; }</style>',
    '<img src="garage.jpg">',
  );

  it('moves inline styles to a stylesheet and adds the CSP before it', () => {
    const { html, css } = transformHoldingPage(holding);
    expect(css).toBe('\n  body { color: red; }\n\np { margin: 0; }\n');
    expect(html).not.toContain('<style');
    expect(html).toContain('<link rel="stylesheet" href="holding.css">');
    expect(html.indexOf('Content-Security-Policy')).toBeLessThan(html.indexOf('holding.css'));
    expect(html).toContain('<img src="garage.jpg">');
    expect(auditHtml(html)).toEqual([]);
  });

  it('refuses a media-scoped style block rather than applying it everywhere (sweep seed 20261128)', () => {
    expect(() => transformHoldingPage(page('<style media="(min-width: 720px)">p{}</style>'))).toThrow('<style media=...>');
    expect(transformHoldingPage(page('<style type="text/css">p{}</style>')).css).toBe('p{}\n');
  });

  it('is idempotent', () => {
    const once = transformHoldingPage(holding);
    const twice = transformHoldingPage(once.html);
    expect(twice.html).toBe(once.html);
    expect(twice.css).toBe('');
  });
});

describe('auditHtml attribute values', () => {
  it('decodes character references before comparing the CSP', () => {
    const escaped = CSP.replaceAll("'", '&#39;');
    expect(auditHtml(page(`<meta http-equiv="Content-Security-Policy" content="${escaped}">`))).toEqual([]);
    const hex = CSP.replaceAll("'", '&#x27;');
    expect(auditHtml(page(`<meta http-equiv="Content-Security-Policy" content="${hex}">`))).toEqual([]);
    const named = CSP.replaceAll("'", '&apos;');
    expect(auditHtml(page(`<meta http-equiv="Content-Security-Policy" content="${named}">`))).toEqual([]);
  });

  it('reads single-quoted and unquoted attributes', () => {
    expect(auditHtml(page(`<meta http-equiv='Content-Security-Policy' content="${CSP}">`))).toEqual([]);
    expect(auditHtml(page(`<meta http-equiv=Content-Security-Policy content="${CSP}">`))).toEqual([]);
    expect(auditHtml(page(meta, "<script src='https://cdn.example/a.js'></script>"))).toEqual([
      'third-party resource: https://cdn.example/a.js',
    ]);
  });

  it('flags data: and blob: resources as not from the site origin', () => {
    expect(auditHtml(page(meta, '<img src="data:image/png;base64,AA">'))).toEqual([
      'third-party resource: data:image/png;base64,AA',
    ]);
  });

  it('only counts link rels that fetch', () => {
    expect(auditHtml(page(`${meta}<link rel="canonical" href="https://example.github.io/float/">`))).toEqual([]);
    expect(auditHtml(page(`${meta}<link rel="preconnect" href="https://fonts.example">`))).toEqual([
      'third-party resource: https://fonts.example',
    ]);
  });
});
