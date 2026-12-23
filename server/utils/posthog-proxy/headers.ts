// An allow list: cookies and authorization must never reach PostHog.
const FORWARDED = ['content-type', 'user-agent'];

export function forwardedHeaders(incoming: Headers, ip: string | undefined) {
  const headers = new Headers();
  for (const name of FORWARDED) {
    const value = incoming.get(name);
    if (value) headers.set(name, value);
  }
  if (ip) headers.set('x-forwarded-for', ip);
  return headers;
}
