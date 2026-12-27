import { expect, test as base, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { deleteTestAccounts } from './delete-test-accounts';

// Sent by the page: Playwright's own requests put their headers in the reports and logs CI publishes.
async function signInToTestAccount(page: Page, baseURL: string, tag: string) {
  await page.goto('/robots.txt');
  // A redirect, such as to Vercel's login, would hand the key to another site.
  expect(new URL(page.url()).origin).toBe(new URL(baseURL).origin);
  const status = await page.evaluate(
    async ({ key, tag }) => {
      const response = await fetch('/api/e2e/users', {
        method: 'POST',
        redirect: 'error',
        headers: { 'x-e2e-key': key, 'content-type': 'application/json' },
        body: JSON.stringify({ tag }),
      });

      return response.status;
    },
    { key: process.env.E2E_KEY ?? '', tag }
  );
  expect(status, 'creation of a test account').toBe(204);
}

// `signedIn` leaves `page` logged in to an account that is deleted after the test.
export const test = base.extend<{ signedIn: undefined }>({
  signedIn: async ({ page, baseURL }, use) => {
    base.skip(
      !process.env.E2E_KEY && !process.env.CI,
      'E2E_KEY is not set, see docs/testing.md'
    );
    const site = baseURL ?? '';
    const tag = randomUUID();
    try {
      await signInToTestAccount(page, site, tag);
    } catch (error) {
      // A failed creation can leave an account. A failing cleanup must not replace the reason.
      await deleteTestAccounts(site, tag).catch(() => {});
      throw error;
    }
    await use(undefined);
    await deleteTestAccounts(site, tag);
  },
});
