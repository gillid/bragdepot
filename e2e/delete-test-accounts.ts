import { e2eKeyHeader, send } from './test-server';

export async function deleteTestAccounts(baseURL: string, tag: string) {
  const response = await send(
    baseURL,
    '/api/e2e/users',
    'DELETE',
    { tag },
    e2eKeyHeader()
  );
  if (!response.ok) {
    throw new Error(`Test account cleanup failed: ${response.status}`);
  }
}
