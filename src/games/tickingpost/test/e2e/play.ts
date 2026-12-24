// Plays The Ticking Post through the screen. The person here only calls what
// the pencil marks leave possible.

import type { Page } from '@playwright/test';

export const errors: string[] = [];

export function watchErrors(page: Page): void {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    // A connection that is cut on purpose is reported by the browser itself.
    if (m.type() === 'error' && !m.text().includes('WebSocket')) errors.push(m.text());
  });
}

/** Make one move for the person at this screen; false when it is not their turn. */
export async function humanStep(page: Page): Promise<boolean> {
  if (!(await page.getByTestId('prompt').isVisible())) return false;
  const tie = page.locator('.tie-here').first();
  if (await tie.isVisible()) {
    await tie.click();
    return true;
  }
  for (const button of ['wait', 'finish-']) {
    const found = page.locator(`[data-testid^="${button}"]`).first();
    if (await found.isVisible()) {
      await found.click();
      return true;
    }
  }
  // The cog with the fewest numbers left.
  const targets = page.locator('.cog.target');
  const marks = await page.locator('.cell:has(.cog.target) .caption').allTextContents();
  const room = marks.map((m) => (m === '' ? 99 : /^\d+$/.test(m) ? 0 : 5));
  const order = room.map((r, i) => ({ r, i })).sort((a, b) => a.r - b.r);
  for (const { i } of order.slice(0, 12)) {
    await targets.nth(i).click();
    const likely = page.locator('.number:not(.ruled-out)').first();
    if (await likely.isVisible()) {
      await likely.click();
      return true;
    }
    await page.getByTestId('cancel').click();
  }
  await targets.first().click();
  await page.locator('.number').first().click();
  return true;
}
