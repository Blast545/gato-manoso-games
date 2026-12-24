import { expect, test } from '@playwright/test';
import { errors, humanStep, watchErrors } from './play';

test.beforeEach(({ page }) => {
  errors.length = 0;
  watchErrors(page);
});

test('a whole parcel with bots, played by tapping, and resumed on the way', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tickingpost-speed', 'fast'));
  await page.goto('/tickingpost/');
  await page.getByTestId('bots-3').click();
  await page.getByTestId('seed-input').fill('5');
  await page.getByTestId('start-game').click();
  await page.getByTestId('open-parcel').click();
  await expect(page.getByTestId('clock')).toHaveAttribute('data-minutes', /^\d+$/);
  // Nothing on the screen gives a teammate's cogs away, except the stamped ones.
  const shown = await page.locator('.box:not(.mine) .cog.face:not(.inked)').count();
  expect(shown).toBe(0);

  let moves = 0;
  let resumed = false;
  for (let step = 0; step < 600; step++) {
    if (await page.getByTestId('game-over').isVisible()) break;
    // The turn can end between looking and tapping.
    if (await humanStep(page)) moves++;
    await page.waitForTimeout(120);
    if (moves === 2 && !resumed) {
      const before = await page.getByTestId('numbers').textContent();
      await page.reload();
      await expect(page.getByTestId('board')).toBeVisible();
      expect(await page.getByTestId('numbers').textContent()).toBe(before);
      resumed = true;
    }
  }
  expect(resumed).toBe(true);
  await expect(page.getByTestId('game-over')).toContainText(/All quiet|Bang!/);
  const won = (await page.getByTestId('game-over').textContent())?.includes('All quiet');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  await page.getByTestId('exit').click();
  await page.getByTestId('start-game').click();
  await expect(page.locator('.stamp.done')).toHaveCount(won ? 1 : 0);
  expect(errors).toEqual([]);
});

test('a tool, a string and the pencil', async ({ page }) => {
  await page.goto('/tickingpost/');
  await page.getByTestId('bots-1').click();
  await page.getByTestId('seed-input').fill('3');
  await page.getByTestId('start-game').click();
  await page.getByTestId('parcel-cactus').click();
  await page.getByTestId('open-parcel').click();
  await page.getByTestId('tie-0-1').click();
  await expect(page.getByTestId('prompt')).toContainText('Your turn', { timeout: 20_000 });

  const mark = page.locator('.box:not(.mine) .caption').filter({ hasText: /\d/ });
  await expect(mark.first()).toBeVisible();
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByTestId('pencil').click();
  await page.getByRole('button', { name: 'Back to the game' }).click();
  await expect(mark).toHaveCount(0);

  const tools = page.locator('.tool');
  const count = await tools.count();
  const tool = page.locator('.tool:not(:disabled)').first();
  await tool.click();
  await expect(tool).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('cancel').click();
  expect(await tools.count()).toBe(count);

  const clock = page.getByTestId('clock');
  const before = Number(await clock.getAttribute('data-minutes'));
  await page.getByTestId('start-tie').click();
  await page.locator('.tie-here').first().click();
  await expect(clock).toHaveAttribute('data-minutes', String(before - 1));
  expect(errors).toEqual([]);
});
