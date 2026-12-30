import { expect } from '@playwright/test';
import { expectNoViolations } from './accessibility';
import { test } from './signed-in';
import { openOtherTab } from './other-tab';

test(
  'logging out ends the session',
  { tag: '@auth' },
  async ({ page, signedIn: _ }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const otherTab = await openOtherTab(page);
    await page.getByRole('button', { name: 'e2e-tester' }).click();
    await page.getByRole('menuitem', { name: 'Log out' }).click();

    await expect(
      page.getByRole('link', { name: 'Log in / Sign up' })
    ).toBeVisible();
    await page.goto('/account');
    await expect(page).toHaveURL(/\/auth$/);
    await otherTab.reloaded;
  }
);

for (const path of ['/auth', '/auth?error=sign-in']) {
  test(`${path} passes the accessibility scan`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading')).toBeVisible();

    await expectNoViolations(page);
  });
}

test('the GitHub button starts the sign-in', async ({ page }) => {
  await page.goto('/auth');
  const button = page.getByRole('link', { name: 'Continue with GitHub' });
  await expect(button).toHaveAttribute('href', '/api/auth/github');

  const authorize = page.waitForRequest(
    /\/auth\/v1\/authorize\?provider=github/
  );
  // click() would wait for Supabase and GitHub to answer; only the request to them matters here.
  await expect(button).toBeVisible();
  await button.dispatchEvent('click');

  await authorize;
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
