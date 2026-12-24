import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import fourGame from '../four-game.json' with { type: 'json' };
import oldGame from '../old-game.json' with { type: 'json' };
import threeGame from '../three-game.json' with { type: 'json' };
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

/** Give both animals the first home on offer, or let them go. */
async function settleBoth(page: Page): Promise<void> {
  for (let i = 0; i < 2; i++) {
    const home = page.locator('.cell.target').first();
    if (await home.isVisible()) await home.dispatchEvent('click');
    else await page.getByTestId('release').click();
  }
  await expect(page.getByTestId('end-turn')).toBeVisible();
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
  await expect(page.getByTestId('prompt')).toContainText('Lay your land');
  await page.locator('.open.target').first().dispatchEvent('click');
  await expect(page.locator('.board .ghost')).toHaveCount(3);
  const places = (): Promise<(string | null)[]> =>
    page.locator('.board .ghost').evaluateAll((all) => all.map((g) => g.getAttribute('transform')));
  const before = await places();
  await page.getByTestId('turn').click();
  expect(await places()).not.toEqual(before);
  await page.getByTestId('shift').click();
  // Wherever it is laid, the piece is in view.
  for (const n of [3, 8]) {
    await page.locator('.open.target').nth(n).dispatchEvent('click');
    // By measure: the browser's own notion of in view counts room for sharp corners.
    await expect.poll(() => page.locator('.board').evaluate((board) => {
      const inside = board.getBoundingClientRect();
      return [...board.querySelectorAll('.ghost .rim')].filter((rim) => {
        const r = rim.getBoundingClientRect();
        return r.left >= inside.left && r.right <= inside.right && r.top >= inside.top && r.bottom <= inside.bottom;
      }).length;
    })).toBe(3);
  }
  await page.getByTestId('lay').click();
  await expect(page.locator('.board .cell')).toHaveCount(9);
  await settleBoth(page);
  for (let i = 0; i < 4; i++) await page.getByTestId('undo').click();
  await expect(page.getByTestId('prompt')).toContainText('Take some land');
  await expect(page.locator('.board .cell')).toHaveCount(6);
  await expect(page.getByTestId('undo')).toBeHidden();
  expect(errors).toEqual([]);
});

test('fireflies pay for mixing and for new animals', async ({ page }) => {
  await start(page, 0, '3');
  const fireflies = page.getByTestId('player-0');
  await expect(fireflies).toHaveAccessibleName(/1 firefly/);
  await page.getByTestId('mix').click();
  await page.getByTestId('land-0').click();
  await page.getByTestId('animal-2').click();
  await expect(fireflies).toHaveAccessibleName(/0 fireflies/);
  await page.getByTestId('undo').click();

  const kept = await page.getByTestId('lot-0').getAttribute('aria-label');
  await page.getByTestId('renew').click();
  await expect(page.getByTestId('renew-now')).toBeDisabled();
  await page.getByTestId('leave-1').click();
  await page.getByTestId('leave-3').click();
  await page.getByTestId('renew-now').click();
  await expect(fireflies).toHaveAccessibleName(/0 fireflies/);
  await expect(page.getByTestId('lot-0')).toHaveAttribute('aria-label', kept ?? '');
  await expect(page.getByTestId('renew')).toBeDisabled();
  // Nothing brings the old animals back.
  await page.getByTestId('lot-0').click();
  await page.getByTestId('undo').click();
  await expect(page.getByTestId('undo')).toBeHidden();
  await expect(fireflies).toHaveAccessibleName(/0 fireflies/);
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

/** Store the first moves of a recorded game as a game in progress. */
async function keep(page: Page, game: { config: { players: object[] }; actions: object[]; round: { played: number } }): Promise<void> {
  const { config, actions } = game;
  const players = config.players.map((p, i) => ({ ...p, controller: i === 0 ? 'human' : 'bot' }));
  const kept = actions.slice(0, game.round.played);
  await page.evaluate((save) => localStorage.setItem('sierra-save-v1', save), JSON.stringify({
    config: { ...config, players },
    actions: kept,
    reasons: kept.map(() => null),
  }));
}

for (const { name, game, hexes, round } of [
  { name: 'twos', game: oldGame, hexes: 2, round: 'Round 9 of 16' },
  { name: 'fours', game: fourGame, hexes: 4, round: 'Round 5 of 9' },
  { name: 'threes of any shape', game: threeGame, hexes: 3, round: 'Round 5 of 10' },
]) {
  test(`a game saved when land came in ${name} goes on`, async ({ page }) => {
    await page.goto('/sierra/');
    await keep(page, game);
    await page.reload();
    await expect(page.locator('.rounds')).toHaveText(round);
    await expect(page.getByTestId('lot-0')).toBeEnabled({ timeout: 30_000 });
    await page.getByTestId('lot-0').click();
    await page.locator('.open.target').first().dispatchEvent('click');
    await expect(page.locator('.board .ghost')).toHaveCount(hexes);
    await page.reload();
    await expect(page.locator('.rounds')).toHaveText(round);
    expect(errors).toEqual([]);
  });
}

test('fireflies still move animals in a game from before', async ({ page }) => {
  await page.goto('/sierra/');
  await keep(page, threeGame);
  await page.reload();
  await expect(page.getByTestId('board')).toBeVisible();
  // An animal may have nowhere else to go at first.
  const move = page.getByTestId('move');
  for (let step = 0; step < 500 && !(await move.isVisible()); step++) {
    if (!(await humanStep(page))) await page.waitForTimeout(40);
  }
  const settled = page.locator('.board .cell[aria-label*=", "]:not([aria-label*=" for a "])');
  const places = (): Promise<(string | null)[]> =>
    settled.evaluateAll((all) => all.map((g) => g.getAttribute('transform')));
  const before = await places();
  await page.getByTestId('move').click();
  await page.locator('.cell.target').first().dispatchEvent('click');
  await page.locator('.cell.target').last().dispatchEvent('click');
  await expect(settled).toHaveCount(before.length);
  expect(await places()).not.toEqual(before);
  await expect(page.getByTestId('move')).toBeHidden();
  expect(errors).toEqual([]);
});
