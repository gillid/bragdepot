import { createApp, eventHandler, toWebHandler, type H3Event } from 'h3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { track } from '../analytics/track';
import { deleteAuthUser } from '../auth/admin';
import { createTestUser, listTestUserIds } from '../auth/test-users';
import { createTestAccount, deleteTestAccounts } from './test-accounts';

vi.mock('../analytics/track', () => ({ track: vi.fn() }));
vi.mock('../auth/admin', () => ({ deleteAuthUser: vi.fn() }));
vi.mock('../auth/test-users', () => ({
  createSignInToken: vi.fn(() => Promise.resolve('token')),
  createTestUser: vi.fn(),
  listTestUserIds: vi.fn(),
}));
vi.mock('../auth/client', () => ({
  createAuthClient: () => ({
    auth: { verifyOtp: () => Promise.resolve({ error: null }) },
  }),
}));
vi.mock('./accounts', () => ({ recordAccount: vi.fn() }));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';

async function call(run: (event: H3Event) => Promise<void>) {
  const app = createApp().use(
    eventHandler(async (event) => {
      await run(event);

      return 'done';
    })
  );
  await toWebHandler(app)(new Request('http://localhost/'));
}

beforeEach(() => {
  vi.mocked(createTestUser).mockResolvedValue({
    id: userId,
    email: 'e2e@example.com',
  });
});

afterEach(() => {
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
});

describe('deleteTestAccounts', () => {
  it('deletes every account listed as a test account', async () => {
    vi.mocked(listTestUserIds).mockResolvedValue(['first', 'second']);

    await deleteTestAccounts();

    expect(vi.mocked(deleteAuthUser).mock.calls.map(([id]) => id)).toEqual([
      'first',
      'second',
    ]);
  });
});
