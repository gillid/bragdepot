import { expect, type Page } from '@playwright/test';
import { expectNoViolations } from './accessibility';
import { test } from './signed-in';

// From the page, whose cookies get past deployment protection; /mcp reads no session.
function pingStatus(page: Page, token: string) {
  return page.evaluate(async (token) => {
    const response = await fetch('/mcp', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        accept: 'application/json, text/event-stream',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'ping', arguments: {} },
      }),
    });

    return response.status;
  }, token);
}

function tokenFigure(page: Page) {
  return page.getByRole('figure').filter({ hasText: /^Access token/ });
}

function shownToken(page: Page) {
  return tokenFigure(page).getByRole('code').innerText();
}

async function openPage(page: Page) {
  await page.goto('/access-token');
  // The server render shows "Loading…" until the page is live and has asked.
  await expect(page.getByRole('heading', { name: 'Connect' })).toBeVisible();
}

async function generateToken(page: Page) {
  await openPage(page);
  await page.getByRole('button', { name: 'Generate token' }).click();
  await expect(tokenFigure(page)).toBeVisible();

  return shownToken(page);
}

async function rotate(page: Page) {
  await page.getByRole('button', { name: 'Rotate', exact: true }).click();
  await page.getByRole('button', { name: 'Rotate token' }).click();
}

test.describe('signed in', { tag: '@auth' }, () => {
  test('a generated token connects an MCP client', async ({
    page,
    signedIn: _,
  }) => {
    const token = await generateToken(page);

    expect(await pingStatus(page, token)).toBe(200);
    await expectNoViolations(page);
    await page.reload();
    await expect(page.getByText('Last used:')).toBeVisible();
    await expect(page.getByText('Never')).toBeHidden();
    await expect(page.getByText(token)).toBeHidden();
  });

  test('the setup prompt is copied with the token in it', async ({
    page,
    context,
    signedIn: _,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const token = await generateToken(page);

    await page.getByRole('button', { name: 'Copy Setup prompt' }).click();

    await expect(
      page.getByRole('button', { name: 'Copied Setup prompt' })
    ).toHaveText('Copied ✓');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      `Bearer ${token}`
    );
    await expect(
      page.getByRole('button', { name: 'Copy Setup prompt' })
    ).toBeVisible();
  });

  test('rotating swaps which token connects', async ({ page, signedIn: _ }) => {
    const first = await generateToken(page);
    expect(await pingStatus(page, first)).toBe(200);

    await rotate(page);

    await expect(tokenFigure(page)).toBeVisible();
    await expect(tokenFigure(page)).not.toContainText(first);
    await expect(page.getByRole('group', { name: 'New token' })).toBeFocused();
    expect(await pingStatus(page, first)).toBe(401);
    expect(await pingStatus(page, await shownToken(page))).toBe(200);
  });

  test('a failed reload does not tell to drop a new token', async ({
    page,
    signedIn: _,
  }) => {
    await openPage(page);
    await page.route('**/api/access-token', (route) =>
      route.request().method() === 'GET' ? route.abort() : route.continue()
    );

    await page.getByRole('button', { name: 'Generate token' }).click();

    await expect(page.getByRole('alert')).toContainText(
      'Copy the one above before reloading.'
    );
    await expect(tokenFigure(page)).toBeVisible();
  });

  test('leaving before the token arrives leaves nothing stale behind', async ({
    page,
    signedIn: _,
  }) => {
    await openPage(page);
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/api/access-token', async (route) => {
      if (route.request().method() === 'POST') await released;
      await route.continue();
    });
    await page.getByRole('button', { name: 'Generate token' }).click();
    await page.getByRole('link', { name: 'Privacy' }).click();
    await expect(page).toHaveURL(/\/privacy$/);

    const generated = page.waitForResponse(
      (response) => response.request().method() === 'POST'
    );
    release();
    await generated;
    await page.goBack();

    await expect(page.getByText('Last used:')).toBeVisible();
    await expect(page.getByText('Token generated')).toBeHidden();
  });

  test('a new token is not shown next to "No token"', async ({
    page,
    signedIn: _,
  }) => {
    await openPage(page);
    // The reload after generating never answers, so the old state stays.
    await page.route('**/api/access-token', async (route) => {
      if (route.request().method() === 'POST') await route.continue();
    });

    await page.getByRole('button', { name: 'Generate token' }).click();

    await expect(tokenFigure(page)).toBeVisible();
    await expect(page.getByText('No token.')).toBeHidden();
  });

  test('a stale page does not replace a token it never saw', async ({
    page,
    signedIn: _,
  }) => {
    await openPage(page);
    // As another tab would: the same session, and a page still showing no token.
    const token = await generateToken(await page.context().newPage());

    await page.getByRole('button', { name: 'Generate token' }).click();

    await expect(
      page.getByText('Token generation failed.').first()
    ).toBeVisible();
    await expect(tokenFigure(page)).toBeHidden();
    expect(await pingStatus(page, token)).toBe(200);
  });
});
