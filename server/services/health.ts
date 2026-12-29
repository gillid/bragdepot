import { pingDatabase } from '#libs/db/server/ping';

export async function checkHealth() {
  await pingDatabase();
  return { status: 'ok' };
}
