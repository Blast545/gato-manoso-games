// Brass in the shared online rooms, one browser context per friend. The rooms
// themselves are tested with Small World.

import { expect, test } from '@playwright/test';
import { errors, humanStep, watchErrors } from './play';

test('two friends play a whole online game and see the same result', async ({ browser }) => {
  errors.length = 0;
  const pages = await Promise.all(['Ana', 'Ben'].map(async () => (await browser.newContext()).newPage()));
  const [ana, ben] = pages;
  if (!ana || !ben) throw new Error('two pages');
  pages.forEach(watchErrors);

  await ana.goto('/brass/');
  await ana.getByTestId('with-friends').click();
  await ana.getByTestId('online-name').fill('Ana');
  await ana.getByTestId('create-room').click();
  await expect(ana.getByTestId('seat-list')).toContainText('Ana');
  expect(ana.url()).toMatch(/\/brass\/\?room=[A-Z2-9]{6}$/);
  await ben.goto(ana.url());
  await ben.getByTestId('join-name').fill('Ben');
  await ben.getByTestId('join-room').click();
  await expect(ana.getByTestId('seat-list')).toContainText('Ben');
  await ana.getByTestId('start-online').click();
  for (const page of pages) await expect(page.getByTestId('hand').locator('.card')).toHaveCount(8);

  for (const page of pages) page.setDefaultTimeout(1_000);
  for (let step = 0; step < 4_000; step++) {
    if (await ana.getByTestId('game-over').isVisible()) break;
    const page = pages[step % 2] as typeof ana;
    for (let i = 0; i < 40; i++) {
      // A button may go away as the answer to the last tap arrives.
      if (!(await humanStep(page).catch(() => true))) break;
    }
    await page.waitForTimeout(10);
  }
  const results = await Promise.all(
    pages.map(async (page) => {
      await expect(page.getByTestId('game-over')).toContainText('win');
      return page.locator('.over table').textContent();
    }),
  );
  expect(new Set(results).size).toBe(1);
  // Tapping at random can end with no points at all, so only the names are certain.
  for (const name of ['Ana', 'Ben']) expect(results[0]).toContain(name);

  await ben.getByTestId('play-again').click();
  await expect(ana.getByTestId('seat-list')).toContainText('Ben');
  expect(errors).toEqual([]);
});
