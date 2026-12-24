// The main page against the real server: every way from it into a game.

import { expect, test } from '@playwright/test';
import { errors, watchErrors } from '../../../games/smallworld/test/e2e/play';

test('leads to a game and back, and offers to continue a saved one', async ({ page }) => {
  watchErrors(page);
  await page.goto('/');
  const fits = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    small: [...document.querySelectorAll('a, button, input')].filter(
      (el) => el.getBoundingClientRect().height < 44,
    ).length,
  }));
  expect(fits).toEqual({ overflow: 0, small: 0 });

  const smallWorld = page.getByTestId('game-smallworld');
  await smallWorld.getByRole('link', { name: 'Play' }).click();
  await page.getByTestId('start-game').click();
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Save and leave' }).click();
  await page.getByTestId('all-games').click();
  await smallWorld.getByRole('link', { name: 'Continue your game' }).click();
  await expect(page.getByTestId('board')).toBeVisible();

  // An address that does not exist leads to the main page.
  await page.goto('/no-such-game');
  await expect(smallWorld).toBeVisible();
  expect(errors).toEqual([]);
});

test('a code alone finds the game it belongs to', async ({ page, browser }) => {
  await page.goto('/smallworld/');
  await page.getByTestId('with-friends').click();
  await page.getByTestId('online-name').fill('Ana');
  await page.getByTestId('create-room').click();
  const code = (await page.getByTestId('lobby-code').textContent()) ?? '';

  const friend = await (await browser.newContext()).newPage();
  await friend.goto('/');
  const input = friend.getByLabel('Got a code from a friend?');
  await input.fill('ZZZZZZ');
  await friend.getByRole('button', { name: 'Join' }).click();
  await expect(friend.getByRole('alert')).toContainText('No game has that code');
  await input.fill(code.toLowerCase());
  await friend.getByRole('button', { name: 'Join' }).click();
  await expect(friend.getByRole('heading', { name: 'Join Ana’s game' })).toBeVisible();

  // The seat is offered again on the main page.
  await page.goto('/');
  await page.getByRole('link', { name: `Online game ${code}` }).click();
  await expect(page.getByTestId('seat-list')).toContainText('Anayou');
});

test('every page works offline after one visit to the main page', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.goto('/smallworld/');
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('board')).toBeVisible();
  await page.goto('/brass/');
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('board')).toBeVisible();
  // The painted map and pieces too: a missing one would only show as a gap.
  const missing = await page.evaluate(async () => {
    const urls = [...document.querySelectorAll('.game image, .game img')].map((el) => el.getAttribute('href') ?? el.getAttribute('src') ?? '');
    const loads = [...new Set(urls)].map(async (url) => ((await fetch(url).catch(() => null))?.ok ? null : url));
    return (await Promise.all(loads)).filter((url) => url?.startsWith('/'));
  });
  expect(missing).toEqual([]);
  await page.goto('/');
  await expect(page.getByTestId('game-smallworld')).toBeVisible();
});
