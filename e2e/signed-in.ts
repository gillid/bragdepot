import { expect, test as base, type APIRequestContext } from '@playwright/test';

async function testAccounts(
  request: APIRequestContext,
  method: 'POST' | 'DELETE',
  data?: { userId: string }
) {
  let response;
  try {
    response = await request.fetch('/api/e2e/users', {
      method,
      data,
      headers: { 'x-e2e-key': process.env.E2E_KEY ?? '' },
    });
  } catch {
    // Playwright's error lists the request headers, and CI logs of a public repository are public.
    throw new Error(`${method} of a test account failed`);
  }
  expect(response.status(), `${method} of a test account`).toBeLessThan(300);

  return response;
}

// `signedIn` leaves `page` logged in to an account that exists only for this test.
export const test = base.extend<{ signedIn: { userId: string } }>({
  signedIn: async ({ page, request }, use) => {
    base.skip(
      !process.env.E2E_KEY && !process.env.CI,
      'E2E_KEY is not set, see docs/testing.md'
    );
    // page.request shares its cookies with the page.
    const response = await testAccounts(page.request, 'POST');
    const account: { userId: string } = await response.json();

    await use(account);

    await testAccounts(request, 'DELETE', account);
  },
});
