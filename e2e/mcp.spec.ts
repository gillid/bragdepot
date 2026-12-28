import { expect } from '@playwright/test';
import { test } from './mcp-client';

test.describe('over MCP', { tag: '@auth' }, () => {
  test('a token reaches the tools', async ({ createMcpClient }) => {
    const client = await createMcpClient();

    expect(await client.callTool('ping')).toEqual({
      text: 'Connected ✓ Key ✓',
      isError: false,
    });
  });
});
