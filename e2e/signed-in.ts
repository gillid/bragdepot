import { expect, test as base } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { signedInMarker } from './signed-in-marker';

// `signedIn` leaves `page` logged in to a new test account; global-teardown.ts removes them all.
export const test = base.extend<{ signedIn: undefined }>({
  signedIn: async ({ page, baseURL }, use) => {
    base.skip(
      !process.env.E2E_KEY && !process.env.CI,
      'E2E_KEY is not set, see docs/testing.md'
    );
    // Before the request, which can create an account and still fail.
    mkdirSync(dirname(signedInMarker), { recursive: true });
    writeFileSync(signedInMarker, '');
    // Sent by the page: Playwright's own requests put their headers in the reports and logs CI publishes.
    await page.goto('/robots.txt');
    // A redirect, such as to Vercel's login, would hand the key to another site.
    expect(new URL(page.url()).origin).toBe(new URL(baseURL ?? '').origin);
    const status = await page.evaluate(async (key) => {
      const response = await fetch('/api/e2e/users', {
        method: 'POST',
        redirect: 'error',
        headers: { 'x-e2e-key': key },
      });

      return response.status;
    }, process.env.E2E_KEY ?? '');
    expect(status, 'creation of a test account').toBe(204);

    await use(undefined);
  },
});
