// Renders the PWA icons from the game's own character art, so the home-screen
// icon always matches the pieces. Uses the Playwright browser that the e2e
// tests already need. Run: node scripts/make-icons.mjs
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const vite = await createServer({
  server: { middlewareMode: true, ws: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
const { Creature } = await vite.ssrLoadModule('/src/ui/art/creatures.tsx');
const art = renderToStaticMarkup(createElement(Creature, { id: 'race-ogres' }));
await vite.close();

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  // Maskable icons may be cropped to the middle 80%, so the art stays inside.
  await page.setContent(`<body style="margin:0;height:100vh;display:grid;place-items:center;
    background:radial-gradient(#ffe08a, #f0a53c 55%, #b8482f)">
    <div style="width:74vw;height:74vw">${art}</div></body>`);
  await page.screenshot({
    path: fileURLToPath(new URL(`../public/icon-${size}.png`, import.meta.url)),
  });
  await page.close();
}
await browser.close();
