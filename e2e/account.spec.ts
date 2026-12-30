import { expect, type Page } from '@playwright/test';
import { expectNoViolations } from './accessibility';
import { test } from './signed-in';
import { openOtherTab } from './other-tab';

async function openDeletionDialog(page: Page) {
  // The button does nothing until the page has hydrated.
  await page.goto('/account', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Delete account' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete account?' });
  // A scan of a half-faded dialog would report contrast it does not have.
  await dialog.evaluate((element) =>
    Promise.all(
      element.getAnimations({ subtree: true }).map(({ finished }) => finished)
    )
  );

  return dialog;
}

test.describe('signed in', { tag: '@auth' }, () => {
  test('the account menu leads to an accessible account page', async ({
    page,
    signedIn: _,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'e2e-tester' }).click();
    await page.getByRole('menuitem', { name: 'Account' }).click();

    await expect(
      page.getByRole('heading', { name: 'Account', exact: true })
    ).toBeVisible();
    await expect(
      page.getByText('Signed in with GitHub as e2e-tester')
    ).toBeVisible();
    await expectNoViolations(page);
  });

  test('the deletion dialog passes the accessibility scan', async ({
    page,
    signedIn: _,
  }) => {
    const dialog = await openDeletionDialog(page);
    await expect(dialog).toBeVisible();

    await expectNoViolations(page);
  });

  test('deleting the account logs the visitor out', async ({
    page,
    signedIn: _,
  }) => {
    const dialog = await openDeletionDialog(page);
    const otherTab = await openOtherTab(page);
    await dialog.getByRole('button', { name: 'Delete for good' }).click();

    await expect(page.getByText('Account deleted ✓').first()).toBeVisible();
    await page.goto('/account');
    await expect(page).toHaveURL(/\/auth$/);
    await otherTab.reloaded;
  });

  test('a page of another account is told to reload', async ({
    page,
    signedIn: _,
  }) => {
    const dialog = await openDeletionDialog(page);
    // As a page that was loaded before another account signed in would send.
    await page.route('**/api/account', (route) =>
      route.continue({
        postData: { userId: '7d9d1b52-57a4-4a43-9a53-0e4f4a0c9b77' },
      })
    );
    await dialog.getByRole('button', { name: 'Delete for good' }).click();

    await expect(
      page.getByText('You are now logged in to another account.').first()
    ).toBeVisible();
  });

  test('deleting after the session ended elsewhere asks to log in', async ({
    page,
    signedIn: _,
  }) => {
    const dialog = await openDeletionDialog(page);
    // As another tab would, and from the page, which keeps cookies out of the reports.
    await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST' }));
    await dialog.getByRole('button', { name: 'Delete for good' }).click();

    await expect(page).toHaveURL(/\/auth\?error=session$/);
  });
});

test('/account sends a logged-out visitor to log in', async ({ page }) => {
  await page.goto('/account');

  await expect(page).toHaveURL(/\/auth$/);
});
