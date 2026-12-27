import type { FullConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import { signedInMarker } from './signed-in-marker';

// Once after the run: during it, this would delete accounts that other tests are using.
export default async function globalTeardown(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL;
  const key = process.env.E2E_KEY;
  if (!baseURL || !key || !existsSync(signedInMarker)) return;

  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  // Node's fetch, which Playwright does not record.
  const response = await fetch(new URL('/api/e2e/users', baseURL), {
    method: 'DELETE',
    // A redirect would carry the key elsewhere.
    redirect: 'error',
    headers: {
      'x-e2e-key': key,
      ...(bypass && { 'x-vercel-protection-bypass': bypass }),
    },
  });
  if (!response.ok) {
    throw new Error(`Test account cleanup failed: ${response.status}`);
  }
}
