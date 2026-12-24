// Renders the app icons in public/brass with the Playwright browser that the
// e2e tests already need. Run: node scripts/make-brass-app-icons.mjs
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const drawing = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <circle cx="64" cy="55" r="17" fill="#ffe1a3"/>
  <path d="M38 24C34 14 47 12 44 3 54 8 66 5 76 8 66 13 54 14 50 24Z" fill="#fff0d2" opacity=".8"/>
  <path d="M37 60 39 25h9L50 60ZM36 21h15v6H36Z" fill="#2b1e20"/>
  <path d="M14 80V56l16-11v11l16-11v11l16-11v11l24-11V80Z" fill="#2b1e20"/>
  <path d="M22 72v-6a4 4 0 0 1 8 0v6ZM36 72v-6a4 4 0 0 1 8 0v6ZM50 72v-6a4 4 0 0 1 8 0v6ZM64 72v-6a4 4 0 0 1 8 0v6Z" fill="#ffc469"/>
  <path d="M10 80h80v5H10Z" fill="#8f2f25"/>
</svg>`;

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  // Maskable icons may be cropped to the middle 80%, so the art stays inside.
  await page.setContent(`<body style="margin:0;height:100vh;display:grid;place-items:center;
    background:linear-gradient(#2c4650, #a5653f 55%, #f1b365 80%, #4c4140 80%)">
    <div style="width:76vw;height:76vw">${drawing}</div></body>`);
  await page.screenshot({
    path: fileURLToPath(new URL(`../public/brass/icon-${size}.png`, import.meta.url)),
  });
  await page.close();
}
await browser.close();
