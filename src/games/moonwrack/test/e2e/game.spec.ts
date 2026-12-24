import { expect, test } from '@playwright/test';
import { errors, humanStep, watchErrors } from './play';

test.beforeEach(({ page }) => {
  errors.length = 0;
  watchErrors(page);
});

test('a whole game against bots, played by tapping, and resumed on the way', async ({ page }) => {
  await page.goto('/moonwrack/');
  await page.evaluate(() => localStorage.setItem('moonwrack-speed', 'fast'));
  await page.reload();
  await page.getByTestId('bots-3').click();
  await page.getByTestId('seed-input').fill('5');
  await page.getByTestId('start-game').click();

  let resumed = false;
  for (let step = 0; step < 3_000; step++) {
    if (await page.getByTestId('game-over').isVisible()) break;
    const moved = await humanStep(page);
    if (!moved) await page.waitForTimeout(40);
    if (!resumed && step > 60 && moved && (await page.getByTestId('prompt').isVisible())) {
      const before = await page.getByTestId('hand').textContent();
      await page.reload();
      await expect(page.getByTestId('board')).toBeVisible();
      expect(await page.getByTestId('hand').textContent()).toBe(before);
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

test('a card explains itself, and is only used once confirmed', async ({ page }) => {
  await page.goto('/moonwrack/');
  await page.evaluate(() => localStorage.setItem('moonwrack-speed', 'fast'));
  await page.reload();
  await page.getByTestId('seed-input').fill('3');
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('pack')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('set-out')).toBeDisabled();
  await expect(page.getByTestId('prompt')).toContainText('Curio 1 of 8');
  for (let i = 0; i < 200 && (await page.getByTestId('pack').isVisible()); i++) {
    if (!(await humanStep(page))) await page.waitForTimeout(40);
  }
  await expect(page.getByTestId('prompt')).toContainText('Take your first lantern', { timeout: 30_000 });
  await page.locator('.tile.lantern.ready').first().click();
  await page.getByRole('button', { name: 'Take this lantern' }).click();
  await expect(page.getByTestId('retire')).toBeVisible({ timeout: 30_000 });

  const purse = page.locator('.holding > .purse');
  const before = await purse.textContent();
  await page.getByTestId('hand').locator('.tile').first().click();
  await page.getByRole('button', { name: 'Close' }).click();
  expect(await purse.textContent()).toBe(before);

  await page.getByTestId('hand').locator('.tile').first().click();
  await expect(page.getByRole('button', { name: 'Scrap it for those two' })).toBeDisabled();
  await page.getByRole('group', { name: 'Scrap for' }).getByRole('button', { name: 'gloam' }).click();
  await page.getByRole('group', { name: 'and' }).getByRole('button', { name: 'ember' }).click();
  await page.getByRole('button', { name: 'Scrap it for those two' }).click();
  await expect(page.getByTestId('hand').locator('.tile')).toHaveCount(2);
  expect(await purse.textContent()).not.toBe(before);
  expect(errors).toEqual([]);
});
