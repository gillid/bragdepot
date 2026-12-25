import { signOut } from '../../services/auth';

export default defineEventHandler(async (event) => {
  await signOut(event);

  return sendNoContent(event);
});
