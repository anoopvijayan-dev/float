// Draws site/og/card.jpg, the root page's 1200 × 628 link-preview image (R79), from site/og/card.html.
// Run by hand after changing the card: node tests/synthetic/draw-card.ts
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { CARD_HEIGHT, CARD_WIDTH } from '../../scripts/build.ts';

const PRESET_CHROMIUM = '/opt/pw-browsers/chromium';
const dir = resolve(import.meta.dirname, '../../site/og');

const browser = await chromium.launch(existsSync(PRESET_CHROMIUM) ? { executablePath: PRESET_CHROMIUM } : {});
try {
  const page = await browser.newPage({ viewport: { width: CARD_WIDTH, height: CARD_HEIGHT }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(resolve(dir, 'card.html')).href);
  await page.screenshot({ path: resolve(dir, 'card.jpg'), type: 'jpeg', quality: 86 });
} finally {
  await browser.close();
}
