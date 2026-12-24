import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { errors, humanStep, watchErrors } from './play';

test.beforeEach(({ page }) => {
  errors.length = 0;
  watchErrors(page);
});

const overflow = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function start(page: Page, bots: number, seed: string): Promise<void> {
  await page.goto('/sierra/');
  await page.getByTestId(`bots-${bots}`).click();
  await page.getByTestId('seed-input').fill(seed);
  await page.getByTestId('start-game').click();
}

test('a whole game against bots, played by tapping, and resumed on the way', async ({ page }) => {
  await start(page, 3, '5');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Bots play at normal speed' }).click();
  await page.getByRole('button', { name: 'Back to the game' }).click();

  for (let step = 0; step < 2_000; step++) {
    if (await page.getByTestId('game-over').isVisible()) break;
    if (!(await humanStep(page))) await page.waitForTimeout(40);
    if (step === 30) {
      await expect(page.getByTestId('lot-0')).toBeEnabled({ timeout: 30_000 }).catch(() => undefined);
      const before = await page.locator('.rounds').textContent();
      await page.reload();
      await expect(page.getByTestId('board')).toBeVisible();
      expect(await page.locator('.rounds').textContent()).toBe(before);
    }
  }
  await expect(page.getByTestId('game-over')).toContainText('win');
  await expect(page.locator('.over tfoot td')).toHaveCount(4);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('alone: lay, turn, settle and take it all back', async ({ page }) => {
  await start(page, 0, '3');
  await page.getByTestId('lot-1').click();
  await expect(page.getByTestId('prompt')).toContainText('Choose where to lay');
  await page.locator('.open.target').first().dispatchEvent('click');
  const place = (): Promise<string | null> => page.getByTestId('ghost-1').getAttribute('transform');
  const before = await place();
  await page.getByTestId('turn').click();
  expect(await place()).not.toBe(before);
  await page.getByTestId('lay').click();
  await expect(page.getByTestId('prompt')).toContainText('a home');
  await page.locator('.cell.target').first().dispatchEvent('click');
  await expect(page.getByTestId('end-turn')).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByTestId('undo').click();
  await expect(page.getByTestId('prompt')).toContainText('Take a pair');
  await expect(page.locator('.board .cell')).toHaveCount(6);
  await expect(page.getByTestId('undo')).toBeHidden();
  expect(errors).toEqual([]);
});

test('fireflies pay for mixing pairs and for moving an animal', async ({ page }) => {
  await start(page, 0, '3');
  const fireflies = page.getByTestId('player-0');
  await expect(fireflies).toHaveAccessibleName(/1 firefly/);
  await page.getByTestId('mix').click();
  await page.getByTestId('land-0').click();
  await page.getByTestId('animal-2').click();
  await expect(fireflies).toHaveAccessibleName(/0 fireflies/);
  await page.getByTestId('undo').click();

  await page.getByTestId('lot-0').click();
  await page.locator('.open.target').first().dispatchEvent('click');
  await page.getByTestId('lay').click();
  await page.locator('.cell.target').first().dispatchEvent('click');
  const settled = page.locator('.board .cell[aria-label*=", "]:not([aria-label*="den for"])');
  const first = await settled.getAttribute('transform');
  await page.getByTestId('move').click();
  await page.locator('.cell.target').first().dispatchEvent('click');
  await page.locator('.cell.target').last().dispatchEvent('click');
  await expect(settled).toHaveCount(1);
  expect(await settled.getAttribute('transform')).not.toBe(first);
  await expect(page.getByTestId('move')).toBeHidden();
  expect(errors).toEqual([]);
});

test('goals, log and rules are readable on a phone', async ({ page }) => {
  await start(page, 1, '8');
  await page.getByTestId('tab-goals').click();
  await expect(page.locator('.goals .goal')).toHaveCount(6);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.getByTestId('tab-log').click();
  await expect(page.getByTestId('game-log')).toContainText('Round 1');
  await page.getByRole('button', { name: 'Rules' }).click();
  const rules = page.getByRole('dialog', { name: 'Rules' });
  await expect(rules.locator('.goal')).toHaveCount(15);
  await rules.getByRole('button', { name: 'Close' }).click();
  await page.getByTestId('player-1').click();
  await page.getByTestId('back-home').click();
  await expect(page.getByTestId('back-home')).toBeHidden();
  expect(errors).toEqual([]);
});
