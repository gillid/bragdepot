import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export async function expectNoViolations(page: Page) {
  // A control still fading, as from disabled to enabled, has colors that it never rests at.
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((animation) => animation instanceof CSSTransition)
        .map((animation) => animation.finished)
    )
  );
  const { violations } = await new AxeBuilder({ page })
    // Dev-only DevTools overlay.
    .exclude('devframes-onboard')
    .analyze();
  expect(violations).toEqual([]);
}
