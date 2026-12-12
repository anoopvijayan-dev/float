// The staff board on the garage wall (R55), in Chromium with WebGL2 on SwiftShader, as
// desktop-3d.spec.ts runs the garage. Once a station is staffed the board hangs on the right-hand
// wall; standing at settlement, a click where the board is drawn opens the staff board panel.
// Where it is drawn is worked out here from the same numbers the scene uses (the board's spot, the
// settlement station's standing pose and the default field of view), so the page needs no test
// hooks (R78).
import { existsSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { BOARD_SPOT } from '../../src/view3d/board.ts';
import { EYE_HEIGHT } from '../../src/view3d/camera.ts';
import { placement } from '../../src/view3d/stations.ts';
import { openFromList, showNotice } from '../app/stations.ts';

const PRESET_CHROMIUM = '/opt/pw-browsers/chromium';

test.use({
  launchOptions: {
    ...(existsSync(PRESET_CHROMIUM) ? { executablePath: PRESET_CHROMIUM } : {}),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  },
});

test.skip(({ isMobile }) => isMobile, 'desktop controls: keyboard and mouse (R5)');

const tutorialCard = (page: Page) => page.getByRole('complementary', { name: /^(Your first day|Review a payment|Respond to a chargeback|Run settlement)$/ });
const prompt = (page: Page) => page.getByRole('status', { name: 'Garage' });
/** The default field of view (settings-store.ts). */
const FOV = 75;

/** Where on the page the board's middle is drawn from where the player stands at settlement. */
async function boardOnScreen(page: Page): Promise<{ x: number; y: number }> {
  const size = page.viewportSize();
  if (size === null) throw new Error('no viewport');
  const stand = placement('settlement').stand;
  const camera = new PerspectiveCamera(FOV, size.width / size.height, 0.05, 30);
  camera.rotation.order = 'YXZ';
  camera.position.set(stand.x, EYE_HEIGHT, stand.z);
  camera.rotation.set(stand.pitch, stand.yaw, 0);
  camera.updateMatrixWorld();
  const ndc = new Vector3(BOARD_SPOT.x - 0.01, BOARD_SPOT.y, BOARD_SPOT.z).project(camera);
  expect(MathUtils.clamp(ndc.x, -0.95, 0.95)).toBe(ndc.x);
  return { x: ((ndc.x + 1) / 2) * size.width, y: ((1 - ndc.y) / 2) * size.height };
}

test('the staff board hangs on the wall once a station is staffed, and a click on it opens the board (R55)', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  // Reduced motion (R11): picking a station cuts to its spot instead of gliding there, so the click
  // below lands from the standing pose. The prompt names the station before a glide ends, and on
  // SwiftShader under load a glide can still be under way when the click comes.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/off/play/');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('img', { name: 'The garage, seen in first person' })).toBeVisible();
  await showNotice(page, 'Your first day');
  await page.getByRole('button', { name: 'Start the tutorial' }).click();
  await showNotice(page, 'Review a payment', 'click', 40_000);
  await expect(tutorialCard(page)).toHaveAccessibleName('Review a payment');
  await page.getByRole('button', { name: 'Show me' }).click();
  await page.getByRole('region', { name: 'Authorisation queue' }).getByRole('article').first().getByRole('button', { name: 'Approve' }).click();
  await openFromList(page, 'Settlement');
  await page.getByRole('region', { name: 'Settlement' }).getByRole('button', { name: 'Run settlement' }).click();
  await page.getByRole('button', { name: 'Close Settlement' }).click();

  // Before anyone is hired, a click where the board would hang opens nothing.
  await page.keyboard.press('3');
  await expect(page.getByRole('region', { name: 'Settlement' })).toBeVisible();
  await page.getByRole('button', { name: 'Close Settlement' }).click();
  const at = await boardOnScreen(page);
  await page.mouse.click(at.x, at.y);
  await expect(page.getByRole('region', { name: 'Staff board' })).toBeHidden();
  await page.keyboard.press('Escape');
  // That click captured the pointer; Esc lets it go and pauses, and Resume plays on.
  // The lost lock also asks for the menu 100 ms later (main.ts onEscape), so a Resume inside that
  // window is undone; resume until the menu stays shut.
  const resume = page.getByRole('button', { name: 'Resume' });
  const paused = page.getByRole('dialog', { name: 'Paused' });
  await expect(async () => {
    if (await resume.isVisible()) await resume.click();
    await page.waitForTimeout(300);
    await expect(paused).toBeHidden({ timeout: 100 });
  }).toPass({ timeout: 10_000 });

  await showNotice(page, 'Respond to a chargeback', 'click', 180_000);
  await expect(tutorialCard(page)).toHaveAccessibleName('Respond to a chargeback');
  await page.getByRole('button', { name: 'Show me' }).click();
  await page.getByRole('region', { name: 'Disputes' }).getByRole('button', { name: 'Accept' }).first().click();
  await showNotice(page, 'Make your first hire', 'click', 30_000);
  const hirePrompt = page.getByRole('complementary', { name: 'Make your first hire' });
  await hirePrompt.getByRole('button', { name: 'Choose a hire' }).click();
  const first = page.getByRole('region', { name: 'Hiring' }).getByRole('region', { name: 'Payments analyst' }).getByRole('article').first();
  const name = (await first.getByRole('heading').textContent()) ?? '';
  await first.getByRole('button', { name: `Hire ${name} as payments analyst` }).click();
  await page.getByRole('button', { name: 'Close Hiring' }).click();

  // Now the board hangs there: standing at settlement, a click on it opens the staff board panel.
  await page.keyboard.press('3');
  await expect(page.getByRole('region', { name: 'Settlement' })).toBeVisible();
  await page.getByRole('button', { name: 'Close Settlement' }).click();
  await expect(prompt(page)).toHaveText('Settlement: press E or click to open it.');
  await page.mouse.click(at.x, at.y);
  const board = page.getByRole('region', { name: 'Staff board' });
  await expect(board).toBeVisible();
  await expect(board.getByRole('article', { name: 'Authorisation queue' }).getByText(`Staffed by ${name} (payments analyst).`)).toBeVisible();
  await page.getByRole('button', { name: 'Close Staff board' }).click();
  await expect(board).toBeHidden();
  expect(errors).toEqual([]);
});
