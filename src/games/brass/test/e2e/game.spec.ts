import { expect, test } from '@playwright/test';
import { errors, humanStep, watchErrors } from './play';

test.beforeEach(({ page }) => {
  errors.length = 0;
  watchErrors(page);
});

test('a whole game against bots, played by tapping, and resumed on the way', async ({ page }) => {
  await page.goto('/brass/');
  await page.getByTestId('bots-1').click();
  await page.getByTestId('seed-input').fill('5');
  await page.getByTestId('start-game').click();
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Bots play at normal speed' }).click();
  await page.getByRole('button', { name: 'Back to the game' }).click();

  let resumed = false;
  for (let step = 0; step < 2_000; step++) {
    if (await page.getByTestId('game-over').isVisible()) break;
    if (!(await humanStep(page))) await page.waitForTimeout(40);
    if (step === 60) {
      const before = await page.locator('.players').textContent();
      await page.reload();
      await expect(page.getByTestId('board')).toBeVisible();
      if (await page.getByTestId('prompt').isVisible()) {
        expect(await page.locator('.players').textContent()).toBe(before);
      }
      resumed = true;
    }
  }
  expect(resumed).toBe(true);
  await expect(page.getByTestId('game-over')).toContainText('win');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('building asks for a place and a card, and can be undone', async ({ page }) => {
  await page.goto('/brass/');
  await page.getByTestId('seed-input').fill('3');
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('prompt')).toHaveText('One action left', { timeout: 30_000 });
  const money = page.getByTestId('player-0');
  await expect(money).toContainText('£17');

  // Not possible yet, so it explains itself instead.
  await page.getByTestId('action-sell').dispatchEvent('click');
  await expect(page.locator('.prompt')).toContainText('waiting to sell');

  await page.getByTestId('action-build').click();
  await expect(page.getByTestId('prompt')).toHaveText('Choose where to build');
  const tap = page.locator('.target, .choices button, .hand .card:not(:disabled)');
  await page.locator('.target').first().dispatchEvent('click');
  while (!(await page.getByTestId('end-turn').isVisible())) await tap.first().dispatchEvent('click');
  await expect(page.getByTestId('end-turn')).toBeVisible();
  await expect(money).not.toContainText('£17');

  await page.getByTestId('undo').click();
  await expect(page.getByTestId('prompt')).toHaveText('One action left');
  await expect(money).toContainText('£17');
  expect(errors).toEqual([]);
});

test('scouting takes exactly three cards', async ({ page }) => {
  await page.goto('/brass/');
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('prompt')).toHaveText('One action left', { timeout: 30_000 });
  await page.getByTestId('action-scout').click();
  for (const i of [0, 1, 2]) await page.getByTestId(`card-${i}`).click();
  await page.getByTestId('confirm-scout').click();
  await expect(page.locator('.card.wild')).toHaveCount(2);
  await page.getByTestId('end-turn').click();
  expect(errors).toEqual([]);
});
