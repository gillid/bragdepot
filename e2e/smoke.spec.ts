import { expect, test } from '@playwright/test';
import { expectNoViolations } from './accessibility';

const paths = [
  '/',
  '/privacy',
  '/terms',
  '/no-such-page',
];

const protectedPaths = [
  '/dashboard',
  '/access-token',
  '/encryption-key',
  '/backup',
  '/usage',
];

for (const path of paths) {
  test(`${path} passes the accessibility scan`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading')).toBeVisible();

    await expectNoViolations(page);
  });
}

for (const path of protectedPaths) {
  test(`${path} sends a logged-out visitor to log in`, async ({ page }) => {
    await page.goto(path);

    await expect(page).toHaveURL(/\/auth$/);
  });
}

test('footer links lead to the legal pages', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('link', { name: 'Privacy' }).click();
  await expect(page.getByRole('heading', { name: 'Privacy' })).toBeVisible();
});

test('an unknown page offers a way home', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.getByText('Page not found.')).toBeVisible();

  await page.getByRole('link', { name: 'Back to home' }).click();
  await expect(page.getByRole('heading', { name: 'BragDepot' })).toBeVisible();
});

test('the health check reaches the database', async ({ request }) => {
  const response = await request.get('/api/health');

  expect(await response.json()).toEqual({ status: 'ok' });
});
