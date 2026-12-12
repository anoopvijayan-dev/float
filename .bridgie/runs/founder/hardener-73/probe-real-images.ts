// Probe: imageSize against a real encoder (Chromium screenshots), seed 39, 150 random viewport sizes, JPEG and PNG.
import { existsSync } from 'node:fs';
import { chromium } from '/home/user/float/.bridgie/worktrees/founder/T39/node_modules/@playwright/test/index.mjs';
import { imageSize } from '/home/user/float/.bridgie/worktrees/founder/T39/scripts/build.ts';

let s = 39;
const r = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const P = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(existsSync(P) ? { executablePath: P } : {});
const page = await browser.newPage();
await page.setContent('<body style="margin:0;background:linear-gradient(red,blue)"><h1>x</h1></body>');
let bad = 0;
const N = 150;
for (let i = 0; i < N; i++) {
  const width = i === 0 ? 1200 : 1 + Math.floor(r() * 2400);
  const height = i === 0 ? 628 : 1 + Math.floor(r() * 2400);
  await page.setViewportSize({ width, height });
  for (const type of ['jpeg', 'png'] as const) {
    const got = imageSize(await page.screenshot({ type, ...(type === 'jpeg' ? { quality: 1 + Math.floor(r() * 100) } : {}) }));
    if (got?.width !== width || got?.height !== height) {
      bad++;
      console.log('MISMATCH', type, width, height, got);
    }
  }
}
await browser.close();
console.log(`seed 39: ${N * 2} real images, ${bad} mismatches`);
