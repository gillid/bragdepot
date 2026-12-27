import { defineEventHandler, setResponseHeader } from 'h3';
import { getCurrentUser } from '../services/auth';

// Routes that never ask who is calling.
const ANONYMOUS_PATHS = ['/api/auth/', '/api/e2e/', '/api/ev/', '/api/health'];

export default defineEventHandler(async (event) => {
  if (ANONYMOUS_PATHS.some((path) => event.path.startsWith(path))) return;

  const user = await getCurrentUser(event);
  if (!user) return;

  event.context.user = user;
  // A shared cache must never hand one user's response to another.
  setResponseHeader(event, 'Cache-Control', 'private, no-store');
});
