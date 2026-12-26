import { createError, type H3Event } from 'h3';

// 401 tells the client to log in again, so an outage, where the session may be fine, must not get one.
export function requireUser(event: H3Event) {
  const { user, authUnavailable } = event.context;
  if (user) return user;

  throw createError({ statusCode: authUnavailable ? 503 : 401 });
}
