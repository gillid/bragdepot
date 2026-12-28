import { expect, type Page } from '@playwright/test';
import { test } from './signed-in';

// Headless Chromium hides scrollbars, which would hide the shift this guards against.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

async function headingLeft(page: Page) {
  const box = await page.locator('main h1').boundingBox();

  return box?.x;
}

test.describe('signed in', { tag: '@auth' }, () => {
  test('the content stays put between pages and behind overlays', async ({
    page,
    signedIn: _,
  }) => {
    await page.setViewportSize({ width: 1280, height: 400 });
    await page.goto('/usage', { waitUntil: 'networkidle' });
    const left = await headingLeft(page);

    await page.goto('/account', { waitUntil: 'networkidle' });
    expect(await headingLeft(page)).toBe(left);

    await page.getByRole('button', { name: 'e2e-tester' }).click();
    await expect(page.getByRole('menu')).toBeVisible();
    expect(await headingLeft(page)).toBe(left);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Delete account' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await headingLeft(page)).toBe(left);
  });
});
