import { expect, test as base, type Page } from '@playwright/test';

interface TestAccountCall {
  method: 'POST' | 'DELETE';
  userId?: string;
  key: string;
}

// Sent by the page: the headers of Playwright's own requests end up in the reports and logs CI publishes.
async function testAccounts(
  page: Page,
  method: TestAccountCall['method'],
  userId?: string
) {
  // A static page, so that no navigation of the app can interrupt the request.
  await page.goto('/robots.txt');
  const { status, body } = await page.evaluate(
    async ({ method, userId, key }: TestAccountCall) => {
      const response = await fetch('/api/e2e/users', {
        method,
        headers: { 'x-e2e-key': key, 'content-type': 'application/json' },
        body: userId ? JSON.stringify({ userId }) : undefined,
      });

      return { status: response.status, body: await response.text() };
    },
    { method, userId, key: process.env.E2E_KEY ?? '' }
  );
  expect(status, `${method} of a test account`).toBeLessThan(300);

  return body;
}

// `signedIn` leaves `page` logged in to an account that exists only for this test.
export const test = base.extend<{ signedIn: { userId: string } }>({
  signedIn: async ({ page }, use) => {
    base.skip(
      !process.env.E2E_KEY && !process.env.CI,
      'E2E_KEY is not set, see docs/testing.md'
    );
    const account: { userId: string } = JSON.parse(
      await testAccounts(page, 'POST')
    );

    await use(account);

    await testAccounts(page, 'DELETE', account.userId);
  },
});
