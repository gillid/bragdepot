import { createApp, eventHandler, toWebHandler, type H3Event } from 'h3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { track } from '../analytics/track';
import { deleteAuthUser } from '../auth/admin';
import { createTestUser, findUser, listTestUsers } from '../auth/test-users';
import { createTestAccount, deleteTestAccount } from './test-accounts';

vi.mock('../analytics/track', () => ({ track: vi.fn() }));
vi.mock('../auth/admin', () => ({ deleteAuthUser: vi.fn() }));
vi.mock('../auth/test-users', () => ({
  createSignInToken: vi.fn(() => Promise.resolve('token')),
  createTestUser: vi.fn(),
  findUser: vi.fn(),
  listTestUsers: vi.fn(),
}));
vi.mock('../auth/client', () => ({
  createAuthClient: () => ({
    auth: { verifyOtp: () => Promise.resolve({ error: null }) },
  }),
}));
vi.mock('./accounts', () => ({ recordAccount: vi.fn() }));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';

async function call(run: (event: H3Event) => Promise<unknown>) {
  const app = createApp().use(
    eventHandler(async (event) => {
      await run(event);

      return 'done';
    })
  );
  const response = await toWebHandler(app)(new Request('http://localhost/'));

  return response.status;
}

beforeEach(() => {
  vi.mocked(createTestUser).mockResolvedValue({
    id: userId,
    email: 'e2e@example.com',
  });
  vi.mocked(listTestUsers).mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('createTestAccount', () => {
  it('records that a test account was made', async () => {
    await call(createTestAccount);

    expect(track).toHaveBeenCalledWith(
      expect.anything(),
      'test_account_created',
      {}
    );
  });

  it('removes only the accounts left over for more than an hour', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-26T12:00:00Z') });
    vi.mocked(listTestUsers).mockResolvedValue([
      { id: 'old', createdAt: new Date('2026-12-26T10:59:00Z') },
      { id: 'recent', createdAt: new Date('2026-12-26T11:01:00Z') },
    ]);

    await call(createTestAccount);

    expect(vi.mocked(deleteAuthUser).mock.calls).toEqual([['old']]);
  });
});

describe('deleteTestAccount', () => {
  it('deletes a test account', async () => {
    vi.mocked(findUser).mockResolvedValue({ isTestUser: true });

    await call((event) => deleteTestAccount(event, userId));

    expect(deleteAuthUser).toHaveBeenCalledWith(userId);
  });

  it('refuses and records an account without the mark', async () => {
    vi.mocked(findUser).mockResolvedValue({ isTestUser: false });

    const status = await call((event) => deleteTestAccount(event, userId));

    expect(status).toBe(403);
    expect(deleteAuthUser).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith(
      expect.anything(),
      'test_account_delete_refused',
      {}
    );
  });

  it('accepts an account that is already gone', async () => {
    vi.mocked(findUser).mockResolvedValue(undefined);

    const status = await call((event) => deleteTestAccount(event, userId));

    expect(status).toBe(200);
    expect(deleteAuthUser).not.toHaveBeenCalled();
  });
});
