// Renders the app icons in public/tickingpost with the Playwright browser that the
// e2e tests already need. Run: node scripts/make-tickingpost-app-icons.mjs
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const drawing = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <path d="M14 30 4 18l14-6 16 14ZM86 30l10-12-14-6-16 14Z" fill="#a97546"/>
  <path d="M12 28h76v58H12Z" fill="#d6a86e"/><path d="M12 28h76v6H12Z" fill="#8a5a35"/>
  <path d="M12 86l5-8h11l-5 8ZM34 86l5-8h11l-5 8ZM56 86l5-8h11l-5 8Z" fill="#c43c30"/>
  <path d="M23 86l5-8h11l-5 8ZM45 86l5-8h11l-5 8ZM67 86l5-8h11l-5 8Z" fill="#2f5f8a"/>
  <circle cx="50" cy="52" r="27" fill="#2a1a22"/><circle cx="50" cy="52" r="23" fill="#fdf3da"/>
  <path d="M50 32v5M50 67v5M30 52h5M65 52h5" stroke="#2a1a22" stroke-width="3"/>
  <path d="M50 52 43 40" stroke="#2a1a22" stroke-width="4.500" stroke-linecap="round"/>
  <path d="M50 52 46 35" stroke="#c43c30" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="52" r="3" fill="#2a1a22"/>
</svg>`;

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  // Maskable icons may be cropped to the middle 80%, so the art stays inside.
  await page.setContent(`<body style="margin:0;height:100vh;display:grid;place-items:center;
    background:radial-gradient(#ffb765, #35567d 58%, #16263d)">
    <div style="width:76vw;height:76vw">${drawing}</div></body>`);
  await page.screenshot({
    path: fileURLToPath(new URL(`../public/tickingpost/icon-${size}.png`, import.meta.url)),
  });
  await page.close();
}
await browser.close();
