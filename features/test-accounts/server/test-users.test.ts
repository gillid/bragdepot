import { afterEach, describe, expect, it, vi } from 'vitest';
import { adminAuth } from '#libs/supabase-auth/server/admin';
import { createTestUser, listTestUsers } from './test-users';

vi.mock('#libs/supabase-auth/server/admin', () => ({ adminAuth: vi.fn() }));

const createdAt = '2026-12-26T12:00:00Z';

function user(id: string, app_metadata: object, user_metadata: object = {}) {
  return { id, app_metadata, user_metadata, created_at: createdAt };
}

// No mark, a mark the user wrote, and a mark that is not true.
const unmarked = [
  user('plain', {}),
  user('forged', {}, { e2e_test: true }),
  user('loose', { e2e_test: 'true' }),
];

function useAdmin(admin: object) {
  // Only the admin calls under test.
  vi.mocked(adminAuth).mockReturnValue({ admin } as ReturnType<
    typeof adminAuth
  >);
}

afterEach(() => {
  vi.resetAllMocks();
});

describe('createTestUser', () => {
  it('marks and tags the account where its user cannot edit', async () => {
    const createUser = vi.fn(() =>
      Promise.resolve({ data: { user: { id: 'new' } }, error: null })
    );
    useAdmin({ createUser });

    await createTestUser('some-tag');

    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        app_metadata: { e2e_test: true, e2e_tag: 'some-tag' },
      })
    );
  });
});

describe('listTestUsers', () => {
  it('lists only test accounts, from every page', async () => {
    const full = [
      user('first', { e2e_test: true, e2e_tag: 'one' }),
      ...unmarked,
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
      { id: 'first', tag: 'one', createdAt: new Date(createdAt) },
      { id: 'second', tag: undefined, createdAt: new Date(createdAt) },
    ]);
  });
});
