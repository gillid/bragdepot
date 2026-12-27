import { expect, type Page } from '@playwright/test';
import { expectNoViolations } from './accessibility';
import { test } from './signed-in';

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
    await dialog.getByRole('button', { name: 'Delete for good' }).click();

    await expect(page.getByText('Account deleted ✓').first()).toBeVisible();
    await page.goto('/account');
    await expect(page).toHaveURL(/\/auth$/);
  });

  test('deleting after the session ended elsewhere asks to log in', async ({
    page,
    signedIn: _,
  }) => {
    const dialog = await openDeletionDialog(page);
    // As another tab would.
    // Sent by the page, which keeps its cookies out of the reports.
    await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST' }));
    await dialog.getByRole('button', { name: 'Delete for good' }).click();

    await expect(page).toHaveURL(/\/auth\?error=session$/);
  });
});

test('/account sends a logged-out visitor to log in', async ({ page }) => {
  await page.goto('/account');

  await expect(page).toHaveURL(/\/auth$/);
});
