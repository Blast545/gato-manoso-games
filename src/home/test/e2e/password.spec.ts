// The site as its friends see it once a password is set: a second server, see
// playwright.config.ts.

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Both as in playwright.config.ts.
const LOCKED_SITE = 'http://localhost:4174';
const PASSWORD = 'tres gatos';

test.use({ baseURL: LOCKED_SITE });

async function comeIn(page: Page, password = PASSWORD): Promise<void> {
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Come in' }).click();
}

test('an invite link asks a friend once and leads to its game', async ({ page, browser }) => {
  // Keep hold of the connection, to cut it later.
  await page.addInitScript(() => {
    window.WebSocket = new Proxy(WebSocket, {
      construct: (Socket, args: [string]) => {
        const line = new Socket(...args);
        Object.assign(window, { line });
        return line;
      },
    });
  });
  await page.goto('/smallworld/');
  await comeIn(page, 'a guess');
  await expect(page.getByRole('alert')).toContainText('not the password');
  await comeIn(page);
  await page.getByTestId('with-friends').click();
  await page.getByTestId('online-name').fill('Ana');
  await page.getByTestId('create-room').click();
  const code = (await page.getByTestId('lobby-code').textContent()) ?? '';

  const context = await browser.newContext();
  const friend = await context.newPage();
  await friend.goto(`${LOCKED_SITE}/smallworld/?room=${code}`);
  await comeIn(friend);
  await expect(friend.getByRole('heading', { name: 'Join Ana’s game' })).toBeVisible();
  await friend.goto(`${LOCKED_SITE}/`);
  await expect(friend.getByTestId('game-smallworld')).toBeVisible();

  // Signed out while a page is open, as after a change of password.
  await context.clearCookies();
  await friend.getByLabel('Got a code from a friend?').fill(code);
  await friend.getByRole('button', { name: 'Join' }).click();
  await expect(friend.getByLabel('Password')).toBeVisible();

  // The same in a lobby, when its connection has to be made again.
  await page.context().clearCookies();
  await page.evaluate(() => {
    const { line } = window as unknown as { line: WebSocket };
    line.dispatchEvent(new CloseEvent('close', { code: 1006 }));
  });
  await comeIn(page);
  await expect(page.getByTestId('lobby-code')).toHaveText(code);
});

test('a friend who is signed out still plays offline', async ({ page, context }) => {
  await page.goto('/');
  await comeIn(page);
  await expect(page.getByTestId('game-brass')).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.clearCookies();
  await page.goto('/brass/');
  await expect(page.getByLabel('Password')).toBeVisible();
  await context.setOffline(true);
  await page.goto('/brass/');
  await expect(page.getByTestId('start-game')).toBeVisible();
});
