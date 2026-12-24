import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './src',
  testMatch: '**/test/e2e/*.spec.ts',
  timeout: 300_000,
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'iphone',
      use: {
        ...devices['iPhone 12'],
        // The environment provides a pre-installed Chromium; WebKit is not
        // available here, so we emulate the iPhone viewport on Chromium.
        browserName: 'chromium',
      },
    },
  ],
  webServer: [
    {
      command: 'npx wrangler dev --port 4173',
      port: 4173,
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      // With a password in front, for home/test/e2e/password.spec.ts.
      command:
        'npx wrangler dev --port 4174 --var "SITE_PASSWORD:tres gatos" --persist-to .wrangler/locked',
      port: 4174,
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
});
