import { defineConfig, devices } from '@playwright/test';

const PORT = 5176;

/** End-to-end tests run against the built site; see `tests/e2e/server.ts`. */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: {
    command: `node tests/e2e/server.ts --port ${PORT}`,
    port: PORT,
    timeout: 120_000,
    // Starting the server yourself saves building everything again for each run.
    reuseExistingServer: !process.env.CI,
    stdout: 'ignore',
  },
});
