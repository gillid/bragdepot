import { signOut } from '#features/accounts/server/session';

export default defineEventHandler(async (event) => {
  await signOut(event);

  return sendNoContent(event);
});
