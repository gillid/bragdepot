import { randomUUID } from 'node:crypto';
import { adminAuth } from './admin';

// In app_metadata, which unlike user_metadata the user cannot edit.
const MARK = 'e2e_test';
const PAGE_SIZE = 1000;

const isMarked = (user: { app_metadata: Record<string, unknown> }) =>
  user.app_metadata[MARK] === true;

export async function createTestUser() {
  const email = `e2e-${randomUUID()}@example.com`;
  const { data, error } = await adminAuth().admin.createUser({
    email,
    email_confirm: true,
    app_metadata: { [MARK]: true },
    user_metadata: { user_name: 'e2e-tester' },
  });
  if (error) throw new Error('Test user creation failed', { cause: error });

  return { id: data.user.id, email };
}

// A token the app's own client can exchange for a session, without sending any email.
export async function createSignInToken(email: string) {
  const { data, error } = await adminAuth().admin.generateLink({
    type: 'magiclink',
    email,
  });
  if (error) throw new Error('Test sign-in failed', { cause: error });

  return data.properties.hashed_token;
}

export async function listTestUserIds() {
  const { admin } = adminAuth();
  const found: string[] = [];

  for (let page = 1; ; page++) {
    const { data, error } = await admin.listUsers({ page, perPage: PAGE_SIZE });
    if (error) throw new Error('Test user listing failed', { cause: error });

    found.push(...data.users.filter(isMarked).map(({ id }) => id));
    if (data.users.length < PAGE_SIZE) return found;
  }
}
