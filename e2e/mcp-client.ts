import { expect, test as base } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { deleteTestAccounts } from './delete-test-accounts';
import { e2eKeyHeader, send, skipWithoutE2eKey } from './test-server';

const credentialsSchema = z.object({
  token: z.string(),
  encryptionKey: z.string(),
});

const answerSchema = z.union([
  z.object({
    result: z.object({
      content: z.array(z.object({ text: z.string() })),
      isError: z.boolean().optional(),
    }),
  }),
  z.object({ error: z.object({ message: z.string() }) }),
]);

interface Account {
  seedPushes?: number;
  seedDaysAgo?: number;
}

async function createClient(site: string, tag: string, account: Account) {
  const created = await send(
    site,
    '/api/e2e/users',
    'POST',
    { tag, mcp: true, ...account },
    e2eKeyHeader()
  );
  expect(created.status, 'creation of a test account').toBe(200);
  // Only counted: a failure message must not print a session into CI's logs.
  expect(created.headers.getSetCookie().length, 'session cookies').toBe(0);
  const { token, encryptionKey } = credentialsSchema.parse(
    await created.json()
  );

  // `key` replaces the account's own one; null sends none.
  async function callTool(
    name: string,
    args: object = {},
    { key = encryptionKey }: { key?: string | null } = {}
  ) {
    const response = await send(
      site,
      '/mcp',
      'POST',
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name, arguments: args },
      },
      {
        authorization: `Bearer ${token}`,
        ...(key !== null && { 'bragdepot-key': key }),
        accept: 'application/json, text/event-stream',
      }
    );
    expect(response.status, `call of ${name}`).toBe(200);
    const text = await response.text();
    // The answer comes as JSON or as one server-sent event.
    // Split on line feeds only: in a regex, `.` and `$` also stop at U+2028, which JSON leaves as is.
    const event = text.split('\n').find((line) => line.startsWith('data: '));
    const json = event?.slice('data: '.length) ?? text;
    const answer = answerSchema.parse(JSON.parse(json));
    // A protocol error, such as for a tool that does not exist.
    if ('error' in answer) {
      throw new Error(`${name}: ${answer.error.message}`);
    }
    const { result } = answer;

    return {
      text: result.content.map((part) => part.text).join('\n'),
      isError: Boolean(result.isError),
    };
  }

  // As the command of the `backup` tool does, with the account's token and key.
  async function download(bearer = token) {
    const response = await send(site, '/api/backup', 'GET', undefined, {
      authorization: `Bearer ${bearer}`,
      'bragdepot-key': encryptionKey,
    });

    return { status: response.status, text: await response.text() };
  }

  return { callTool, download };
}

type McpClient = Awaited<ReturnType<typeof createClient>>;

export const test = base.extend<{
  createMcpClient: (account?: Account) => Promise<McpClient>;
}>({
  createMcpClient: async ({ baseURL }, use) => {
    skipWithoutE2eKey();
    const site = baseURL ?? '';
    const tags: string[] = [];
    await use((account = {}) => {
      const tag = randomUUID();
      tags.push(tag);

      return createClient(site, tag, account);
    });
    await Promise.all(tags.map((tag) => deleteTestAccounts(site, tag)));
  },
});
