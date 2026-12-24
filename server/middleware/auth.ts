import { getCurrentUser } from '../services/auth';

export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event);
  if (!user) return;

  event.context.user = user;
  // A shared cache must never hand one user's response to another.
  setResponseHeader(event, 'Cache-Control', 'private, no-store');
});
