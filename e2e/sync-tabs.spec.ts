import type { Page } from '@playwright/test';
import { download, openBackupPage, restore } from './backup-page';
import { setUp } from './connect-page';
import { test } from './signed-in';

// A tab listens only once it is live.
const open = (page: Page) =>
  page.goto('/account', { waitUntil: 'networkidle' });

test.describe('two tabs', { tag: '@auth' }, () => {
  let other: Page;

  test.beforeEach(async ({ page, context, signedIn: _ }) => {
    await open(page);
    other = await context.newPage();
    await open(other);
  });

  test('logging out in one reloads the other', async ({ page }) => {
    const reloaded = page.waitForEvent('load');

    await other.getByRole('button', { name: 'e2e-tester' }).click();
    await other.getByRole('menuitem', { name: 'Log out' }).click();

    await reloaded;
  });

  test('deleting the account in one reloads the other', async ({ page }) => {
    const reloaded = page.waitForEvent('load');

    await other.getByRole('button', { name: 'Delete account' }).click();
    await other.getByRole('button', { name: 'Delete for good' }).click();

    await reloaded;
  });

  test('replacing the key in one reloads the other', async ({ page }) => {
    await setUp(other);
    const reloaded = page.waitForEvent('load');

    await other.getByRole('button', { name: 'Replace key' }).click();
    await other.getByRole('button', { name: 'I lost my key' }).click();
    await other
      .getByRole('button', { name: 'Delete entries and replace' })
      .click();

    await reloaded;
  });

  test('a replacement confirmed by the status check reloads the other', async ({
    page,
  }) => {
    await setUp(other);
    await other.route('**/api/encryption-key', async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      // The server takes the key, and the tab never hears of it.
      await route.fetch();
      await route.abort();
    });
    const reloaded = page.waitForEvent('load');

    await other.getByRole('button', { name: 'Replace key' }).click();
    await other.getByRole('button', { name: 'I lost my key' }).click();
    await other
      .getByRole('button', { name: 'Delete entries and replace' })
      .click();

    await reloaded;
  });

  test('restoring a backup in one reloads the other', async ({ page }) => {
    const { key } = await setUp(other);
    await openBackupPage(other, key);
    const file = await download(other);
    const reloaded = page.waitForEvent('load');

    await restore(other, file);

    await reloaded;
  });
});
