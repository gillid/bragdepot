import { z } from 'zod';

export const VISITOR_COOKIE = 'bragdepot-visitor';

const visitorId = z.uuid();

// The browser can edit the cookie, so anything but an id counts as none.
export function toVisitorId(value: unknown) {
  return visitorId.safeParse(value).data;
}

export function visitorIdIn(cookies: string) {
  const pair = cookies
    .split('; ')
    .find((cookie) => cookie.startsWith(`${VISITOR_COOKIE}=`));

  return toVisitorId(pair?.slice(VISITOR_COOKIE.length + 1));
}
