// Renders the app icons in public/sierra with the Playwright browser that the
// e2e tests already need. Run: node scripts/make-sierra-app-icons.mjs
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

// The bathing capybara of the cover (src/games/sierra/ui/art/Valley.tsx).
const drawing = `<svg viewBox="-190 -170 380 260" xmlns="http://www.w3.org/2000/svg">
  <path d="M-96 6c-14-40-8-86 40-92 14-14 40-14 52 2 60 0 136 14 158 90Z" fill="#a8713f"/>
  <path d="M-96 6c-12-34-10-64 8-80 18 4 26 24 22 46-2 14-8 26-14 34Z" fill="#7b4d2f"/>
  <path d="M60-70c50 8 82 30 94 76H40c30-20 36-48 20-76Z" fill="#8a5a38"/>
  <path d="M-90-44c4-6 10-6 14 0M-86-14c10 6 20 6 28 0" stroke="#3a2214" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M-42-54c6 6 14 6 20 0" stroke="#2a180e" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M0-82c-2-14 12-20 20-12 6 8 2 18-8 22Z" fill="#6d4228"/>
  <circle cx="-32" cy="-108" r="20" fill="#f59a23"/>
  <path d="M-32-126c6-12 18-12 24-6-6 10-16 12-24 6Z" fill="#3c8a44"/>
  <path d="M-150 8h310M-120 26h270M-60 44h150" stroke="#e2fbf8" stroke-width="8" stroke-linecap="round"/>
</svg>`;

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  // Maskable icons may be cropped to the middle 80%, so the art stays inside.
  await page.setContent(`<body style="margin:0;height:100vh;display:grid;place-items:center;
    background:linear-gradient(#ffe9b8, #ffb98a 54%, #4cc0cb 54%, #1f7f95)">
    <div style="width:88vw;margin-top:-4vh">${drawing}</div></body>`);
  await page.screenshot({
    path: fileURLToPath(new URL(`../public/sierra/icon-${size}.png`, import.meta.url)),
  });
  await page.close();
}
await browser.close();
