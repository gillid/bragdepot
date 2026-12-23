import { pingDatabase } from '../db/ping';

export async function checkHealth() {
  await pingDatabase();
  return { status: 'ok' };
}
