import { expect, mergeTests, type Page } from '@playwright/test';
import { z } from 'zod';
import { expectNoViolations } from './accessibility';
import {
  askToRestore,
  confirmRestore,
  download,
  openBackupPage,
  restore,
} from './backup-page';
import { callTool, setUp } from './connect-page';
import { changeEntry } from './foreign-entry';
import { test as mcpTest } from './mcp-client';
import { test as signedInTest } from './signed-in';
import { openOtherTab } from './other-tab';

// A second account comes with the MCP client, which signs nobody in.
const test = mergeTests(signedInTest, mcpTest);

const backupSchema = z.object({
  format: z.literal('bragdepot-backup'),
  version: z.literal(1),
  entries: z.array(z.object({ action: z.string() })),
});

const actions = (text: string) =>
  backupSchema.parse(JSON.parse(text)).entries.map(({ action }) => action);

test.describe('backup', { tag: '@auth' }, () => {
  test('a restore brings back exactly what was downloaded', async ({
    page,
    signedIn: _,
  }) => {
    const secrets = await setUp(page);
    await callTool(page, secrets, 'push', { notes: 'First' });
    await callTool(page, secrets, 'push', { notes: 'Second' });
    await openBackupPage(page, secrets.key);
    await expectNoViolations(page);

    const file = await download(page);
    expect(actions(file)).toEqual(['First', 'Second']);
    await callTool(page, secrets, 'push', { notes: 'Added later' });
    // As if one had been edited before the download.
    const editedAt = '2099-01-01T00:00:00.000Z';
    const edited = file.replace('"createdAt":', `"editedAt":"${editedAt}",$&`);
    await askToRestore(page, edited);
    await expect(page.getByRole('dialog')).toContainText(
      "All stored entries (3) will be deleted and replaced by the file's entries (2)."
    );
    const otherTab = await openOtherTab(page);
    await confirmRestore(page);

    await expect(page.getByText('Backup restored ✓').first()).toBeVisible();
    const { text: pulled } = await callTool(page, secrets, 'pull', {
      metadata: true,
    });
    expect(pulled).toContain(editedAt);
    expect(pulled).toContain('First');
    expect(pulled).toContain('Second');
    expect(pulled).not.toContain('Added later');
    await otherTab.reloaded;
  });

  test('a wrong key restores nothing', async ({ page, signedIn: _ }) => {
    const secrets = await setUp(page);
    await callTool(page, secrets, 'push', { notes: 'Kept' });
    await openBackupPage(page, `bdk_${'A'.repeat(43)}`);

    await restore(
      page,
      '{"format":"bragdepot-backup","version":1,"exportedAt":"2026-01-01T00:00:00Z","entries":[]}'
    );

    await expect(
      page.getByText('That is not your current key.').first()
    ).toBeVisible();
    expect((await callTool(page, secrets, 'pull')).text).toContain('Kept');
  });

  test('a key with an invisible character is named as wrong', async ({
    page,
    signedIn: _,
  }) => {
    const secrets = await setUp(page);
    await openBackupPage(page, `${secrets.key}\u200B`);

    await page.getByRole('button', { name: 'Download backup' }).click();

    await expect(
      page.getByText('That is not your current key.').first()
    ).toBeVisible();
  });

  test('a good file after a bad one, then paging and no changes across accounts', async ({
    page,
    signedIn: _,
    createMcpClient,
  }) => {
    const secrets = await setUp(page);
    await openBackupPage(page, secrets.key);
    await page.getByLabel('Backup file').setInputFiles({
      name: 'notes.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{}'),
    });
    await expect(page.getByText('Not a BragDepot backup.')).toBeVisible();

    // Enough entries for a second page of the entries list.
    const createdAt = '2026-01-01T12:00:00Z';
    const entries = Array.from({ length: 21 }, (_, index) => ({
      action: `Entry ${index}`,
      createdAt,
    }));
    const restoring = page.waitForRequest('**/api/backup');
    await restore(
      page,
      JSON.stringify({
        format: 'bragdepot-backup',
        version: 1,
        exportedAt: createdAt,
        entries,
      })
    );
    const { userId } = z
      .object({ userId: z.string() })
      .parse((await restoring).postDataJSON());

    await expect(page.getByText('Backup restored ✓').first()).toBeVisible();
    await expect(page.getByLabel('Backup file')).toHaveValue(/backup/);

    await page.goto('/entries', { waitUntil: 'networkidle' });
    // Its button is disabled once the last page is reached.
    await page.getByRole('button', { name: 'Next Page' }).press('Enter');
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(page.getByText('21 of 21 entries')).toBeFocused();
    // The suite's browser reads dates as Americans do.
    await expect(
      page.getByRole('heading', { name: 'Added Jan 1, 2026' })
    ).toBeVisible();

    // Another account's entry can be neither edited nor deleted.
    const other = await createMcpClient();
    await other.callTool('push', { notes: 'Not yours' });
    const [theirs] = z
      .array(z.object({ id: z.string() }))
      .parse(JSON.parse((await other.callTool('pull')).text));
    const entryId = theirs?.id ?? '';
    expect(
      await changeEntry(page, { entryId, userId, key: secrets.key })
    ).toEqual({ edit: 404, deletion: 204 });
    expect((await other.callTool('pull')).text).toContain('Not yours');
  });

  test('an invalid file is refused as one', async ({ page, signedIn: _ }) => {
    const secrets = await setUp(page);
    await openBackupPage(page, secrets.key);

    await restore(
      page,
      '{"format":"bragdepot-backup","version":2,"exportedAt":"2026-01-01T00:00:00Z","entries":[]}'
    );

    await expect(
      page.getByText('That file is not a valid backup.').first()
    ).toBeVisible();
  });

  // Lets the server answer one kind of request, and keeps the answer from the page.
  async function hold(page: Page, url: string, method: string) {
    let release = () => {};
    let answer = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    const answered = new Promise<void>((resolve) => (answer = resolve));
    await page.route(url, async (route) => {
      if (route.request().method() !== method) return route.continue();
      // Playwright's error lists the request's headers, and CI publishes it.
      const response = await route.fetch().catch(() => {
        throw new Error('The held request failed.');
      });
      answer();
      await released;
      await route.fulfill({ response });
    });

    return { answered, release: () => release() };
  }

  const storedKeys = (page: Page) =>
    page.evaluate(() => JSON.stringify({ ...sessionStorage }));

  test('logging out during a download keeps no key', async ({
    page,
    signedIn: _,
  }) => {
    const secrets = await setUp(page);
    await openBackupPage(page, secrets.key);
    const held = await hold(page, '**/api/backup', 'GET');
    await page.getByRole('button', { name: 'Download backup' }).click();
    await held.answered;
    await page.getByRole('button', { name: 'e2e-tester' }).click();
    await page.getByRole('menuitem', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/$/);

    const saved = page.waitForEvent('download');
    held.release();
    await saved;

    expect(await storedKeys(page)).not.toContain(secrets.key);
  });

  test('leaving during a replacement still drops the old key', async ({
    page,
    signedIn: _,
  }) => {
    const secrets = await setUp(page);
    await openBackupPage(page, secrets.key);
    await download(page);
    // Moved within the app, so that going back keeps the request alive.
    const nav = page.getByRole('navigation', { name: 'Your account' });
    await nav.getByRole('link', { name: 'Dashboard' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await nav.getByRole('link', { name: 'Connect' }).click();
    await expect(page.getByText('Last used:')).toBeVisible();
    const held = await hold(page, '**/api/encryption-key', 'POST');
    await page.getByRole('button', { name: 'Replace key' }).click();
    const asked = page.waitForRequest('**/api/encryption-key');
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Replace key' })
      .click();
    await asked;
    await held.answered;
    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard$/);
    expect(await storedKeys(page)).toContain(secrets.key);

    held.release();

    await expect.poll(() => storedKeys(page)).not.toContain(secrets.key);
  });

  test('the key dialog links to the backup page', async ({
    page,
    signedIn: _,
  }) => {
    await setUp(page);
    await page.getByRole('button', { name: 'Replace key' }).click();

    await page.getByRole('link', { name: 'Backup page' }).click();

    await expect(page).toHaveURL(/\/backup$/);
  });
});
