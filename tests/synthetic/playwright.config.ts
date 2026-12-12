// The synthetic check (R82): a phone and a desktop profile play the game at FLOAT_SYNTHETIC_URL (the
// live site, from .github/workflows/synthetic.yml) to the first hire. Without that variable it plays
// the launched build of this checkout, served locally the way GitHub Pages serves it, so the check
// itself can be tried before it meets the live site:
//   npx playwright test -c tests/synthetic/playwright.config.ts
// No retries: a console error or a third-party request that shows up once is a failure.
import { defineConfig, devices } from '@playwright/test';
import { CHROMIUM_3D_LAUNCH } from '../ui/sheets-check.ts';

const PORT = 4174;
const live = process.env.FLOAT_SYNTHETIC_URL;
if (live === undefined || live === '') process.env.FLOAT_SYNTHETIC_URL = `http://127.0.0.1:${PORT}/on/`;

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.synthetic.ts',
  forbidOnly: true,
  retries: 0,
  workers: 2,
  reporter: [['list'], ['html', { open: 'never', outputFolder: '../../playwright-report/synthetic' }]],
  outputDir: '../../test-results/synthetic',
  use: { launchOptions: CHROMIUM_3D_LAUNCH, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  ...(live === undefined || live === ''
    ? {
        globalSetup: '../build/global-setup.ts',
        webServer: {
          command: `node tests/build/static-server.ts .e2e-site ${PORT}`,
          cwd: '../..',
          url: `http://127.0.0.1:${PORT}/healthz`,
          reuseExistingServer: false,
        },
      }
    : {}),
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
});
