// The synthetic check (R82, check.ts) run by test:e2e, so the runner itself sees it work before it
// meets the live site. In the phone (Pixel 7) and desktop projects, the profiles the live check uses:
// - against the launched build of this checkout (/on/, served gzipped as GitHub Pages serves it), it
//   loads within the budgets and plays to the first hire with nothing found;
// - against a tampered copy of that build, it finds every fault planted there: a third-party request
//   (and the console error the CSP raises for it), a missing asset the page asks for, a missing link
//   card image, a cookie, a missed title-screen budget and, on the phone, a bar drawn over the clear
//   area of the 3D view (R85).
// The iPhone project is skipped: the check reads transfer sizes and throttles through the Chromium
// DevTools Protocol, and the live check runs in the phone and desktop profiles only.
// Each tampered copy goes to its own folder under .e2e-site per project, so parallel projects never
// share one.
import { cpSync, readdirSync, rmSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { CHROMIUM_3D_LAUNCH } from '../ui/sheets-check.ts';
import { NO_PROBLEMS, runSyntheticCheck } from './check.ts';

test.use({
  launchOptions: [async ({ browserName }: { browserName: string }, use: (v: object) => Promise<void>) => use(browserName === 'chromium' ? CHROMIUM_3D_LAUNCH : {}), { scope: 'worker' }] as never,
});

const SITE = resolve(import.meta.dirname, '../../.e2e-site');
const PROFILES = ['desktop', 'phone'];
const THIRD_PARTY = 'https://third.example/x.js';
/** Longer than the 3 s title budget, so the title screen misses it on any machine. */
const STALL_MS = 3_200;

const tamperedDir = (project: string) => `synthetic-tampered-${project}`;

/** Makes the tampered copy for one project. Called from the one test that reads it, not a beforeAll:
 * with fullyParallel every worker runs beforeAll, and one could delete the copy another is reading. */
function tamper(project: string): void {
  const dir = join(SITE, tamperedDir(project));
  rmSync(dir, { recursive: true, force: true });
  cpSync(join(SITE, 'on'), dir, { recursive: true });
  rmSync(join(dir, 'og', 'card.jpg'));
  // A same-origin script (allowed by the CSP) that stalls the page, sets a cookie and asks for an asset
  // that is not there.
  writeFileSync(
    join(dir, 'tamper.js'),
    `const until = performance.now() + ${STALL_MS}; while (performance.now() < until) {}\n` +
      "document.cookie = 'probe=1; path=/';\nfetch('./gone.js').catch(() => {});\n",
  );
  const index = join(dir, 'index.html');
  writeFileSync(index, readFileSync(index, 'utf8').replace('<title>', `<link rel="prefetch" href="${THIRD_PARTY}"><script src="./tamper.js"></script><title>`));
  const css = readdirSync(join(dir, 'assets')).filter((f) => /^index-.*\.css$/.test(f));
  expect(css).toHaveLength(1);
  appendFileSync(join(dir, 'assets', css[0]!), '\nhtml[data-scene="3d"] .slim-bar{min-height:60vh !important}\n');
}

// eslint-disable-next-line no-empty-pattern -- Playwright reads the fixtures a hook asks for from its first argument.
test.beforeEach(({}, info) => {
  test.skip(!PROFILES.includes(info.project.name), 'the synthetic check runs in the phone and desktop profiles');
});

test('R82: the synthetic check passes on the launched build: within budgets, to the first hire, with nothing found', async ({ page, context, isMobile, baseURL }) => {
  test.setTimeout(480_000);
  const found = await runSyntheticCheck({ page, context, isMobile, target: `${baseURL}/on/` });
  expect(found).toEqual(NO_PROBLEMS);
});

test('R82: the synthetic check fails on a tampered build: third-party request, console error, missing assets, cookie, missed budget and, on the phone, the clear area covered', async ({ page, context, isMobile, baseURL }, info) => {
  test.setTimeout(180_000);
  tamper(info.project.name);
  const path = `/${tamperedDir(info.project.name)}/`;
  const found = await runSyntheticCheck({ page, context, isMobile, target: `${baseURL}${path}`, playToHire: false });
  expect(found.thirdParty).toEqual([THIRD_PARTY]);
  expect(found.errors.some((e) => e.startsWith('console: ') && e.includes(THIRD_PARTY) && e.includes('Content Security Policy'))).toBe(true);
  expect(found.missing).toContain(`404 ${baseURL}${path}gone.js`);
  expect(found.missing).toContain(`404 ${baseURL}${path}og/card.jpg (og:image)`);
  expect(found.missing).toHaveLength(2);
  expect(found.cookies).toEqual(['probe=1 on 127.0.0.1']);
  expect(found.budgets[0]).toMatch(/^title screen at \d+ ms, budget 3000 ms$/);
  expect(Number(/at (\d+) ms/.exec(found.budgets[0]!)![1])).toBeGreaterThanOrEqual(STALL_MS);
  expect(found.card).toEqual([]);
  if (isMobile) expect(found.overView.join('\n')).toMatch(/slim-bar/);
  else expect(found.overView).toEqual([]);
});
