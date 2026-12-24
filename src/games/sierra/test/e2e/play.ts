// Plays Sierra Mansa through the screen, tapping whatever is on offer.

import type { Locator, Page } from '@playwright/test';

export const errors: string[] = [];

export function watchErrors(page: Page): void {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    // A connection that is cut on purpose is reported by the browser itself.
    if (m.type() === 'error' && !m.text().includes('WebSocket')) errors.push(m.text());
  });
}

let taps = 0;

async function tapOne(options: Locator): Promise<boolean> {
  const n = await options.count();
  if (n === 0) return false;
  taps += 7;
  // Hexes overlap their neighbors' corners; what counts is that the tap arrives.
  await options.nth(taps % n).dispatchEvent('click');
  return true;
}

/** Make one tap for the person at this screen; false when there is nothing to do. */
export async function humanStep(page: Page): Promise<boolean> {
  for (const id of ['waiting', 'game-over']) {
    if (await page.getByTestId(id).isVisible()) return false;
  }
  for (const id of ['end-turn', 'lay']) {
    if (await page.getByTestId(id).isVisible()) {
      await page.getByTestId(id).click();
      return true;
    }
  }
  if (await tapOne(page.locator('.trail > .lot:not(:disabled)'))) return true;
  if (await tapOne(page.locator('.board .target'))) return true;
  if (await page.getByTestId('release').isVisible()) {
    await page.getByTestId('release').click();
    return true;
  }
  return false;
}
