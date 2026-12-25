import { deleteCookie, getCookie, setCookie, type H3Event } from 'h3';
import { toVisitorId, VISITOR_COOKIE } from '#shared/analytics/visitor';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function readVisitorId(event: H3Event) {
  return (
    event.context.visitorId ?? toVisitorId(getCookie(event, VISITOR_COOKIE))
  );
}

export function issueVisitorId(
  event: H3Event,
  id: string = crypto.randomUUID()
) {
  event.context.visitorId = id;
  // Not HttpOnly: the browser SDK starts from this id.
  setCookie(event, VISITOR_COOKIE, id, {
    maxAge: ONE_YEAR_SECONDS,
    sameSite: 'lax',
    secure: !import.meta.dev,
  });
}

export function dropVisitorId(event: H3Event) {
  if (getCookie(event, VISITOR_COOKIE)) deleteCookie(event, VISITOR_COOKIE);
}
