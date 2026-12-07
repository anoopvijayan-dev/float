const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2], out = process.argv[3], scale = Number(process.argv[4] || 1);
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', f.endsWith('.js') ? 'text/javascript' : 'text/html'); r.end(b); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: scale });
  p.on('console', m => console.log('console:', m.text())); p.on('pageerror', e => console.log('error:', e.message));
  await p.goto(`http://localhost:${srv.address().port}/scene.html`);
  await p.waitForFunction(() => window.__done, null, { timeout: 60000 });
  await p.waitForTimeout(300);
  await p.locator('#wrap').screenshot({ path: out });
  await b.close(); srv.close();
});
