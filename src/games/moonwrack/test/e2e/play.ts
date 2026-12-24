// Plays Moonwrack through the screen, tapping whatever is on offer.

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
  await options.nth(pick(n)).dispatchEvent('click');
  return true;
}

/** Make one tap for the person at this screen; false when there is nothing to do. */
export async function humanStep(page: Page): Promise<boolean> {
  if (await page.getByTestId('game-over').isVisible()) return false;
  const dialog = page.getByRole('dialog');
  if (await dialog.isVisible()) {
    for (const choice of await dialog.locator('.choice').all()) await tapOne(choice.locator('button'));
    if (await tapOne(dialog.locator('.do.primary:not(:disabled)'))) return true;
    if (await tapOne(dialog.locator('.do:not(:disabled)'))) return true;
    await page.keyboard.press('Escape');
    return true;
  }
  if (await page.getByTestId('pack').isVisible()) {
    if (!(await page.getByTestId('set-out').isVisible())) return false;
    await tapOne(page.locator('.pack .tile:enabled'));
    await page.getByTestId('set-out').click();
    return true;
  }
  if (!(await page.getByTestId('prompt').isVisible())) return false;
  const brace = page.getByTestId('brace');
  if (pick(3) === 0 && (await brace.isVisible())) return tapOne(brace);
  if (await tapOne(page.locator('.tile.ready'))) return true;
  const more = page.locator('.tabs button:not(.active):has(.count)');
  if (await tapOne(more)) return true;
  if (await tapOne(brace)) return true;
  await page.getByTestId('retire').click();
  return true;
}
