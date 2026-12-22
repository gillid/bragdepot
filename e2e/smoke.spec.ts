import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const paths = [
  '/',
  '/privacy',
  '/terms',
  '/dashboard',
  '/access-token',
  '/encryption-key',
  '/backup',
  '/usage',
  '/no-such-page',
];

for (const path of paths) {
  test(`${path} passes the accessibility scan`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading')).toBeVisible();

    const { violations } = await new AxeBuilder({ page })
      // Dev-only DevTools overlay.
      .exclude('devframes-onboard')
      .analyze();
    expect(violations).toEqual([]);
  });
}

test('footer links lead to the legal pages', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('button', { name: 'Log in / Sign up' })
  ).toBeVisible();

  await page.getByRole('link', { name: 'Privacy' }).click();
  await expect(page.getByRole('heading', { name: 'Privacy' })).toBeVisible();
});

test('an unknown page offers a way home', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.getByText('Page not found.')).toBeVisible();

  await page.getByRole('link', { name: 'Back to home' }).click();
  await expect(page.getByRole('heading', { name: 'BragDepot' })).toBeVisible();
});
