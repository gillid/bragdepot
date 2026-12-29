import { createApp, eventHandler, toWebHandler } from 'h3';
import { afterEach, describe, expect, it, vi } from 'vitest';
import middleware from './current-user';
import { getCurrentUser } from '#features/accounts/server/session';

vi.mock('#features/accounts/server/session', () => ({
  getCurrentUser: vi.fn(),
}));

const user = { id: '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11', name: 'octocat' };

async function request(path: string) {
  const app = createApp()
    .use(middleware)
    .use(eventHandler((event) => event.context.user?.name ?? 'anonymous'));
  const response = await toWebHandler(app)(
    new Request(`http://localhost${path}`)
  );

  return {
    body: await response.text(),
    cache: response.headers.get('cache-control'),
  };
}

afterEach(() => {
  vi.resetAllMocks();
});

describe('current user middleware', () => {
  it('identifies the user and forbids caching the response', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user);

    expect(await request('/dashboard')).toEqual({
      body: 'octocat',
      cache: 'private, no-store',
    });
  });

  it('leaves an anonymous response cacheable', async () => {
    expect(await request('/')).toEqual({ body: 'anonymous', cache: null });
  });

  it.each([
    '/api/auth/logout',
    '/api/e2e/users',
    '/api/ev/e/',
    '/api/health',
    '/mcp',
    '/mcp/?from=client',
  ])('does not look up the caller of %s', async (path) => {
    await request(path);

    expect(getCurrentUser).not.toHaveBeenCalled();
  });

  it('looks up the caller of a page that only starts like /mcp', async () => {
    await request('/mcp-setup');

    expect(getCurrentUser).toHaveBeenCalled();
  });
});
