import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';
import { bypassStatePath } from './e2e/bypass-state';

// For the local server's E2E_KEY. A deployment's key is given explicitly, so the local one never leaves.
if (!process.env.BASE_URL && existsSync('.env')) process.loadEnvFile('.env');

const baseURL = process.env.BASE_URL ?? 'http://localhost:3000';
const bypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  // Gets past Vercel Deployment Protection, see global-setup.ts.
  globalSetup: bypassSecret ? './e2e/global-setup.ts' : undefined,
  globalTeardown: './e2e/global-teardown.ts',
  use: {
    baseURL,
    storageState: bypassSecret ? bypassStatePath : undefined,
    // Traces record cookies and keys, and CI uploads them from a public repository.
    trace: bypassSecret || process.env.E2E_KEY ? 'off' : 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Setting BASE_URL targets an existing deployment instead of a local server.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'pnpm dev',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
