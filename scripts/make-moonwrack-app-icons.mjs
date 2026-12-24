// Renders the app icons in public/moonwrack with the Playwright browser that
// the e2e tests already need. Run: node scripts/make-moonwrack-app-icons.mjs
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const drawing = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <circle cx="50" cy="42" r="37" fill="#fff3cf"/>
  <circle cx="38" cy="30" r="6" fill="#e8d3a0"/><circle cx="62" cy="24" r="4" fill="#e8d3a0"/>
  <path d="M10 82V60l9-14 9 14v-8l10-12 9 12V36L57 18l10 18v18l8-10 8 10v28Z" fill="#143243"/>
  <path d="M16 72v-6a3 3 0 0 1 6 0v6ZM35 66v-6a3 3 0 0 1 6 0v6ZM54 46v-6a3 3 0 0 1 6 0v6ZM54 64v-6a3 3 0 0 1 6 0v6ZM72 66v-6a3 3 0 0 1 6 0v6Z" fill="#ffcf73"/>
  <path d="M4 80q24-6 46 0t46-1v13H4Z" fill="#2d6472"/>
  <path d="M36 85h28M42 89h16" stroke="#ffcf73" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  // Maskable icons may be cropped to the middle 80%, so the art stays inside.
  await page.setContent(`<body style="margin:0;height:100vh;display:grid;place-items:center;
    background:linear-gradient(#0a1a2c, #2b5f74 78%, #2d6472 78%, #12303d)">
    <div style="width:76vw;height:76vw">${drawing}</div></body>`);
  await page.screenshot({
    path: fileURLToPath(new URL(`../public/moonwrack/icon-${size}.png`, import.meta.url)),
  });
  await page.close();
}
await browser.close();
