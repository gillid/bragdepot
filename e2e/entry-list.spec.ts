import { expect } from '@playwright/test';
import { expectNoViolations } from './accessibility';
import { callTool, setUp } from './connect-page';
import { test } from './signed-in';

test.describe('entries page', { tag: '@auth' }, () => {
  test('entries are shown for the key, then edited and deleted', async ({
    page,
    signedIn: _,
  }) => {
    const secrets = await setUp(page);
    // With nothing to unlock, no key is asked for.
    await page.goto('/entries', { waitUntil: 'networkidle' });
    await expect(page.getByText('No entries yet.')).toBeVisible();
    await expect(page.getByLabel('Current key')).toHaveCount(0);
    await callTool(page, secrets, 'push', { notes: 'Fixed a timeout' });
    await callTool(page, secrets, 'push', { notes: 'Shipped billing' });
    await page.goto('/entries', { waitUntil: 'networkidle' });

    const cards = page.getByRole('article');
    await expect(cards).toHaveCount(0);
    // The browser points at the empty field instead of doing nothing.
    await page.getByRole('button', { name: 'Show entries' }).click();
    await expect(page.getByLabel('Current key')).toBeFocused();
    // Spaces are refused as a key, not silently ignored.
    await page.getByLabel('Current key').fill('   ');
    await page.getByRole('button', { name: 'Show entries' }).click();
    await expect(
      page.getByText('That is not your current key.').first()
    ).toBeVisible();
    // A failed load hands focus back to the field, to try again.
    await page.route('**/api/entries', (route) => route.abort());
    await page.getByLabel('Current key').fill(secrets.key);
    await page.getByRole('button', { name: 'Show entries' }).press('Enter');
    await expect(page.getByText('Loading failed.').first()).toBeVisible();
    await expect(page.getByLabel('Current key')).toBeFocused();
    await page.unroute('**/api/entries');
    await page.getByRole('button', { name: 'Show entries' }).click();
    await expect(cards).toHaveCount(2);
    await expect(page.getByText('2 of 2 entries')).toBeFocused();
    await expect(cards.first()).toContainText('Shipped billing');
    await expect(cards.first()).toContainText('Lacks: result');
    await expectNoViolations(page);

    await cards.first().getByRole('button', { name: 'Lacks: result' }).click();
    const form = page.getByRole('dialog', { name: 'Edit entry' });
    await expect(form.getByLabel('Result')).toBeFocused();
    await form.getByLabel('Result').fill('x'.repeat(1001));
    await expect(form.getByText('Too long to save.')).toBeAttached();
    await form.getByLabel('Result').fill('Revenue up');
    await form.getByLabel('Action').fill(' ');
    await expect(form.getByRole('status')).toHaveText('Action is required.');
    await form.getByLabel('Action').fill('Shipped billing');
    await expectNoViolations(page);
    // Neither an input method's Escape nor a failed save may take the shortcuts away.
    await form
      .getByLabel('Result')
      .dispatchEvent('keydown', { key: 'Escape', isComposing: true });
    // Safari reports the Escape that ends a composition only by this code.
    await form
      .getByLabel('Result')
      .dispatchEvent('keydown', { key: 'Escape', keyCode: 229 });
    await expect(form).toBeVisible();
    await page.route('**/api/entries/*', (route) => route.abort());
    // Saved from another field than the one the editor opened on.
    await form.getByLabel('Problem').focus();
    await page.keyboard.press('Control+Enter');
    await expect(page.getByText('Saving failed.').first()).toBeVisible();
    await expect(form.getByLabel('Problem')).toBeFocused();
    await page.unroute('**/api/entries/*');
    await page.keyboard.press('Control+Enter');
    await expect(form).toBeHidden();
    await expect(cards.first()).toContainText('Revenue up');
    await expect(cards.first()).not.toContainText('Lacks: result');
    const withMetadata = await callTool(page, secrets, 'pull', {
      metadata: true,
    });
    expect(withMetadata.text).toContain('Revenue up');
    expect(withMetadata.text).toContain('editedAt');

    const edit = cards.first().getByRole('button', { name: 'Edit' });
    await edit.click();
    await form.getByLabel('Action').fill('Discarded');
    await page.keyboard.press('Escape');
    await expect(form).toBeHidden();
    await expect(edit).toBeFocused();
    await expect(cards.first()).toContainText('Shipped billing');

    // Filling a gap removes its badge: focus moves to the count, and the page stays put.
    await page.setViewportSize({ width: 1280, height: 300 });
    await cards.last().getByRole('button', { name: 'Lacks: problem' }).click();
    await form.getByLabel('Problem').fill('Requests failed');
    await page.keyboard.press('Control+Enter');
    await expect(form).toBeHidden();
    await expect(page.getByText('2 of 2 entries')).toBeFocused();
    await expect(page.getByText('2 of 2 entries')).not.toBeInViewport();
    await page.setViewportSize({ width: 1280, height: 720 });

    // The key is remembered for the tab, so a reload asks for nothing.
    await page.reload({ waitUntil: 'networkidle' });
    await expect(cards).toHaveCount(2);
    await page.getByRole('combobox', { name: 'Filter entries' }).click();
    await page.getByRole('option', { name: 'Lacks: result' }).click();
    await expect(cards).toHaveCount(1);

    await cards.first().getByRole('button', { name: 'Delete' }).click();
    await expectNoViolations(page);
    await page.getByRole('button', { name: 'Delete for good' }).click();
    await expect(page.getByText('1 of 1 entry')).toBeHidden();
    await expect(page.getByText('0 of 1 entry')).toBeVisible();
    const pulled = (await callTool(page, secrets, 'pull')).text;
    expect(pulled).toContain('Shipped billing');
    expect(pulled).not.toContain('Fixed a timeout');
    expect(pulled).not.toContain('editedAt');

    await page.getByRole('searchbox').fill('no such words');
    await page.getByRole('button', { name: 'Clear search and filter' }).click();
    await expect(page.getByText('1 of 1 entry')).toBeFocused();
    await cards.first().getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Delete for good' }).click();
    await expect(page.locator(':focus')).toContainText('No entries yet.');
  });
});
