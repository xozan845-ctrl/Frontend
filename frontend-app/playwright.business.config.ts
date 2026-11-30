import { defineConfig, devices } from '@playwright/test';
const port = Number(process.env['BUSINESS_E2E_PORT'] ?? 4319);
export default defineConfig({
  testDir: './e2e',
  testMatch: 'business-context.spec.ts',
  workers: 1,
  timeout: 60000,
  expect: { timeout: 15000 },
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    locale: 'es-MX',
    timezoneId: 'America/Managua',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'business-api', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm start -- --configuration e2e-api --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 180000,
  },
});
