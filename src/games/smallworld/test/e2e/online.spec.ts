// Online games against the real server code (`wrangler dev`), with a separate
// browser context standing in for each friend's device.

import { expect, test } from '@playwright/test';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { errors, humanStep, watchErrors } from './play';

async function device(browser: Browser): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext();
  const page = await context.newPage();
  watchErrors(page);
  return { context, page };
}

/** Open a room and return its link. */
async function openRoom(page: Page, name: string): Promise<string> {
  await page.goto('/smallworld/');
  await page.getByTestId('with-friends').click();
  await page.getByTestId('online-name').fill(name);
  await page.getByTestId('create-room').click();
  await expect(page.getByTestId('seat-list')).toContainText(name);
  return page.url();
}

async function joinRoom(page: Page, link: string, name: string): Promise<void> {
  await page.goto(link);
  await page.getByTestId('join-name').fill(name);
  await page.getByTestId('join-room').click();
  await expect(page.getByTestId('seat-list')).toContainText(`${name}you`);
}

test('three friends and a bot play a whole game on their own devices', async ({ browser }) => {
  const ana = await device(browser);
  const ben = await device(browser);
  const cleo = await device(browser);
  const pages = [ana.page, ben.page, cleo.page];

  const link = await openRoom(ana.page, 'Ana');
  expect(link).toMatch(/\/smallworld\/\?room=[A-Z2-9]{6}$/);
  await joinRoom(ben.page, link, 'Ben');
  // By code instead of by link.
  await cleo.page.goto('/smallworld/');
  await cleo.page.getByTestId('with-friends').click();
  await cleo.page.getByTestId('online-name').fill('Cleo');
  await cleo.page.getByTestId('room-code').fill(link.slice(-6).toLowerCase());
  await cleo.page.getByRole('button', { name: 'Join', exact: true }).click();

  await ana.page.getByTestId('add-bot').click();
  for (const page of pages) {
    await expect(page.getByTestId('seat-list').locator('li')).toHaveCount(4);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  }
  await expect(ben.page.getByTestId('start-online')).toHaveCount(0);
  await ana.page.getByTestId('start-online').click();
  for (const page of pages) await expect(page.getByTestId('board')).toBeVisible();

  await ana.page.getByRole('button', { name: 'Menu' }).click();
  await ana.page.getByRole('button', { name: 'Bots play at normal speed' }).click();
  await ana.page.getByRole('button', { name: 'Back to the game' }).click();

  for (const page of pages) page.setDefaultTimeout(1_000);
  for (let step = 0; ; step++) {
    // Exactly one device may act, except between a move and its answer.
    const page = pages[step % pages.length] as Page;
    if (await page.getByTestId('gameover').isVisible()) break;
    for (let i = 0; i < 40 && !(await page.getByTestId('waiting').isVisible()); i++) {
      // A button may go away as the answer to the last tap arrives; try the next.
      if (!(await humanStep(page).catch(() => true))) break;
    }
    await page.waitForTimeout(20);
  }
  const results = await Promise.all(
    pages.map(async (page) => {
      await expect(page.getByTestId('gameover')).toContainText('win');
      return page.locator('.scores').textContent();
    }),
  );
  expect(new Set(results).size).toBe(1);

  // Everyone's log tells the same story.
  const counts = await Promise.all(
    pages.map(async (page) => {
      await page.getByTestId('tab-log').click();
      return page.getByTestId('game-log').textContent();
    }),
  );
  expect(new Set(counts).size).toBe(1);

  await ben.page.getByTestId('play-again').click();
  for (const page of pages) await expect(page.getByTestId('seat-list')).toBeVisible();
  await expect(ana.page.getByTestId('start-online')).toBeEnabled();
  expect(errors).toEqual([]);
});

test('friends can drop out, be replaced by a bot, and come back', async ({ browser }) => {
  const ana = await device(browser);
  const ben = await device(browser);
  const link = await openRoom(ana.page, 'Ana');
  await joinRoom(ben.page, link, 'Ben');
  await ana.page.getByTestId('order-listed').click();
  await ana.page.getByTestId('start-online').click();

  // It is Ana's turn on Ana's device only, and only Ana sees Ana's coins.
  await expect(ana.page.getByTestId('combo-picker')).toBeVisible();
  await expect(ana.page).toHaveTitle(/Your turn/);
  await expect(ben.page.getByTestId('waiting')).toContainText('Ana is playing');
  await expect(ben.page.locator('.player').first()).toContainText('?');

  // A reload brings the seat back, and moves can still be taken back.
  await ana.page.getByTestId('combo-0').click();
  await expect(ana.page.getByTestId('combo-picker')).not.toBeVisible();
  await ana.page.reload();
  await ana.page.getByTestId('back-phase').click();
  await expect(ana.page.getByTestId('combo-picker')).toBeVisible();

  // A dropped connection repairs itself.
  await ben.context.setOffline(true);
  await ben.page.reload().catch(() => undefined);
  await ben.context.setOffline(false);
  await ben.page.goto(link);
  await expect(ben.page.getByTestId('waiting')).toBeVisible();

  // Ana leaves: a bot plays on, until Ana returns from another device.
  await ana.context.close();
  await expect(ben.page.getByTestId('waiting')).toContainText('Ana is away');
  await ben.page.getByTestId('stand-in').click();
  await expect(ben.page.getByTestId('combo-picker')).toBeVisible({ timeout: 60_000 });
  const other = await device(browser);
  await other.page.goto(link);
  await other.page.getByTestId('claim-0').click();
  await expect(other.page.getByTestId('waiting')).toContainText('Ben is playing');
  await expect(ben.page.locator('.player-away')).toHaveCount(0);

  // Someone else opens the link: nothing to take, but they may watch.
  const guest = await device(browser);
  await guest.page.goto(link);
  await guest.page.getByTestId('watch').click();
  await expect(guest.page.getByTestId('waiting')).toContainText('Ben is playing');
  await expect(guest.page.getByText('?', { exact: true })).toHaveCount(2);

  // Leaving leads to the start screen, which offers the way back.
  await ben.page.getByRole('button', { name: 'Menu' }).click();
  await ben.page.getByRole('button', { name: 'Leave the table' }).click();
  await ben.page.getByTestId('with-friends').click();
  await ben.page.getByTestId('rejoin').click();
  await expect(ben.page.getByTestId('combo-picker')).toBeVisible();

  // An address from before there were several games.
  await guest.page.goto('/?room=ZZZZZZ');
  await expect(guest.page).toHaveURL(/\/smallworld\/\?room=ZZZZZZ$/);
  await expect(guest.page.getByText('This game can’t be opened')).toBeVisible();
  expect(errors.filter((e) => !e.includes('ERR_INTERNET_DISCONNECTED'))).toEqual([]);
});
