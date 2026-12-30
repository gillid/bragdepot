import type { Page } from '@playwright/test';

// A second tab of the same browser, to see whether an action in the first reloads it.
export async function openOtherTab(page: Page) {
  const other = await page.context().newPage();
  // It listens only once it is live.
  await other.goto('/account', { waitUntil: 'networkidle' });

  // Wrapped, so that awaiting this function does not await the reload.
  return { reloaded: other.waitForEvent('load') };
}
