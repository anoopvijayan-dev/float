// The built site in a real browser (R77, R80): every page loads with no console errors, no CSP
// violations, no missing assets and no request to another origin; the CSP blocks inline script
// and eval; the preview is noindex and the launched root is not.
import { expect, test, type Page } from '@playwright/test';

const HOLDING_HEADLINE = 'Start a payments company in a garage.';

async function open(page: Page, path: string) {
  const problems: string[] = [];
  page.on('console', (m) => {
    // The holding page has no icon, so the browser asks for /favicon.ico at the host root.
    if (m.location().url.endsWith('/favicon.ico')) return;
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`console ${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('request', (r) => {
    if (new URL(r.url()).origin !== new URL(page.url() === 'about:blank' ? r.url() : page.url()).origin) {
      problems.push(`other origin: ${r.url()}`);
    }
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) problems.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  const response = await page.goto(path, { waitUntil: 'networkidle' });
  expect(response?.status()).toBe(200);
  return problems;
}

async function robots(page: Page) {
  return page.locator('meta[name="robots"]').getAttribute('content', { timeout: 1000 }).catch(() => null);
}

test.describe('launch flag off', () => {
  test('the root still serves the holding page, styled, under the CSP', async ({ page }) => {
    const problems = await open(page, '/off/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HOLDING_HEADLINE);
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(11, 13, 16)');
    expect(await page.locator('meta[http-equiv="Content-Security-Policy"]').count()).toBe(1);
    await expect(page.locator('img').first()).toHaveJSProperty('complete', true);
    expect(await page.locator('img').first().evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  });

  test('the game is at /play/, noindex, and loads cleanly', async ({ page }) => {
    const problems = await open(page, '/off/play/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fintech founder');
    await expect(page.getByText('Preview build. Not launched yet.')).toBeVisible();
    expect(await robots(page)).toBe('noindex, nofollow');
    expect(problems).toEqual([]);
  });

  test('the CSP blocks inline script, eval and other origins on /play/', async ({ page }) => {
    const problems = await open(page, '/off/play/');
    const result = await page.evaluate(async () => {
      const s = document.createElement('script');
      s.textContent = 'window.__inlineRan = true';
      document.head.append(s);
      let fetchBlocked = false;
      try {
        await fetch('https://example.com/');
      } catch {
        fetchBlocked = true;
      }
      return { inlineRan: (window as { __inlineRan?: boolean }).__inlineRan === true, fetchBlocked };
    });
    expect(result).toEqual({ inlineRan: false, fetchBlocked: true });
    await page.addScriptTag({ url: './eval-probe.js' });
    const probe = await page.evaluate(() => {
      const w = window as { __evalRan?: boolean; __evalBlocked?: boolean };
      return { ran: w.__evalRan === true, blocked: w.__evalBlocked === true };
    });
    expect(probe).toEqual({ ran: false, blocked: true });
    // The blocked attempts are reported as CSP violations, which proves the policy is in force.
    expect(problems.some((p) => p.includes('CSP violation: script-src'))).toBe(true);
    expect(problems.some((p) => p.includes('CSP violation: connect-src'))).toBe(true);
  });

  test('the browser sets no cookies', async ({ page, context }) => {
    await open(page, '/off/play/');
    await open(page, '/off/');
    expect(await context.cookies()).toEqual([]);
  });

  test('the CSP blocks inline script on the holding page at the root', async ({ page }) => {
    const problems = await open(page, '/off/');
    const inlineRan = await page.evaluate(() => {
      const s = document.createElement('script');
      s.textContent = 'window.__inlineRan = true';
      document.head.append(s);
      return (window as { __inlineRan?: boolean }).__inlineRan === true;
    });
    expect(inlineRan).toBe(false);
    // The violation event is reported after the blocked script, so wait for it.
    await expect.poll(() => problems.some((p) => p.includes('CSP violation: script-src'))).toBe(true);
  });
});

test.describe('launch flag on', () => {
  test('the root serves the game, indexable, and loads cleanly', async ({ page }) => {
    const problems = await open(page, '/on/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fintech founder');
    await expect(page.getByText('Preview build. Not launched yet.')).toHaveCount(0);
    expect(await robots(page)).toBeNull();
    expect(problems).toEqual([]);
  });

  test('the holding page stays at /holding/ with its styles and image, under the CSP', async ({ page }) => {
    const problems = await open(page, '/on/holding/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HOLDING_HEADLINE);
    // The externalised stylesheet applied: the page background is the holding page's own colour.
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(11, 13, 16)');
    expect(await page.locator('img').first().evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    expect(await page.locator('meta[http-equiv="Content-Security-Policy"]').count()).toBe(1);
    expect(problems).toEqual([]);
  });

  test('the preview path is gone after launch', async ({ page }) => {
    const response = await page.goto('/on/play/');
    expect(response?.status()).toBe(404);
  });
});
