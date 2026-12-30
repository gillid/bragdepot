import { expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { expectNoViolations } from './accessibility';
import { callTool, openPage, setUp } from './connect-page';
import { test } from './signed-in';

const backupSchema = z.object({
  format: z.literal('bragdepot-backup'),
  version: z.literal(1),
  entries: z.array(z.object({ action: z.string() })),
});

const actions = (text: string) =>
  backupSchema.parse(JSON.parse(text)).entries.map(({ action }) => action);

async function openBackupPage(page: Page, key: string) {
  await page.goto('/backup');
  // Typed before the page is live, the key would be lost.
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Current key').fill(key);
}

async function download(page: Page) {
  const saved = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download backup' }).click();

  return readFile(await (await saved).path(), 'utf8');
}

async function askToRestore(page: Page, content: string) {
  await page.getByLabel('Backup file').setInputFiles({
    name: 'bragdepot-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(content),
  });
  await page.getByRole('button', { name: 'Restore' }).click();
}

const confirmRestore = (page: Page) =>
  page.getByRole('button', { name: 'Replace entries' }).click();

async function restore(page: Page, content: string) {
  await askToRestore(page, content);
  await confirmRestore(page);
}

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
    await askToRestore(page, file);
    await expect(page.getByRole('dialog')).toContainText(
      "All stored entries (3) will be deleted and replaced by the file's entries (2)."
    );
    await confirmRestore(page);

    await expect(page.getByText('Backup restored ✓').first()).toBeVisible();
    const pulled = (await callTool(page, secrets, 'pull')).text;
    expect(pulled).toContain('First');
    expect(pulled).toContain('Second');
    expect(pulled).not.toContain('Added later');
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
      const response = await route.fetch();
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

  test('replacing the key downloads a backup first', async ({
    page,
    signedIn: _,
  }) => {
    const secrets = await setUp(page);
    await callTool(page, secrets, 'push', { notes: 'Before the new key' });
    await openPage(page);
    await page.getByRole('button', { name: 'Replace key' }).click();
    const dialog = page.getByRole('dialog', { name: /key/ });
    await dialog.getByLabel('Current key').fill(secrets.key);

    const saved = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Replace key' }).click();

    const file = await readFile(await (await saved).path(), 'utf8');
    expect(actions(file)).toEqual(['Before the new key']);
    await expect(page.getByText('Key replaced ✓').first()).toBeVisible();
  });

  test('nothing in the dialog can be used while the backup downloads', async ({
    page,
    signedIn: _,
  }) => {
    const secrets = await setUp(page);
    await openPage(page);
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/api/backup', async (route) => {
      await released;
      await route.continue();
    });
    await page.getByRole('button', { name: 'Replace key' }).click();
    const dialog = page.getByRole('dialog', { name: /key/ });
    await dialog.getByLabel('Current key').fill(secrets.key);

    await dialog.getByRole('button', { name: 'Replace key' }).click();

    for (const name of ['Cancel', 'I lost my key', 'Replace key']) {
      await expect(dialog.getByRole('button', { name })).toBeDisabled();
    }
    await expect(dialog.getByLabel('Current key')).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    release();
    await expect(dialog).toBeHidden();
  });

  test('a failed backup leaves the key as it is', async ({
    page,
    signedIn: _,
  }) => {
    const secrets = await setUp(page);
    await openPage(page);
    await page.route('**/api/backup', (route) => route.abort());
    await page.getByRole('button', { name: 'Replace key' }).click();
    const dialog = page.getByRole('dialog', { name: /key/ });
    await dialog.getByLabel('Current key').fill(secrets.key);

    await dialog.getByRole('button', { name: 'Replace key' }).click();

    await expect(
      page.getByText('Backup download failed.').first()
    ).toBeVisible();
    expect((await callTool(page, secrets, 'ping')).text).toContain('Key ✓');
  });

  test('an agent downloads with its token and key', async ({
    page,
    signedIn: _,
  }) => {
    const secrets = await setUp(page);
    await callTool(page, secrets, 'push', { notes: 'Saved by the agent' });
    expect((await callTool(page, secrets, 'backup')).text).toContain(
      '/api/backup'
    );
    // Without the session, as curl would be.
    const get = (token: string) =>
      page.evaluate(
        async ({ token, key }) => {
          const response = await fetch('/api/backup', {
            credentials: 'omit',
            headers: {
              authorization: `Bearer ${token}`,
              'bragdepot-key': key,
            },
          });

          return { status: response.status, text: await response.text() };
        },
        { token, key: secrets.key }
      );

    expect(actions((await get(secrets.token)).text)).toEqual([
      'Saved by the agent',
    ]);
    expect((await get('bd_wrong')).status).toBe(401);
  });
});
