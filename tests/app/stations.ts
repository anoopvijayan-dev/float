// The station list and the notice slot as a player reaches them (R86). In the compact 3D layout the
// station list waits behind the Stations control in the bottom strip, and game-raised items wait in
// the notice slot, one at a time; elsewhere the list is in the page and the items show in full. These
// helpers open what is needed first, through accessible roles and names, with no test hooks (R78).
import { expect, type Locator, type Page } from '@playwright/test';

type How = 'click' | 'tap';

const press = (locator: Locator, how: How) => (how === 'tap' ? locator.tap() : locator.click());

/** The Stations control: drawn only in the compact 3D layout. Its name ends with the total waiting. */
export function stationsControl(page: Page): Locator {
  return page.getByRole('button', { name: /^Stations \d[\d,]* waiting$/ });
}

/** The notice slot's summary: one item by its heading, with how many more wait. */
export function noticeSlot(page: Page): Locator {
  return page.getByRole('status', { name: 'Notices', exact: true });
}

/** Opens the station list where it waits behind the Stations control; elsewhere it is already open. */
export async function openStationList(page: Page, how: How = 'click'): Promise<void> {
  const control = stationsControl(page);
  if (!(await control.isVisible())) return;
  await press(control, how);
  // The list opens as a sheet over the strip, which takes the control out of reach until it closes.
  await expect(page.getByRole('button', { name: 'Close Stations', exact: true })).toBeVisible();
}

/**
 * Opens a station's (or a book's, or hiring's) panel from the list. Where the list waits behind the
 * Stations control, a sheet already open is closed first with its own Close, as a player must, and
 * the list is opened.
 */
export async function openFromList(page: Page, name: string, how: How = 'click'): Promise<void> {
  const open = page.getByRole('button', { name: `Open ${name}`, exact: true });
  if (!(await open.isVisible())) {
    const sheetClose = page.locator('.panel > .sheet-close:visible');
    if ((await sheetClose.count()) > 0) await press(sheetClose.first(), how);
    await openStationList(page, how);
  }
  await press(open, how);
  await expect(page.getByRole('button', { name: `Close ${name}`, exact: true }).first()).toBeVisible();
}

/** Opens the station list and reads it, then puts it away again where it waits behind the control. */
export async function withStationList(page: Page, read: () => Promise<void>, how: How = 'click'): Promise<void> {
  const waits = await stationsControl(page).isVisible();
  if (waits) await openStationList(page, how);
  await read();
  if (waits) await press(page.getByRole('button', { name: 'Close Stations', exact: true }), how);
}

/** Opens the item showing in the notice slot in full. */
export async function openNotice(page: Page, how: How = 'click'): Promise<void> {
  await press(page.getByRole('button', { name: /^Open notice: / }), how);
}

/**
 * Shows the game-raised item with this heading in full: where it waits in the notice slot, it waits
 * until the slot offers it and opens it, closing a station's sheet that covers the slot as a player
 * would; elsewhere it waits until the item itself is shown.
 */
export async function showNotice(page: Page, heading: string, how: How = 'click', timeout = 5000): Promise<void> {
  const inFull = page.getByRole('heading', { name: heading, exact: true });
  const inSlot = page.getByRole('button', { name: `Open notice: ${heading}`, exact: true });
  const sheetClose = page.locator('.panel > .sheet-close:visible');
  await expect(async () => {
    if ((await inFull.isVisible()) || (await inSlot.isVisible())) return;
    if ((await sheetClose.count()) > 0) await press(sheetClose.first(), how);
    throw new Error(`waiting for “${heading}”`);
  }).toPass({ timeout, intervals: [250, 500, 1000] });
  if (!(await inFull.isVisible())) await press(inSlot, how);
  await expect(inFull).toBeVisible();
}
