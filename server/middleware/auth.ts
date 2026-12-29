import { defineEventHandler, setResponseHeader } from 'h3';
import { getCurrentUser } from '#features/accounts/server/session';

// Routes that never ask who is calling.
const ANONYMOUS_PATHS = [
  '/api/auth/',
  '/api/e2e/',
  '/api/ev/',
  '/api/health',
];
// Matched whole, so that a page such as /mcp-setup still knows its visitor.
const MCP_PATH = /^\/mcp\/?(\?|$)/;

export default defineEventHandler(async (event) => {
  if (ANONYMOUS_PATHS.some((path) => event.path.startsWith(path))) return;
  if (MCP_PATH.test(event.path)) return;

  const user = await getCurrentUser(event);
  if (!user) return;

  event.context.user = user;
  // A shared cache must never hand one user's response to another.
  setResponseHeader(event, 'Cache-Control', 'private, no-store');
});
