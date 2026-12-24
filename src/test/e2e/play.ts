// Playing the game through its real buttons, for the end-to-end tests.

import type { Page } from '@playwright/test';

export const errors: string[] = [];

export function watchErrors(page: Page): void {
  errors.length = 0;
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
}

/** Skip the pauses that let a person follow the bots. */
export async function fastBots(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('swu-speed', 'fast'));
}

/** Take one human UI step; returns false when the game is over. */
export async function humanStep(page: Page): Promise<boolean> {
  if (await page.getByTestId('gameover').isVisible()) return false;
  if (await page.getByTestId('waiting').isVisible().catch(() => false)) {
    await page.waitForTimeout(120);
    return true;
  }
  // Priority-ordered controls; every branch drives the game forward.
  const comboPicker = page.getByTestId('combo-picker');
  if (await comboPicker.isVisible().catch(() => false)) {
    await page.getByTestId('combo-0').click();
    return true;
  }
  const keepPower = page.getByRole('button', { name: 'Keep my power' });
  if (await keepPower.isVisible().catch(() => false)) {
    await keepPower.click();
    return true;
  }
  const begin = page.getByTestId('begin-conquest');
  if (await begin.isVisible().catch(() => false)) {
    await begin.click();
    return true;
  }
  const endConquest = page.getByTestId('end-conquest');
  if (await endConquest.isVisible().catch(() => false)) {
    // Conquer one highlighted region per turn when possible, then stop.
    const highlighted = page.locator('g[data-hl="1"] .tap').first();
    if (await highlighted.isVisible().catch(() => false)) {
      await highlighted.click();
      // A variant sheet may open: take the first option.
      const sheet = page.locator('.sheet button.big').first();
      if (await sheet.isVisible().catch(() => false)) {
        await sheet.click();
      }
      // Whether the tap conquered or just explained an illegal move, stop now.
      const still = await endConquest.isVisible().catch(() => false);
      if (still) await endConquest.click();
      return true;
    }
    await endConquest.click();
    return true;
  }
  const endTurn = page.getByTestId('end-turn');
  if (await endTurn.isVisible().catch(() => false)) {
    if (await endTurn.isEnabled()) {
      await endTurn.click();
      return true;
    }
  }
  // Redeploy: prefer the garrison editor's + buttons when present.
  const plus = page.locator('[data-testid^="plus-"]:enabled').first();
  if (await plus.isVisible().catch(() => false)) {
    await plus.click();
    return true;
  }
  // Defender retreat / balrog / volcano: tap a highlighted region.
  const highlighted = page.locator('g[data-hl="1"] .tap').first();
  if (await highlighted.isVisible().catch(() => false)) {
    await highlighted.click();
    return true;
  }
  const finish = page.getByTestId('finish-turn');
  if (await finish.isVisible().catch(() => false)) {
    await finish.click();
    return true;
  }
  await page.waitForTimeout(120);
  return true;
}
