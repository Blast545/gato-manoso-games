// Plays Brass through the screen, tapping whatever is on offer.

import type { Locator, Page } from '@playwright/test';

export const errors: string[] = [];

export function watchErrors(page: Page): void {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    // A connection that is cut on purpose is reported by the browser itself.
    if (m.type() === 'error' && !m.text().includes('WebSocket')) errors.push(m.text());
  });
}

let turn = 0;
/** A different choice each time, but the same ones in every run. */
const pick = (n: number): number => {
  turn = (turn * 1103515245 + 12345) & 0x7fffffff;
  // The low bits of this sequence repeat quickly.
  return (turn >> 12) % n;
};

async function tapOne(options: Locator): Promise<boolean> {
  const n = await options.count();
  if (n === 0) return false;
  // Links and tiles overlap on the map; what counts is that the tap arrives.
  await options.nth(pick(n)).dispatchEvent('click');
  return true;
}

/** Make one tap for the person at this screen; false when there is nothing to do. */
export async function humanStep(page: Page): Promise<boolean> {
  for (const id of ['waiting', 'game-over']) {
    if (await page.getByTestId(id).isVisible()) return false;
  }
  for (const id of ['end-turn', 'enough']) {
    if (await page.getByTestId(id).isVisible()) {
      await page.getByTestId(id).click();
      return true;
    }
  }
  if (await tapOne(page.locator('.target'))) return true;
  // Online, the game can end since the check above: never tap "Leave" on the result.
  if (await tapOne(page.locator('.choices button:not(.over *)'))) return true;
  if (await page.getByTestId('action-pass').isVisible()) {
    // Loans and scouting are always there, and would crowd out the rest.
    const open = '.action:not(.refused):not([data-testid=action-scout])';
    if (await tapOne(page.locator(`${open}:not([data-testid=action-loan])`))) return true;
    if (await tapOne(page.locator(open))) return true;
    await page.getByTestId('action-pass').click();
    return true;
  }
  return tapOne(page.locator('.hand .card:not(:disabled)'));
}
