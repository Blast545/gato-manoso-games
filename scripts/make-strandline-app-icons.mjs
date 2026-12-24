// Renders the app icons in public/strandline with the Playwright browser that the
// e2e tests already need. Run: node scripts/make-strandline-app-icons.mjs
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

// The octopus of the game (src/games/strandline/ui/art/Creatures.tsx) in its pool.
const drawing = `<svg viewBox="-60 -60 120 120" xmlns="http://www.w3.org/2000/svg">
  <path d="M-60-60H60V60H-60Z" fill="#6d6183"/>
  <circle r="50" fill="#4a3f60"/><circle r="46" fill="#f3d3a6"/><circle r="41" fill="#4fd0d2"/>
  <path d="M-29-18a34 34 0 0 1 14-14" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>
  <g transform="translate(0 1)">
    <g fill="none" stroke="#5a34b0" stroke-width="7.5" stroke-linecap="round">
      <path d="M-13 8C-20 16-30 10-28 2M13 8c7 8 17 2 15-6"/>
      <path d="M-10 12c-2 12-12 16-17 11M10 12c2 12 12 16 17 11"/>
      <path d="M-4 13c1 10-3 15-9 16M4 13c-1 10 3 15 9 16"/>
    </g>
    <path d="M0-30c14 0 21 10 20 21-1 8-6 10-6 16 0 9-28 9-28 0 0-6-5-8-6-16-1-11 6-21 20-21Z" fill="#8a5ce6"/>
    <path d="M-13-16c2-6 7-9 13-9" stroke="#c3a6ff" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M-4 7q4 3.5 8 0" stroke="#3a1f7d" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <g fill="#fff"><circle cx="-8" cy="-3" r="5.6"/><circle cx="8" cy="-3" r="5.6"/></g>
    <g fill="#2b1c33"><circle cx="-7.2" cy="-2.2" r="3.4"/><circle cx="8.8" cy="-2.2" r="3.4"/></g>
  </g>
</svg>`;

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  // Maskable icons may be cropped to the middle 80%, so the octopus stays inside.
  await page.setContent(`<body style="margin:0">${drawing.replace('<svg', '<svg style="display:block;width:100vw"')}</body>`);
  await page.screenshot({
    path: fileURLToPath(new URL(`../public/strandline/icon-${size}.png`, import.meta.url)),
  });
  await page.close();
}
await browser.close();
