import { createApp, eventHandler, toWebHandler, type H3Event } from 'h3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { track } from '#libs/analytics/server/track';
import { deleteAuthUser } from '#libs/supabase-auth/server/admin';
import { createTestUser, listTestUsers } from './test-users';
import { reportError } from '#libs/analytics/server/report-error';
import { recordAccount } from '#features/accounts/server/account';
import { createTestAccount, deleteTestAccounts } from './test-accounts';

vi.mock('#libs/analytics/server/track', () => ({ track: vi.fn() }));
vi.mock('#libs/supabase-auth/server/admin', () => ({
  deleteAuthUser: vi.fn(),
}));
vi.mock('./test-users', () => ({
  createTestUser: vi.fn(),
  listTestUsers: vi.fn(),
}));
vi.mock('#libs/analytics/server/report-error', () => ({
  reportError: vi.fn(),
}));
vi.mock('#features/access-tokens/server/access-tokens', () => ({
  generateAccessToken: vi.fn(),
}));
vi.mock('#features/accounts/server/account', () => ({
  recordAccount: vi.fn(),
}));
vi.mock('#features/encryption-keys/server/encryption-key', () => ({
  registerEncryptionKey: vi.fn(),
}));
vi.mock('#features/limits/server/queries', () => ({ insertUsage: vi.fn() }));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
const tag = '7d9d1b52-57a4-4a43-9a53-0e4f4a0c9b77';

function testUser(id: string, owner: string, createdAt: string) {
  return { id, tag: owner, createdAt: new Date(createdAt) };
}

const deleted = () => vi.mocked(deleteAuthUser).mock.calls.map(([id]) => id);

async function call(run: (event: H3Event) => Promise<unknown>) {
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
  vi.mocked(listTestUsers).mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('createTestAccount', () => {
  const create = () => call((event) => createTestAccount(event, tag));

  it('makes a tagged account and records it', async () => {
    await create();

    expect(createTestUser).toHaveBeenCalledWith(tag);
    expect(recordAccount).toHaveBeenCalledWith(expect.anything(), userId);
    expect(track).toHaveBeenCalledWith(
      expect.anything(),
      'test_account_created',
      {}
    );
  });

  it('removes only the accounts left over for more than an hour', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-26T12:00:00Z') });
    vi.mocked(listTestUsers).mockResolvedValue([
      testUser('old', 'another', '2026-12-26T10:59:00Z'),
      testUser('recent', 'another', '2026-12-26T11:01:00Z'),
    ]);

    await create();

    expect(deleted()).toEqual(['old']);
  });

  it('still makes the account when the sweep fails', async () => {
    vi.mocked(listTestUsers).mockRejectedValue(new Error('down'));

    await create();

    expect(reportError).toHaveBeenCalled();
    expect(createTestUser).toHaveBeenCalled();
  });
});

describe('deleteTestAccounts', () => {
  it('deletes the accounts of that tag and no others', async () => {
    vi.mocked(listTestUsers).mockResolvedValue([
      testUser('mine', tag, '2026-12-26T12:00:00Z'),
      testUser('theirs', 'another', '2026-12-26T12:00:00Z'),
      testUser('also-mine', tag, '2026-12-26T12:00:00Z'),
    ]);

    await deleteTestAccounts(tag);

    expect(deleted()).toEqual(['mine', 'also-mine']);
  });
});
