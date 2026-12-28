import { send } from './test-server';

export async function deleteTestAccounts(baseURL: string, tag: string) {
  const response = await send(
    baseURL,
    '/api/e2e/users',
    'DELETE',
    { tag },
    { 'x-e2e-key': process.env.E2E_KEY ?? '' }
  );
  if (!response.ok) {
    throw new Error(`Test account cleanup failed: ${response.status}`);
  }
}
