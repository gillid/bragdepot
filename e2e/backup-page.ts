import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

export async function openBackupPage(page: Page, key: string) {
  await page.goto('/backup');
  // Typed before the page is live, the key would be lost.
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Current key').fill(key);
}

export async function download(page: Page) {
  const saved = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download backup' }).click();

  return readFile(await (await saved).path(), 'utf8');
}

export async function askToRestore(page: Page, content: string) {
  await page.getByLabel('Backup file').setInputFiles({
    name: 'bragdepot-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(content),
  });
  await page.getByRole('button', { name: 'Restore' }).click();
}

export const confirmRestore = (page: Page) =>
  page.getByRole('button', { name: 'Replace entries' }).click();

export async function restore(page: Page, content: string) {
  await askToRestore(page, content);
  await confirmRestore(page);
}
