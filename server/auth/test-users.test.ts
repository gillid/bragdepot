import { afterEach, describe, expect, it, vi } from 'vitest';
import { adminAuth } from './admin';
import { createTestUser, listTestUserIds } from './test-users';

vi.mock('./admin', () => ({ adminAuth: vi.fn() }));

function user(id: string, app_metadata: object, user_metadata: object = {}) {
  return { id, app_metadata, user_metadata };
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
  it('marks the account where its user cannot edit', async () => {
    const createUser = vi.fn(() =>
      Promise.resolve({ data: { user: { id: 'new' } }, error: null })
    );
    useAdmin({ createUser });

    await createTestUser();

    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({ app_metadata: { e2e_test: true } })
    );
  });
});

describe('listTestUserIds', () => {
  it('lists only test accounts, from every page', async () => {
    const full = [
      user('first', { e2e_test: true }),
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

    expect(await listTestUserIds()).toEqual(['first', 'second']);
  });
});
