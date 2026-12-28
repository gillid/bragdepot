import { expect, test as base } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { deleteTestAccounts } from './delete-test-accounts';

// Node's fetch, which Playwright does not record in its reports.
function post(
  site: string,
  path: string,
  body: object,
  headers: Record<string, string>
) {
  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

  return fetch(new URL(path, site), {
    method: 'POST',
    // A redirect would carry the secrets elsewhere.
    redirect: 'error',
    headers: {
      'content-type': 'application/json',
      ...(bypass && { 'x-vercel-protection-bypass': bypass }),
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

const credentialsSchema = z.object({ token: z.string() });

const answerSchema = z.object({
  result: z.object({
    content: z.array(z.object({ text: z.string() })),
    isError: z.boolean().optional(),
  }),
});

async function createClient(site: string, tag: string) {
  const created = await post(
    site,
    '/api/e2e/users',
    { tag, mcp: true },
    { 'x-e2e-key': process.env.E2E_KEY ?? '' }
  );
  expect(created.status, 'creation of a test account').toBe(200);
  const { token } = credentialsSchema.parse(await created.json());
  const credentials = { authorization: `Bearer ${token}` };

  async function callTool(name: string, args: object = {}) {
    const response = await post(
      site,
      '/mcp',
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name, arguments: args },
      },
      { ...credentials, accept: 'application/json, text/event-stream' }
    );
    expect(response.status, `call of ${name}`).toBe(200);
    const text = await response.text();
    // The answer comes as JSON or as one server-sent event.
    const json = text.match(/^data: (.*)$/m)?.[1] ?? text;
    const { result } = answerSchema.parse(JSON.parse(json));

    return {
      text: result.content.map((part) => part.text).join('\n'),
      isError: Boolean(result.isError),
    };
  }

  return { callTool };
}

type McpClient = Awaited<ReturnType<typeof createClient>>;

// `createMcpClient` connects to a new account, with no browser; all are deleted after the test.
export const test = base.extend<{
  createMcpClient: () => Promise<McpClient>;
}>({
  createMcpClient: async ({ baseURL }, use) => {
    base.skip(
      !process.env.E2E_KEY && !process.env.CI,
      'E2E_KEY is not set, see docs/testing.md'
    );
    const site = baseURL ?? '';
    const tags: string[] = [];
    await use(() => {
      const tag = randomUUID();
      tags.push(tag);

      return createClient(site, tag);
    });
    await Promise.all(tags.map((tag) => deleteTestAccounts(site, tag)));
  },
});
