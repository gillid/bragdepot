import { deleteCookie, parseCookies, type H3Event } from 'h3';

const SESSION_COOKIE = /^sb-.+-auth-token(\.\d+)?$/;
export function clearSessionCookies(event: H3Event) {
  for (const name of Object.keys(parseCookies(event))) {
    if (SESSION_COOKIE.test(name)) deleteCookie(event, name, { path: '/' });
  }
}
