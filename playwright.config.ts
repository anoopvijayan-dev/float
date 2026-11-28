import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// The cloud container ships Chromium here; never run `playwright install` there.
const PRESET_CHROMIUM = '/opt/pw-browsers/chromium';
const launchOptions = existsSync(PRESET_CHROMIUM) ? { executablePath: PRESET_CHROMIUM } : {};
const PORT = 4173;

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.e2e.ts',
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
  ],
});
