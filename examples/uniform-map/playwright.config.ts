import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

const PORT = 4173;
export const ADMIN_PASSCODE = 'e2e-passcode';

const testDir = defineBddConfig({
  features: 'e2e/features/*.feature',
  steps: 'e2e/steps/*.ts',
  language: 'ja',
});

export default defineConfig({
  testDir,
  // サーバーのメモリを全シナリオで共有するので、1 本ずつ流す
  workers: 1,
  fullyParallel: false,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'pc', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: `npx vite build && npx tsx server/main.ts`,
    env: { E2E: '1', PORT: String(PORT), ADMIN_PASSCODE },
    url: `http://localhost:${PORT}/api/teams`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
