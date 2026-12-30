import { expect, type Page } from '@playwright/test';
import { test } from './signed-in';

// A tab listens only once it is live.
const open = (page: Page) =>
  page.goto('/account', { waitUntil: 'networkidle' });

async function deleteAccount(page: Page) {
  await page.getByRole('button', { name: 'Delete account' }).click();
  await page.getByRole('button', { name: 'Delete for good' }).click();
}

test.describe('two tabs', { tag: '@auth' }, () => {
  let other: Page;

  test.beforeEach(async ({ page, context, signedIn: _ }) => {
    await open(page);
    other = await context.newPage();
    await open(other);
  });

  // Only a reload sends a page that stayed put to log in.
  const expectReloaded = (page: Page) => expect(page).toHaveURL(/\/auth$/);

  test('logging out in one reloads the other', async ({ page }) => {
    await other.getByRole('button', { name: 'e2e-tester' }).click();
    await other.getByRole('menuitem', { name: 'Log out' }).click();

    await expectReloaded(page);
  });

  test('deleting the account in one reloads the other', async ({ page }) => {
    await deleteAccount(other);

    await expectReloaded(page);
  });

  test('an ended session noticed in one reloads the other', async ({
    page,
  }) => {
    // Past the page, so that nothing asks the tabs to sync yet.
    await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST' }));

    await deleteAccount(other);

    await expectReloaded(page);
  });
});
