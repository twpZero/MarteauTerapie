import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: 'http://localhost:4173', trace: 'off' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Optional: reuse a preinstalled Chromium instead of `playwright install`.
        ...(process.env.PW_CHROMIUM_PATH
          ? { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } }
          : {}),
      },
    },
  ],
  webServer: [
    {
      // Local signaling server, so devices in the tests find each other offline.
      command: 'npm run signaling',
      url: 'http://localhost:4444',
      env: { PORT: '4444' },
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'npm run build && npm run preview -- --port 4173 --strictPort',
      url: 'http://localhost:4173',
      // No STUN: the test browsers reach each other directly on this machine.
      env: { VITE_SIGNALING: 'ws://localhost:4444', VITE_STUN: '' },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
