import type { H3Event } from 'h3';
import { scrubFlagsBody } from './flags-body';
import type { ProxyTarget } from './target';

// An allow list: cookies and authorization must never reach PostHog.
function forwardedHeaders(event: H3Event, { isFlags }: ProxyTarget) {
  const values = {
    'content-type': isFlags
      ? 'application/json'
      : getRequestHeader(event, 'content-type'),
    'user-agent': getRequestHeader(event, 'user-agent'),
    'x-forwarded-for': getRequestIP(event, { xForwardedFor: true }),
  };
  const headers = new Headers();
  for (const [name, value] of Object.entries(values)) {
    if (value) headers.set(name, value);
  }
  return headers;
}

async function forwardedBody(event: H3Event, { isFlags }: ProxyTarget) {
  if (event.method !== 'POST') return undefined;

  const body = await readRawBody(event, false);
  if (!body) return undefined;
  if (!isFlags) return new Uint8Array(body);

  try {
    return scrubFlagsBody(body);
  } catch {
    throw createError({ statusCode: 400 });
  }
}

export async function relay(event: H3Event, target: ProxyTarget) {
  const body = await forwardedBody(event, target);
  const response = await fetch(target.url, {
    method: event.method,
    headers: forwardedHeaders(event, target),
    body,
    signal: AbortSignal.timeout(10_000),
  }).catch(() => undefined);

  if (!response) {
    setResponseStatus(event, 502);
    return null;
  }

  setResponseStatus(event, response.status);
  const contentType = response.headers.get('content-type');
  if (contentType) setResponseHeader(event, 'content-type', contentType);
  return new Uint8Array(await response.arrayBuffer());
}
