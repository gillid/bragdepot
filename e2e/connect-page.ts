import { expect, type Page } from '@playwright/test';

// From the page, whose cookies get past deployment protection; /mcp reads no session.
export function callTool(
  page: Page,
  secrets: { token: string; key?: string },
  name: string,
  args: object = {}
) {
  return page.evaluate(
    async ({ secrets, name, args }) => {
      const response = await fetch('/mcp', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${secrets.token}`,
          ...(secrets.key && { 'bragdepot-key': secrets.key }),
          accept: 'application/json, text/event-stream',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name, arguments: args },
        }),
      });

      return { status: response.status, text: await response.text() };
    },
    { secrets, name, args }
  );
}

export function figure(page: Page, label: 'New token' | 'New key') {
  return page
    .getByRole('figure')
    .filter({ hasText: new RegExp(`^\\s*${label}`) });
}

export function shown(page: Page, label: 'New token' | 'New key') {
  return figure(page, label).getByRole('code').innerText();
}

export const setUpButton = (page: Page) =>
  page.getByRole('button', { name: 'Set up', exact: true });

export async function openPage(page: Page) {
  await page.goto('/connect');
  // The server render shows "Loading…" until the page is live and has asked.
  await expect(page.getByRole('figure').first()).toBeVisible();
}

export async function setUp(page: Page) {
  await openPage(page);
  await setUpButton(page).click();
  await expect(figure(page, 'New token')).toBeVisible();

  return {
    token: await shown(page, 'New token'),
    key: await shown(page, 'New key'),
  };
}
