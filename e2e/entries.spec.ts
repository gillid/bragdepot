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
      { text: expect.stringContaining('Saved ✓ 1 new.'), isError: false }
    );
    await client.callTool('push', { notes: 'Łódź: cut p95 by 90% ✓' });

    expect(actions(await client.callTool('pull'))).toEqual([
      'Fixed a timeout',
      'Łódź: cut p95 by 90% ✓',
    ]);
  });

  test('an agent downloads a backup with its token and key', async ({
    createMcpClient,
  }) => {
    const client = await createMcpClient();
    await client.callTool('push', { notes: 'Saved by the agent' });

    expect((await client.callTool('backup')).text).toContain('/api/backup');
    const { text } = await client.download();
    expect(JSON.parse(text)).toMatchObject({
      format: 'bragdepot-backup',
      entries: [{ action: 'Saved by the agent' }],
    });
    expect((await client.download('bd_wrong')).status).toBe(401);
  });

  test('each account has its own entries', async ({ createMcpClient }) => {
    const [first, second] = await Promise.all([
      createMcpClient(),
      createMcpClient(),
    ]);
    await first.callTool('push', { notes: 'Mine' });

    expect(actions(await second.callTool('pull'))).toEqual([]);
  });

  test('notes over 1000 characters are refused', async ({
    createMcpClient,
  }) => {
    const client = await createMcpClient();

    const kept = await client.callTool('push', { notes: 'a'.repeat(1000) });
    const refused = await client.callTool('push', { notes: 'a'.repeat(1001) });

    expect(kept.isError).toBe(false);
    expect(refused.isError).toBe(true);
    expect(actions(await client.callTool('pull'))).toHaveLength(1);
  });

  test('a burst is cut off after ten calls, until a slot frees up', async ({
    createMcpClient,
  }) => {
    const client = await createMcpClient();

    const answers = await Promise.all(
      Array.from({ length: 15 }, () => client.callTool('pull'))
    );

    const refused = answers.filter(({ isError }) => isError);
    // A slot or two can free up while the calls run.
    expect(answers.length - refused.length).toBeGreaterThanOrEqual(10);
    expect(answers.length - refused.length).toBeLessThanOrEqual(12);
    expect(refused[0]?.text).toBe(
      'Too many calls. Try again in a few seconds. Pull failed.'
    );

    // The refill time itself, which only waiting can show.
    await new Promise((resolve) => setTimeout(resolve, 6500));
    expect((await client.callTool('pull')).isError).toBe(false);
  });

  test('the 201st push of a week is refused', async ({ createMcpClient }) => {
    const client = await createMcpClient({ seedPushes: 199 });

    const last = await client.callTool('push', { notes: 'The 200th' });
    const refused = await client.callTool('push', { notes: 'One too many' });

    expect(last.isError).toBe(false);
    expect(refused.text).toContain('Weekly limit of 200 pushes reached.');
    expect(actions(await client.callTool('pull'))).toEqual(['The 200th']);
  });

  test('pushes sent together cannot pass the weekly limit', async ({
    createMcpClient,
  }) => {
    const client = await createMcpClient({ seedPushes: 199 });

    const answers = await Promise.all(
      Array.from({ length: 8 }, () =>
        client.callTool('push', { notes: 'Raced' })
      )
    );

    expect(answers.filter(({ isError }) => !isError)).toHaveLength(1);
    expect(actions(await client.callTool('pull'))).toHaveLength(1);
  });

  test('pushes of an earlier week do not count', async ({
    createMcpClient,
  }) => {
    const client = await createMcpClient({
      seedPushes: 200,
      seedDaysAgo: 8,
    });

    const pushed = await client.callTool('push', { notes: 'A new week' });

    expect(pushed.isError).toBe(false);
  });

  for (const [name, key, reason] of [
    ['another key', otherKey(), 'Wrong encryption key.'],
    ['a malformed key', 'bdk_short', 'Malformed encryption key.'],
    [
      'no key',
      null,
      'Missing encryption key. Send it in the BragDepot-Key header.',
    ],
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
