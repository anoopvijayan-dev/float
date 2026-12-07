import { existsSync } from 'node:fs';
import { defineConfig, devices, webkit } from '@playwright/test';

// The cloud container ships Chromium here; never run `playwright install` there.
const PRESET_CHROMIUM = '/opt/pw-browsers/chromium';
const launchOptions = existsSync(PRESET_CHROMIUM) ? { executablePath: PRESET_CHROMIUM } : {};
const PORT = 4173;

// R2 names LinkedIn's in-app browser on iOS, which is WKWebView: an iPhone profile with its user
// agent. On real WebKit when a WebKit build is installed; FLOAT_REQUIRE_WEBKIT=1 makes a missing one
// an error rather than a fallback. Without it, the same iPhone profile runs on Chromium, which checks
// layout, touch and the user agent but not the WebKit engine.
const IPHONE = devices['iPhone 13'];
const LINKEDIN_IOS_UA = `${IPHONE.userAgent} [LinkedInApp]`;
const hasWebKit = existsSync(webkit.executablePath());
if (!hasWebKit && process.env.FLOAT_REQUIRE_WEBKIT === '1') {
  throw new Error(`FLOAT_REQUIRE_WEBKIT=1 but no WebKit build at ${webkit.executablePath()}`);
}
const iphone = hasWebKit
  ? // Its own launch options: the top-level ones point at the Chromium build.
    { name: 'iphone-webkit', use: { ...IPHONE, userAgent: LINKEDIN_IOS_UA, launchOptions: {} } }
  : { name: 'iphone-chromium', use: { ...IPHONE, browserName: 'chromium' as const, userAgent: LINKEDIN_IOS_UA, launchOptions } };

export default defineConfig({
  testDir: 'tests',
  // tests/e2e/ holds the end-to-end specs named by task; the rest sit beside the units they cover.
  testMatch: ['**/*.e2e.ts', 'e2e/**/*.spec.ts'],
  globalSetup: './tests/build/global-setup.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${PORT}`, launchOptions },
  webServer: {
    command: `node tests/build/static-server.ts .e2e-site ${PORT}`,
    url: `http://127.0.0.1:${PORT}/healthz`,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], launchOptions } },
    { name: 'phone', use: { ...devices['Pixel 7'], launchOptions } },
    iphone,
  ],
});
