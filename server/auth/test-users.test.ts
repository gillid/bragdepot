import { AuthApiError } from '@supabase/supabase-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { adminAuth } from './admin';
import { findUser, listTestUsers } from './test-users';

vi.mock('./admin', () => ({ adminAuth: vi.fn() }));

const createdAt = '2026-12-26T12:00:00Z';

function user(id: string, app_metadata: object, user_metadata: object = {}) {
  return { id, app_metadata, user_metadata, created_at: createdAt };
}

const unmarked = [
  ['no mark', user('plain', {})],
  ['a mark the user wrote', user('forged', {}, { e2e_test: true })],
  ['a mark that is not true', user('loose', { e2e_test: 'true' })],
] as const;

function useAdmin(admin: object) {
  // Only the admin calls under test.
  vi.mocked(adminAuth).mockReturnValue({ admin } as ReturnType<
    typeof adminAuth
  >);
}

afterEach(() => {
  vi.resetAllMocks();
});

describe('findUser', () => {
  function answer(data: object, error: AuthApiError | null = null) {
    useAdmin({ getUserById: () => Promise.resolve({ data, error }) });
  }

  it('knows a test account', async () => {
    answer({ user: user('marked', { e2e_test: true }) });

    expect(await findUser('marked')).toEqual({ isTestUser: true });
  });

  it.each(unmarked)('takes %s for a real account', async (_case, found) => {
    answer({ user: found });

    expect(await findUser(found.id)).toEqual({ isTestUser: false });
  });

  it('finds nothing for a deleted account', async () => {
    answer({}, new AuthApiError('gone', 404, 'user_not_found'));

    expect(await findUser('gone')).toBeUndefined();
  });

  it('fails when Auth does', async () => {
    answer({}, new AuthApiError('down', 500, 'unexpected_failure'));

    await expect(findUser('any')).rejects.toThrow('Test user lookup failed');
  });
});

describe('listTestUsers', () => {
  it('lists only test accounts, from every page', async () => {
    const full = [
      user('first', { e2e_test: true }),
      ...unmarked.map(([, found]) => found),
      ...Array.from({ length: 996 }, (_, index) => user(`real-${index}`, {})),
    ];
    useAdmin({
      listUsers: ({ page }: { page: number }) =>
        Promise.resolve({
          data: {
            users: page === 1 ? full : [user('second', { e2e_test: true })],
          },
          error: null,
        }),
    });

    expect(await listTestUsers()).toEqual([
      { id: 'first', createdAt: new Date(createdAt) },
      { id: 'second', createdAt: new Date(createdAt) },
    ]);
  });
});
