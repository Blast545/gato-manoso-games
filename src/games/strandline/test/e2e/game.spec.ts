import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { errors, humanStep, watchErrors } from './play';

test.beforeEach(({ page }) => {
  errors.length = 0;
  watchErrors(page);
});
test.afterEach(() => expect(errors).toEqual([]));

const overflow = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function start(page: Page, bots: number, seed: string): Promise<void> {
  await page.goto('/strandline/');
  await page.getByTestId(`bots-${bots}`).click();
  await page.getByTestId('seed-input').fill(seed);
  await page.getByTestId('start-game').click();
}

test('a whole game against bots, played by tapping, and resumed on the way', async ({ page }) => {
  await start(page, 3, '5');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Bots play at normal speed' }).click();
  await page.getByRole('button', { name: 'Back to the game' }).click();
  for (let step = 0; step < 3_000; step++) {
    if (await page.getByTestId('game-over').isVisible()) break;
    if (!(await humanStep(page))) await page.waitForTimeout(40);
    if (step === 30) {
      const before = await page.locator('.rounds').textContent();
      await page.reload();
      await expect(page.getByTestId('board')).toBeVisible();
      await expect(page.locator('.rounds')).toHaveText(before ?? '');
    }
  }
  await expect(page.getByTestId('game-over')).toContainText('win');
  await expect(page.locator('.over tfoot td')).toHaveCount(4);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('alone: take, lay, turn, settle and take it all back', async ({ page }) => {
  await start(page, 0, '3');
  await page.getByTestId('creature-2').click();
  // Every tile is at most one step away from the middle.
  await expect(page.locator('.strand .free')).toHaveCount(2);
  await expect(page.getByTestId('tile-0')).toContainText('1');
  await page.getByTestId('cancel').click();
  await page.getByTestId('tile-0').click();
  await expect(page.getByTestId('creature-3')).toBeDisabled();
  await page.getByTestId('creature-1').click();
  await expect(page.locator('.open.target')).toHaveCount(4);
  await page.locator('.open.target').first().click();
  await expect(page.locator('.board .ghost')).toHaveCount(1);
  const picture = (): Promise<string> => page.locator('.board .ghost').innerHTML();
  const before = await picture();
  await page.getByTestId('turn').click();
  expect(await picture()).not.toBe(before);
  await page.locator('.board .ghost').click();
  await page.locator('.open.target').last().click();
  await page.getByTestId('lay').click();
  await expect(page.locator('.board .cell')).toHaveCount(2);
  await page.getByTestId('release').click();
  for (let i = 0; i < 3; i++) await page.getByTestId('undo').click();
  await expect(page.getByTestId('prompt')).toContainText('Take a tile and a creature');
  await expect(page.locator('.board .cell')).toHaveCount(1);
  await expect(page.getByTestId('undo')).toBeHidden();
});

test('a wave costs a pearl and cannot be undone', async ({ page }) => {
  await start(page, 0, '3');
  const me = page.getByTestId('player-0');
  await expect(me).toHaveAccessibleName(/1 pearl\b/);
  await page.getByTestId('wave').click();
  await page.getByTestId('cancel').click();
  await expect(me).toHaveAccessibleName(/1 pearl\b/);
  await page.getByTestId('wave').click();
  await page.getByTestId('wave-now').click();
  await expect(me).toHaveAccessibleName(/0 pearls/);
  await expect(page.getByTestId('wave')).toBeDisabled();
  await expect(page.getByTestId('undo')).toBeHidden();
});

test('today’s tide is a solo game, the same each time', async ({ page }) => {
  const strand = (): Promise<(string | null)[]> =>
    page.locator('.strand button').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label')));
  await page.goto('/strandline/');
  await page.getByTestId('start-today').click();
  const before = await strand();
  expect(before).toHaveLength(9);
  await expect(page.locator('.player')).toHaveCount(1);
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Abandon this game' }).click();
  await page.getByTestId('start-today').click();
  expect(await strand()).toEqual(before);
});

test('goals, log and rules are readable on a phone', async ({ page }) => {
  await start(page, 1, '8');
  await page.getByTestId('show-goals').click();
  await expect(page.locator('.goals .goal')).toHaveCount(8);
  await expect(page.getByTestId('game-log')).toContainText('Round 1');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.getByTestId('hide-goals').click();
  await page.getByRole('button', { name: 'Rules' }).click();
  const rules = page.getByRole('dialog', { name: 'Rules' });
  await expect(rules.locator('.goal')).toHaveCount(14);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await rules.getByRole('button', { name: 'Close' }).click();
  await page.getByTestId('player-1').click();
  await page.getByTestId('back-home').click();
  await expect(page.getByTestId('back-home')).toBeHidden();
});
