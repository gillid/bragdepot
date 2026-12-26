import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const paths = [
  '/',
  '/auth',
  '/auth?error=sign-in',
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
  '/account',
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

for (const path of protectedPaths) {
  test(`${path} sends a logged-out visitor to log in`, async ({ page }) => {
    await page.goto(path);

    await expect(page).toHaveURL(/\/auth$/);
  });
}

test('the GitHub button starts the sign-in', async ({ page, request }) => {
  await page.goto('/auth');
  const button = page.getByRole('link', { name: 'Continue with GitHub' });
  await expect(button).toHaveAttribute('href', '/api/auth/github');

  const response = await request.get('/api/auth/github', { maxRedirects: 0 });

  expect(response.headers().location).toContain(
    '/auth/v1/authorize?provider=github'
  );
});

test('a cancelled sign-in comes back with an explanation', async ({ page }) => {
  await page.goto('/api/auth/callback?error=access_denied');

  await expect(page).toHaveURL(/\/auth\?error=sign-in$/);
  await expect(page.getByRole('alert')).toContainText('did not finish');
});

test('an ended session is explained on the log-in page', async ({ page }) => {
  await page.goto('/auth?error=session');

  await expect(page.getByRole('alert')).toContainText('session ended');
});

test('the header button leads to log in', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('link', { name: 'Log in / Sign up' }).click();
  await expect(
    page.getByRole('heading', { name: 'Log in / Sign up' })
  ).toBeVisible();
});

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
