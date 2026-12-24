// Renders the app icons: the site's own, and one per game from its own art, so
// a home-screen icon always matches the pieces. Uses the Playwright browser that the e2e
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
const { Creature } = await vite.ssrLoadModule('/src/games/smallworld/ui/art/creatures.tsx');
const art = renderToStaticMarkup(createElement(Creature, { id: 'race-ogres' }));
await vite.close();

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
const ICONS = [
  {
    folder: 'smallworld/',
    background: 'radial-gradient(#ffe08a, #f0a53c 55%, #b8482f)',
    art,
  },
  {
    // The site itself: a wooden player piece.
    folder: '',
    background: 'radial-gradient(#3d6f68, #1d3b3c 60%, #14171c)',
    art: `<svg viewBox="0 0 64 64"><path d="M32 6c-7 0-11 5-10 11 .4 3 1.5 5 3 7C16 26 6 29 6 35c0 4 5 5 12 5
      -2 7-7 12-9 17-1 2 0 4 3 4h13c3 0 4-6 7-6s4 6 7 6h13c3 0 4-2 3-4-2-5-7-10-9-17 7 0 12-1 12-5 0-6-10-9-19-11
      1.5-2 2.6-4 3-7C43 11 39 6 32 6Z" fill="#ffca45" stroke="#1c1411" stroke-width="3" stroke-linejoin="round"/></svg>`,
  },
];
for (const { folder, background, art } of ICONS) {
  for (const size of [180, 192, 512]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    // Maskable icons may be cropped to the middle 80%, so the art stays inside.
    await page.setContent(`<body style="margin:0;height:100vh;display:grid;place-items:center;
      background:${background}"><div style="width:74vw;height:74vw">${art}</div></body>`);
    await page.screenshot({
      path: fileURLToPath(new URL(`../public/${folder}icon-${size}.png`, import.meta.url)),
    });
    await page.close();
  }
}
await browser.close();
