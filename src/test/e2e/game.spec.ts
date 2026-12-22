// End-to-end: a full game against the maximum number of bots, played through
// the real UI on an iPhone-sized viewport, to a declared winner. Also checks
// offline launch (service worker) and resume-from-localStorage.

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const errors: string[] = [];

function watchErrors(page: Page): void {
  errors.length = 0;
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
}

/** Skip the pauses that let a person follow the bots. */
async function fastBots(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('swu-speed', 'fast'));
}

/** Take one human UI step; returns false when the game is over. */
async function humanStep(page: Page): Promise<boolean> {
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

test('full 5-player game to a declared winner, offline-capable, resumable', async ({
  page,
  context,
}) => {
  test.setTimeout(280_000);
  watchErrors(page);
  await fastBots(page);
  await page.goto('/');

  // No horizontal scroll on the menu.
  const overflowMenu = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflowMenu).toBeLessThanOrEqual(0);

  // Start vs the maximum number of bots, seeded for reproducibility.
  await page.getByTestId('bots-4').click();
  await page.getByTestId('seed-input').fill('777');
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('board')).toBeVisible();

  // All buttons meet the 44px tap-target bar.
  const small = await page.evaluate(() => {
    const bad: string[] = [];
    for (const b of document.querySelectorAll('button')) {
      const r = b.getBoundingClientRect();
      if (r.width > 0 && (r.width < 44 || r.height < 44)) {
        bad.push(`${b.textContent ?? '?'}: ${r.width}x${r.height}`);
      }
    }
    return bad;
  });
  expect(small).toEqual([]);

  // No horizontal scroll in-game.
  const overflowGame = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflowGame).toBeLessThanOrEqual(0);

  // Map legend: the info button opens the color/icon reference and closes.
  await page.getByTestId('open-legend').click();
  await expect(page.getByTestId('legend')).toBeVisible();
  await page.getByTestId('close-help').click();
  await expect(page.getByTestId('legend')).not.toBeVisible();

  // Resume check early in the game: reload and confirm the game continues.
  await page.waitForTimeout(1500);
  await page.reload();
  await expect(page.getByTestId('board')).toBeVisible();

  // Drive the whole game.
  for (let step = 0; step < 4000; step++) {
    const going = await humanStep(page);
    if (!going) break;
  }
  await expect(page.getByTestId('gameover')).toBeVisible();
  await expect(page.getByTestId('gameover')).toContainText('win');

  // The log recorded the game and shows bot reasoning.
  await page.getByTestId('tab-log').click();
  const count = Number(await page.getByTestId('log-count').textContent());
  expect(count).toBeGreaterThan(50);

  // Zero console errors over the entire game.
  expect(errors).toEqual([]);

  // Offline: the service worker serves the shell with the network cut.
  await page.waitForTimeout(800); // let the SW finish installing
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('board').or(page.getByTestId('start-game'))).toBeVisible({
    timeout: 10_000,
  });
  await context.setOffline(false);
});

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 720 }, isMobile: false, hasTouch: false });

  test('everything is in view, regions explain themselves, and games can be left and resumed', async ({
    page,
  }) => {
    watchErrors(page);
    await fastBots(page);
    await page.goto('/');
    await page.getByTestId('bots-4').click();
    await page.getByTestId('seed-input').fill('777');
    await page.getByTestId('start-game').click();

    // Map, players and all six race cards share the screen without scrolling.
    await expect(page.getByTestId('board')).toBeInViewport({ ratio: 1 });
    for (let i = 0; i < 6; i++) {
      await expect(page.getByTestId(`combo-${i}`)).toBeInViewport({ ratio: 0.99 });
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    // Nothing is cut off.
    const clipped = await page.evaluate(() =>
      [...document.querySelectorAll('.card-name, .player')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.textContent),
    );
    expect(clipped).toEqual([]);
    const lastPlayer = await page.locator('.player').last().boundingBox();
    const draft = await page.getByTestId('combo-picker').boundingBox();
    expect((lastPlayer?.y ?? 0) + (lastPlayer?.height ?? 0)).toBeLessThanOrEqual(draft?.y ?? 0);

    // Pointing at a region describes it.
    await page.getByTestId('region-0').locator('.tap').hover();
    await expect(page.getByLabel('region details')).toContainText('Mushroom Forest');

    // Play into the second turn, where the race can be put in decline.
    await page.getByTestId('combo-0').click();
    for (let step = 0; step < 400; step++) {
      if (await page.getByRole('button', { name: 'Go in decline' }).isVisible()) break;
      await humanStep(page);
    }
    await expect(page.getByTestId('game-log')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.player')).toHaveCount(5);
    for (const player of await page.locator('.player').all()) {
      await expect(player).toBeInViewport({ ratio: 1 });
    }

    // Declining asks first, and Escape backs out.
    await page.getByRole('button', { name: 'Go in decline' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Leaving keeps the game.
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('button', { name: 'Save and leave' }).click();
    await page.getByTestId('resume').click();
    await expect(page.getByTestId('begin-conquest')).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test('a turn can be stepped back through, and a random seat starts a game', async ({ page }) => {
  watchErrors(page);
  await fastBots(page);
  await page.goto('/');
  await page.getByTestId('seed-input').fill('777');
  await page.getByTestId('start-game').click();

  const savedMoves = (): Promise<number> =>
    page.evaluate(
      () =>
        (JSON.parse(localStorage.getItem('swu-save-v1') ?? '{}') as { actions: unknown[] }).actions
          .length,
    );
  const back = page.getByTestId('back-phase');
  const undo = page.getByTestId('undo');

  // Prepare: the race can be chosen again.
  await expect(page.getByTestId('combo-picker')).toBeVisible();
  await page.getByTestId('combo-0').click();
  await back.click();
  await expect(page.getByTestId('combo-picker')).toBeVisible();
  expect(await savedMoves()).toBe(0);
  await page.getByTestId('combo-0').click();

  // Conquer: back to Prepare, whether or not a region was taken.
  await page.getByTestId('begin-conquest').click();
  await expect(back).toHaveText('Back to Prepare');
  await expect(undo).not.toBeVisible();
  await back.click();
  await page.getByTestId('begin-conquest').click();
  // A region without monsters: taking it reveals nothing.
  const taken = await page.evaluate(() => {
    const lit = [...document.querySelectorAll('g[data-hl="1"]')];
    return lit.map((g) => g.getAttribute('data-testid') ?? '');
  });
  expect(taken.length).toBeGreaterThan(0);
  for (const id of taken) {
    await page.getByTestId(id).locator('.tap').click();
    const sheet = page.locator('.sheet button.big').last();
    if (await sheet.isVisible()) await sheet.click();
    else if (await undo.isVisible()) break;
    else throw new Error('the first region taken revealed a relic; pick another seed');
  }
  await undo.click();
  await expect(undo).not.toBeVisible();
  expect(await savedMoves()).toBe(2);

  // Redeploy: back to Conquer; the way back survives a reload.
  await page.getByTestId('end-conquest').click();
  await page.reload();
  await expect(back).toHaveText('Back to Conquer');
  await back.click();
  await expect(page.getByTestId('end-conquest')).toBeVisible();

  // Random turn order.
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Abandon this game' }).click();
  await page.getByTestId('seat-random').click();
  await expect(page.getByTestId('seat-random')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('board')).toBeVisible();
  const humans = await page.evaluate(
    () =>
      (
        JSON.parse(localStorage.getItem('swu-save-v1') ?? '{}') as {
          config: { players: { controller: string }[] };
        }
      ).config.players.filter((p) => p.controller === 'human').length,
  );
  expect(humans).toBe(1);
  expect(errors).toEqual([]);
});
