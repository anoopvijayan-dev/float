import { CSP, auditHtml, transformHoldingPage } from '/home/user/float/.bridgie/worktrees/founder/T01/scripts/build.ts';
function mulberry32(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const SEED = 20261128, N = 2000; const rand = mulberry32(SEED); const pick = <T,>(x: T[]) => x[Math.floor(rand() * x.length)];
const fails: Record<string, number> = {}; let ex: Record<string, string> = {};
const note = (k: string, html: string) => { fails[k] = (fails[k] ?? 0) + 1; ex[k] ??= html; };
for (let i = 0; i < N; i++) {
  const blocks: string[] = []; const head: string[] = []; const body: string[] = [];
  const open = () => pick(['<style>', '<STYLE>', '<style type="text/css">', '<style media="(min-width: 720px)">', '<style nonce="x">']);
  const close = () => pick(['</style>', '</STYLE>']);
  const nh = Math.floor(rand() * 5);
  for (let j = 0; j < nh; j++) {
    if (rand() < 0.5) { const css = pick(['', ' p{a:b} ', '\n  body { x: y; }\n', 'a>b{c:d}', '@media (x){p{}}', '/* <b> */']); blocks.push(css); head.push(open() + css + close() + pick(['', '\n', '  \n'])); }
    else head.push(pick(['<meta name="a" content="b">', '<title>T</title>', '<meta property="og:image" content="https://x.example/og.jpg">', '<link rel="canonical" href="https://x.example/">']));
  }
  body.push(pick(['<p>hi</p>', '<img src="garage.jpg" alt="a > b">', '<main><h1>x</h1></main>']));
  const charset = pick(['<meta charset="utf-8">', '<META CHARSET=utf-8>', '']);
  const preCsp = rand() < 0.2 ? `<meta http-equiv="Content-Security-Policy" content="${CSP}">` : '';
  const src = `<!doctype html><html><head>${charset}${preCsp}${head.join('')}</head><body>${body.join('')}</body></html>`;
  let out; try { out = transformHoldingPage(src); } catch (e) { note('throws:' + String(e), src); continue; }
  const probs = auditHtml(out.html); if (probs.length) note('audit:' + probs.join(','), src);
  if (out.html.slice(out.html.indexOf('<body>')) !== src.slice(src.indexOf('<body>'))) note('body changed', src);
  const want = blocks.length ? blocks.join('\n') + '\n' : '';
  if (out.css !== want) note('css mismatch', src);
  if ((out.html.match(/Content-Security-Policy/g) ?? []).length !== 1) note('csp count', src);
  const again = transformHoldingPage(out.html); if (again.html !== out.html || again.css !== '') note('not idempotent', src);
  if (/<style[^>]*media=/i.test(src)) note('INFO media-scoped style flattened', src);
}
console.log(`seed ${SEED} pages ${N}`, JSON.stringify(fails, null, 1)); for (const [k, v] of Object.entries(ex)) console.log('--', k, '\n', v.slice(0, 300));
