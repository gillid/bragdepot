import { expect } from '@playwright/test';
import { expectNoViolations } from './accessibility';
import { test } from './signed-in';

test.describe('signed in', { tag: '@auth' }, () => {
  test('the sidebar moves between account pages and marks the current one', async ({
    page,
    signedIn: _,
  }) => {
    await page.goto('/access-token', { waitUntil: 'networkidle' });
    const sidebar = page.getByRole('navigation', { name: 'Your account' });
    await sidebar.getByRole('link', { name: 'Usage' }).click();

    await expect(page).toHaveURL(/\/usage$/);
    await expect(sidebar.locator('[aria-current="page"]')).toHaveText('Usage');
    // Skipping to the main content must not land on the navigation.
    await expect(page.getByRole('main').getByRole('navigation')).toHaveCount(0);
    await expectNoViolations(page);
  });

  test('a pressed sidebar link fades its text', async ({
    page,
    signedIn: _,
  }) => {
    await page.goto('/access-token', { waitUntil: 'networkidle' });
    const link = page
      .getByRole('navigation', { name: 'Your account' })
      .getByRole('link', { name: 'Usage' });
    await link.hover();
    const color = await link.evaluate((el) => getComputedStyle(el).color);
    await page.mouse.down();

    await expect(link).not.toHaveCSS('color', color);
  });

  test('a narrow screen has the account menu instead of the sidebar', async ({
    page,
    signedIn: _,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/access-token', { waitUntil: 'networkidle' });

    await expect(
      page.getByRole('navigation', { name: 'Your account' })
    ).toBeHidden();
    await page.getByRole('button', { name: 'e2e-tester' }).click();
    await expect(page.getByRole('menuitem', { name: 'Usage' })).toBeVisible();
  });

  test('the logo leads back from a public page to the dashboard', async ({
    page,
    signedIn: _,
  }) => {
    await page.goto('/privacy', { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('navigation', { name: 'Your account' })
    ).toHaveCount(0);
    await page.getByRole('link', { name: 'BragDepot' }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
  });
});
