import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    // Dev-only DevTools overlay.
    .exclude('devframes-onboard')
    .analyze();
  expect(violations).toEqual([]);
}
