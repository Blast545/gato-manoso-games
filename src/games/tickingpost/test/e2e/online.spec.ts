// The Ticking Post in the shared online rooms, one browser context per friend.
// The rooms themselves are tested with Small World.

import { expect, test } from '@playwright/test';
import { errors, humanStep, watchErrors } from './play';

test('two friends and a bot defuse a parcel, and no device learns too much', async ({ browser }) => {
  errors.length = 0;
  const pages = await Promise.all(['Ana', 'Ben'].map(async () => (await browser.newContext()).newPage()));
  const [ana, ben] = pages;
  if (!ana || !ben) throw new Error('two pages');
  pages.forEach(watchErrors);
  const leaks: string[] = [];
  pages.forEach((page, seat) =>
    page.on('websocket', (ws) =>
      ws.on('framereceived', ({ payload }) => {
        const text = String(payload);
        if (!text.startsWith('{')) return;
        const message = JSON.parse(text) as {
          type: string;
          state?: { phase: string; rng: number; config: { seed: number }; boxes: { owner: number; cogs: { n: number; stopped: boolean; inked: boolean }[] }[] };
        };
        const { state } = message;
        if (message.type !== 'game' || !state || state.phase === 'over') return;
        if (state.rng !== 0 || state.config.seed !== 0) leaks.push('seed');
        for (const box of state.boxes) {
          if (box.owner !== seat && box.cogs.some((c) => c.n !== 0 && !c.stopped && !c.inked)) leaks.push('cog');
        }
      }),
    ),
  );

  await ana.goto('/tickingpost/');
  await ana.getByTestId('with-friends').click();
  await ana.getByTestId('online-name').fill('Ana');
  await ana.getByTestId('create-room').click();
  await expect(ana.getByTestId('seat-list')).toContainText('Ana');
  await ben.goto(ana.url());
  await ben.getByTestId('join-name').fill('Ben');
  await ben.getByTestId('join-room').click();
  await expect(ana.getByTestId('seat-list')).toContainText('Ben');
  await ana.getByTestId('add-bot').click();
  await ana.getByTestId('order-listed').click();
  await ana.getByTestId('start-online').click();

  await expect(ben.getByRole('heading', { name: 'Ana picks a parcel' })).toBeVisible();
  await ana.getByTestId('open-parcel').click();
  for (const page of pages) page.setDefaultTimeout(2_000);
  for (let step = 0; step < 800; step++) {
    if (await ana.getByTestId('game-over').isVisible()) break;
    // A button may go away as the answer to the last tap arrives.
    await humanStep(pages[step % 2] as typeof ana).catch(() => true);
    await ana.waitForTimeout(100);
  }
  const results = await Promise.all(pages.map((p) => p.getByTestId('game-over').locator('p').textContent()));
  expect(results[0]).toBe(results[1]);
  expect(leaks).toEqual([]);

  await ben.getByTestId('play-again').click();
  await expect(ana.getByTestId('seat-list')).toContainText('Ben');
  expect(errors).toEqual([]);
});
