import { expect, type Page } from '@playwright/test';
import { test } from './signed-in';

// A tab announces its account only once it is live.
const open = (page: Page, path: string) =>
  page.goto(path, { waitUntil: 'networkidle' });

test.describe('two tabs', { tag: '@auth' }, () => {
  test('logging out in one reloads the other', async ({
    page,
    context,
    signedIn: _,
  }) => {
    await open(page, '/account');
    const other = await context.newPage();
    await open(other, '/privacy');

    await other.getByRole('button', { name: 'e2e-tester' }).click();
    await other.getByRole('menuitem', { name: 'Log out' }).click();

    // Only a reload sends a page that stayed put to log in.
    await expect(page).toHaveURL(/\/auth$/);
  });

  test('a tab loaded after the session ended reloads the older one', async ({
    page,
    context,
    signedIn: _,
  }) => {
    await open(page, '/account');
    // Past the page, so that no tab announces the change itself.
    await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST' }));

    await open(await context.newPage(), '/privacy');

    await expect(page).toHaveURL(/\/auth$/);
  });

  test('a missing page does not pass for another login', async ({
    page,
    context,
    signedIn: _,
  }) => {
    await open(page, '/account');
    let reloads = 0;
    page.on('load', () => reloads++);

    const other = await context.newPage();
    await open(other, '/no-such-page');

    await expect(
      other.getByRole('button', { name: 'e2e-tester' })
    ).toBeVisible();
    expect(reloads).toBe(0);
  });
});
