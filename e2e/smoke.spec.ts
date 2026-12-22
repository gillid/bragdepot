import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('home page renders inside the layout', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'BragDepot' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Log in / Sign up' })
  ).toBeVisible();

  const { violations } = await new AxeBuilder({ page })
    // Dev-only DevTools overlay.
    .exclude('devframes-onboard')
    .analyze();
  expect(violations).toEqual([]);

  await page.getByRole('link', { name: 'Privacy' }).click();
  await expect(page.getByRole('heading', { name: 'Privacy' })).toBeVisible();
});
