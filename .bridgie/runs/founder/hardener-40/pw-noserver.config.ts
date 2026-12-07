// Hardener-only: runs pure in-page sweeps without the game server, beside a running full e2e run.
import { defineConfig, devices } from '@playwright/test';
const launchOptions = { executablePath: '/opt/pw-browsers/chromium' };
export default defineConfig({
  testDir: '/home/user/float/.bridgie/worktrees/founder/T41/tests',
  testMatch: ['**/*.sweep.e2e.ts'],
  reporter: 'list',
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], launchOptions } },
    { name: 'iphone-webkit', use: { ...devices['iPhone 13'], launchOptions: {} } },
  ],
});
