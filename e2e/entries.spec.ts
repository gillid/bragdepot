import { expect } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { test } from './mcp-client';

const entriesSchema = z.array(
  z.object({ action: z.string(), createdAt: z.iso.datetime() })
);

const actions = (pulled: { text: string }) =>
  entriesSchema.parse(JSON.parse(pulled.text)).map(({ action }) => action);

const otherKey = () => `bdk_${randomBytes(32).toString('base64url')}`;

test.describe('entries over MCP', { tag: '@auth' }, () => {
  test('pushed notes are pulled back, oldest first', async ({
    createMcpClient,
  }) => {
    const client = await createMcpClient();

    expect(await client.callTool('push', { notes: 'Fixed a timeout' })).toEqual(
      { text: 'Saved ✓ 1 new.', isError: false }
    );
    await client.callTool('push', { notes: 'Łódź: cut p95 by 90% ✓' });

    expect(actions(await client.callTool('pull'))).toEqual([
      'Fixed a timeout',
      'Łódź: cut p95 by 90% ✓',
    ]);
  });

  test('each account has its own entries', async ({ createMcpClient }) => {
    const [first, second] = await Promise.all([
      createMcpClient(),
      createMcpClient(),
    ]);
    await first.callTool('push', { notes: 'Mine' });

    expect(actions(await second.callTool('pull'))).toEqual([]);
  });

  for (const [name, key, reason] of [
    ['another key', otherKey(), 'Wrong encryption key.'],
    ['a malformed key', 'bdk_short', 'Malformed encryption key.'],
    ['no key', null, 'Missing encryption key.'],
  ] as const) {
    test(`${name} neither reads nor writes`, async ({ createMcpClient }) => {
      const client = await createMcpClient();
      await client.callTool('push', { notes: 'Kept' });

      const pushed = await client.callTool('push', { notes: 'No' }, { key });
      const pulled = await client.callTool('pull', {}, { key });

      for (const refused of [pushed, pulled]) {
        expect(refused.isError).toBe(true);
        expect(refused.text).toContain(reason);
        expect(refused.text).not.toContain('Kept');
      }
      expect(actions(await client.callTool('pull'))).toEqual(['Kept']);
    });
  }
});
