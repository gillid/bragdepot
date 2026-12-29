import { pingDatabase } from '#libs/db/server/ping';

export default defineEventHandler(async () => {
  await pingDatabase();

  return { status: 'ok' };
});
