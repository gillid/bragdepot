import { expect, type Page } from '@playwright/test';
import { randomBytes, randomUUID } from 'node:crypto';
import { expectNoViolations } from './accessibility';
import { test } from './signed-in';
import {
  callTool,
  figure,
  openPage,
  setUp,
  setUpButton,
  shown,
} from './connect-page';

// Past the page, as a request that arrives a second time would be.
function sendKey(page: Page, body: unknown) {
  return page.evaluate(async (body) => {
    const response = await fetch('/api/encryption-key', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

    return response.status;
  }, body);
}

async function replaceToken(page: Page) {
  await page.getByRole('button', { name: 'Replace token' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Replace token' })
    .click();
}

async function replaceKey(page: Page, currentKey: string) {
  await page.getByRole('button', { name: 'Replace key' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Current key').fill(currentKey);
  await dialog.getByRole('button', { name: 'Replace key' }).click();
}

test.describe('connect page', { tag: '@auth' }, () => {
  test('one button gives a prompt with a working token and key', async ({
    page,
    context,
    signedIn: _,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await openPage(page);
    await expect(page.getByText('Bearer <your-token>')).toBeVisible();
    await expectNoViolations(page);
    const secrets = await setUp(page);
    await expect(page.getByRole('group', { name: 'Setup' })).toBeFocused();

    await page.getByRole('button', { name: 'Copy Setup prompt' }).click();
    const prompt = await page.evaluate(() => navigator.clipboard.readText());
    expect(prompt).toContain(`Bearer ${secrets.token}`);
    expect(prompt).toContain(`BragDepot-Key: ${secrets.key}`);

    expect((await callTool(page, secrets, 'ping')).text).toContain('Key ✓');
    // A toast fading over a button reads as low contrast.
    await expect(page.getByText('Token generated')).toHaveCount(0, {
      timeout: 10_000,
    });
    await expectNoViolations(page);
    await page.reload();
    await expect(page.getByText('Last used:')).toBeVisible();
    await expect(setUpButton(page)).toBeHidden();
    await expect(page.getByText(secrets.token)).toBeHidden();
    await expect(page.getByText(secrets.key)).toBeHidden();
  });

  test('the cookie notice leaves every button reachable', async ({
    page,
    signedIn: _,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await setUp(page);
    const notice = page.getByRole('complementary', { name: 'Cookie notice' });
    test.skip(!(await notice.isVisible()), 'Shown only with analytics set up.');
    // A later visit, where the button is the last thing on the page.
    await page.reload();
    await expect(
      page.getByRole('button', { name: 'Replace key' })
    ).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    const button = await page
      .getByRole('button', { name: 'Replace key' })
      .boundingBox();
    const covered = await notice.boundingBox();
    expect(button!.y + button!.height).toBeLessThanOrEqual(covered!.y);
  });

  test('replacing the key keeps the entries', async ({ page, signedIn: _ }) => {
    const old = await setUp(page);
    await callTool(page, old, 'push', { notes: 'Kept through the change' });
    await openPage(page);

    await replaceKey(page, old.key);

    await expect(
      page.getByRole('dialog', { name: /entries|key/ })
    ).toBeHidden();
    await expect(page.getByRole('group', { name: 'Setup' })).toBeFocused();
    const next = { token: old.token, key: await shown(page, 'New key') };
    expect((await callTool(page, next, 'pull')).text).toContain(
      'Kept through the change'
    );
    expect((await callTool(page, old, 'pull')).text).toContain(
      'Wrong encryption key.'
    );
    await expect(page.getByText(`BragDepot-Key: ${next.key}`)).toBeVisible();
    await expect(page.getByText('Bearer <your-token>')).toBeVisible();
  });

  test('a wrong current key changes nothing', async ({ page, signedIn: _ }) => {
    const secrets = await setUp(page);
    await openPage(page);

    // Longer than any key, as when more than the key is pasted.
    await replaceKey(page, `bdk_${'A'.repeat(200)}`);

    await expect(
      page.getByText('That is not your current key.').first()
    ).toBeVisible();
    await expect(
      page.getByRole('dialog', { name: 'Replace key?' })
    ).toBeVisible();
    expect((await callTool(page, secrets, 'ping')).text).toContain('Key ✓');
  });

  test('a replacement on its way cannot turn into a deletion', async ({
    page,
    signedIn: _,
  }) => {
    const old = await setUp(page);
    await openPage(page);
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/api/encryption-key', async (route) => {
      if (route.request().method() === 'POST') await released;
      await route.continue();
    });

    await replaceKey(page, old.key);

    const dialog = page.getByRole('dialog', { name: 'Replace key?' });
    await expect(
      dialog.getByRole('button', { name: 'I lost my key' })
    ).toBeDisabled();
    await expect(dialog.getByLabel('Current key')).toBeDisabled();
    release();
    await expect(dialog).toBeHidden();
  });

  test('a lost key is replaced by deleting the entries', async ({
    page,
    signedIn: _,
  }) => {
    const old = await setUp(page);
    await callTool(page, old, 'push', { notes: 'Gone with the key' });
    await openPage(page);

    await page.getByRole('button', { name: 'Replace key' }).click();
    await page.getByRole('button', { name: 'I lost my key' }).click();
    await expectNoViolations(page);
    await page
      .getByRole('button', { name: 'Delete entries and replace' })
      .click();

    await expect(
      page.getByRole('dialog', { name: /entries|key/ })
    ).toBeHidden();
    const next = { token: old.token, key: await shown(page, 'New key') };
    const pulled = await callTool(page, next, 'pull');
    expect(pulled.text).not.toContain('Gone with the key');
    expect(pulled.text).not.toContain('"isError":true');
  });

  test('replacing the token swaps which one connects', async ({
    page,
    signedIn: _,
  }) => {
    const first = await setUp(page);
    await openPage(page);

    await replaceToken(page);

    await expect(figure(page, 'New token')).toBeVisible();
    expect((await callTool(page, first, 'ping')).status).toBe(401);
    const token = await shown(page, 'New token');
    expect((await callTool(page, { token }, 'ping')).status).toBe(200);
  });

  test('a page of another account cannot replace the key', async ({
    page,
    signedIn: _,
  }) => {
    const { key } = await setUp(page);

    // Would delete the entries, were it not for the account it names.
    const status = await sendKey(page, {
      userId: randomUUID(),
      key: `bdk_${randomBytes(32).toString('base64url')}`,
      replaces: { discardEntries: true },
    });

    expect(status).toBe(409);
    const isCurrent = await page.evaluate(async (key) => {
      const response = await fetch('/api/encryption-key', {
        headers: { 'bragdepot-key': key },
      });

      return (await response.json()).isCurrent;
    }, key);
    expect(isCurrent).toBe(true);
  });

  test('a stale page does not replace a key it never saw', async ({
    page,
    signedIn: _,
  }) => {
    await openPage(page);
    // As another tab would: the same session, and this one still showing no key.
    const secrets = await setUp(await page.context().newPage());

    await setUpButton(page).click();

    await expect(
      page.getByText('Saving the key failed.').first()
    ).toBeVisible();
    expect((await callTool(page, secrets, 'ping')).text).toContain('Key ✓');
  });

  test('a stale page does not replace a token it never saw', async ({
    page,
    signedIn: _,
  }) => {
    // A setup that got as far as the key, leaving no token.
    await openPage(page);
    await page.route('**/api/access-token', (route) =>
      route.request().method() === 'POST' ? route.abort() : route.continue()
    );
    await setUpButton(page).click();
    await expect(
      page.getByText('Token generation failed.').first()
    ).toBeVisible();
    await page.unroute('**/api/access-token');
    await openPage(page);
    const other = await page.context().newPage();
    await openPage(other);
    await setUpButton(other).click();
    await expect(figure(other, 'New token')).toBeVisible();
    const token = await shown(other, 'New token');

    await setUpButton(page).click();

    await expect(
      page
        .getByText('Token generation failed. Reload the page and try again.')
        .first()
    ).toBeVisible();
    expect((await callTool(page, { token }, 'ping')).status).toBe(200);
  });

  test('a key replaced after leaving the page is shown on return', async ({
    page,
    signedIn: _,
  }) => {
    const old = await setUp(page);
    await openPage(page);
    // Moved within the app, so that going back keeps the request alive.
    const nav = page.getByRole('navigation', { name: 'Your account' });
    await nav.getByRole('link', { name: 'Dashboard' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await nav.getByRole('link', { name: 'Connect' }).click();
    await expect(page.getByText('Last used:')).toBeVisible();
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/api/encryption-key', async (route) => {
      if (route.request().method() === 'POST') await released;
      await route.continue();
    });
    const isKeyPost = (request: { method(): string; url(): string }) =>
      request.method() === 'POST' &&
      request.url().endsWith('/api/encryption-key');
    const asked = page.waitForRequest(isKeyPost);
    await replaceKey(page, old.key);
    await asked;
    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard$/);

    const answered = page.waitForResponse((response) =>
      isKeyPost(response.request())
    );
    release();
    await answered;
    await page.goForward();

    const next = { token: old.token, key: await shown(page, 'New key') };
    expect((await callTool(page, next, 'ping')).text).toContain('Key ✓');
  });

  test('a failed reload does not tell to drop new values', async ({
    page,
    signedIn: _,
  }) => {
    await openPage(page);
    await page.route('**/api/access-token', (route) =>
      route.request().method() === 'GET' ? route.abort() : route.continue()
    );

    await setUpButton(page).click();

    await expect(page.getByRole('alert')).toContainText(
      'Copy what is shown here before reloading.'
    );
    await expect(figure(page, 'New token')).toBeVisible();
    await expect(figure(page, 'New key')).toBeVisible();
    // Replacing from here would wipe the only copy.
    await expect(
      page.getByRole('button', { name: 'Replace token' })
    ).toBeHidden();
  });

  test('a lost answer is settled by asking which key is in use', async ({
    page,
    signedIn: _,
  }) => {
    const old = await setUp(page);
    await openPage(page);
    let body: unknown;
    await page.route('**/api/encryption-key', async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      body = route.request().postDataJSON();
      // The server takes the key, and the page never hears of it.
      await route.fetch();
      await route.abort();
    });

    await replaceKey(page, old.key);

    await expect(page.getByText('Key replaced ✓').first()).toBeVisible();
    await expect(page.getByText('Not confirmed')).toBeHidden();
    const next = { token: old.token, key: await shown(page, 'New key') };
    expect((await callTool(page, next, 'ping')).text).toContain('Key ✓');
    // The same request again, whose current key is no longer the one in use.
    await page.unroute('**/api/encryption-key');
    expect(await sendKey(page, body)).toBe(204);
  });

  test('an unconfirmed key survives a reload and can be sent again', async ({
    page,
    signedIn: _,
  }) => {
    const old = await setUp(page);
    await openPage(page);
    await page.route('**/api/encryption-key', (route) =>
      route.request().method() === 'POST' ? route.abort() : route.continue()
    );

    await replaceKey(page, old.key);

    await expect(page.getByText('Not confirmed:')).toBeVisible();
    await expect(page.getByText('BragDepot-Key: <your-key>')).toBeVisible();
    const key = await shown(page, 'New key');
    await page.unroute('**/api/encryption-key');
    await openPage(page);
    expect(await shown(page, 'New key')).toBe(key);

    await replaceKey(page, old.key);

    await expect(page.getByText('Key replaced ✓').first()).toBeVisible();
    expect(await shown(page, 'New key')).toBe(key);
    expect(
      await page.evaluate(() => Object.keys(sessionStorage).join())
    ).not.toContain('new-key');
    const next = { token: old.token, key };
    expect((await callTool(page, next, 'ping')).text).toContain('Key ✓');
  });

  test('a retry settles a key the server took after all', async ({
    page,
    signedIn: _,
  }) => {
    const old = await setUp(page);
    await openPage(page);
    let body: unknown;
    await page.route('**/api/encryption-key', async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      body = route.request().postDataJSON();
      await route.abort();
    });
    await replaceKey(page, old.key);
    await expect(page.getByText('Not confirmed:')).toBeVisible();
    await page.unroute('**/api/encryption-key');
    // It arrives only now, after the page asked and was told no.
    expect(await sendKey(page, body)).toBe(204);
    const dialog = page.getByRole('dialog', { name: /key/ });
    if (await dialog.isVisible()) await page.keyboard.press('Escape');

    await replaceKey(page, old.key);

    await expect(page.getByText('Key replaced ✓').first()).toBeVisible();
  });

  test('going offline does not pass for a first setup', async ({
    page,
    signedIn: _,
  }) => {
    const old = await setUp(page);
    await openPage(page);
    await page.route('**/api/encryption-key', (route) => route.abort());

    await replaceKey(page, old.key);

    await expect(
      page.getByText('keep your old key too, and reload')
    ).toBeVisible();
  });

  test('an accepted key is kept while its status cannot be checked', async ({
    page,
    signedIn: _,
  }) => {
    const old = await setUp(page);
    await openPage(page);
    await page.route('**/api/encryption-key', (route) =>
      route.request().method() === 'GET' ? route.abort() : route.continue()
    );

    await replaceKey(page, old.key);

    await expect(page.getByText('Key replaced ✓').first()).toBeVisible();
    const key = await shown(page, 'New key');
    await page.unroute('**/api/encryption-key');
    await openPage(page);
    expect(await shown(page, 'New key')).toBe(key);
  });

  test('only a typed key is kept, until replaced or logged out', async ({
    page,
    signedIn: _,
  }) => {
    const stored = (storage: 'localStorage' | 'sessionStorage') =>
      page.evaluate(
        (storage) => JSON.stringify({ ...window[storage] }),
        storage
      );
    const field = page.getByLabel('Current key');
    const openDialog = () =>
      page.getByRole('button', { name: 'Replace key' }).click();
    // Typed on the Backup page, and accepted by a download.
    const typeAndUse = async (key: string) => {
      await page.goto('/backup');
      await page.waitForLoadState('networkidle');
      await field.fill(key);
      const saved = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Download backup' }).click();
      await saved;
    };
    const first = await setUp(page);
    expect(await stored('sessionStorage')).not.toContain(first.key);
    await openPage(page);
    await openDialog();
    await expect(field).toHaveValue('');

    await typeAndUse(first.key);
    await openPage(page);
    await openDialog();
    await expect(field).toHaveValue(first.key);
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Replace key' })
      .click();

    await expect(figure(page, 'New key')).toBeVisible();
    const key = await shown(page, 'New key');
    for (const storage of ['localStorage', 'sessionStorage'] as const) {
      expect(await stored(storage)).not.toContain(key);
      expect(await stored(storage)).not.toContain(first.key);
    }

    await typeAndUse(key);
    expect(await stored('sessionStorage')).toContain(key);
    await page.getByRole('button', { name: 'e2e-tester' }).click();
    await page.getByRole('menuitem', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/$/);
    expect(await stored('sessionStorage')).not.toContain(key);
  });

  test('a repeated deletion keeps what was pushed in between', async ({
    page,
    signedIn: _,
  }) => {
    const old = await setUp(page);
    await openPage(page);
    await page.getByRole('button', { name: 'Replace key' }).click();
    await page.getByRole('button', { name: 'I lost my key' }).click();
    const sent = page.waitForRequest(
      (request) =>
        request.method() === 'POST' &&
        request.url().endsWith('/api/encryption-key')
    );
    await page
      .getByRole('button', { name: 'Delete entries and replace' })
      .click();
    const body: unknown = (await sent).postDataJSON();
    await expect(figure(page, 'New key')).toBeVisible();
    const next = { token: old.token, key: await shown(page, 'New key') };
    await callTool(page, next, 'push', { notes: 'Made with the new key' });

    expect(await sendKey(page, body)).toBe(204);
    expect((await callTool(page, next, 'pull')).text).toContain(
      'Made with the new key'
    );
  });

  test('the key is not replaced while a new token is on its way', async ({
    page,
    signedIn: _,
  }) => {
    await setUp(page);
    await openPage(page);
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/api/access-token', async (route) => {
      if (route.request().method() === 'POST') await released;
      await route.continue();
    });

    await replaceToken(page);

    const trigger = page.getByRole('button', { name: 'Replace key' });
    await expect(trigger).toBeDisabled();
    release();
    await expect(trigger).toBeEnabled();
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
    const isTokenPost = (request: { method(): string; url(): string }) =>
      request.method() === 'POST' &&
      request.url().endsWith('/api/access-token');
    const asked = page.waitForRequest(isTokenPost);
    await setUpButton(page).click();
    await asked;
    await page.getByRole('link', { name: 'Privacy' }).click();
    await expect(page).toHaveURL(/\/privacy$/);

    const generated = page.waitForResponse((response) =>
      isTokenPost(response.request())
    );
    release();
    await generated;
    await page.goBack();

    await expect(page.getByText('Last used:')).toBeVisible();
    await expect(page.getByText('Token generated')).toBeHidden();
  });
});
