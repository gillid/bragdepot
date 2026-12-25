import {
  createError,
  getRequestIP,
  readRawBody,
  setResponseHeader,
  setResponseStatus,
  type H3Event,
} from 'h3';
import { withDefaultEventPath } from './config-body';
import { scrubFlagsBody } from './flags-body';
import { forwardedHeaders } from './headers';
import type { ProxyTarget } from './target';

async function forwardedBody(event: H3Event, { isFlags }: ProxyTarget) {
  if (event.method !== 'POST') return undefined;

  if (!isFlags) {
    const bytes = await readRawBody(event, false);
    return bytes && new Uint8Array(bytes);
  }

  try {
    return scrubFlagsBody((await readRawBody(event)) ?? '');
  } catch {
    throw createError({ statusCode: 400 });
  }
}

export async function relay(event: H3Event, target: ProxyTarget) {
  const body = await forwardedBody(event, target);
  const ip = getRequestIP(event, { xForwardedFor: true });
  // One failure path for the request and its body: a PostHog outage is a 502.
  try {
    const response = await fetch(target.url, {
      method: event.method,
      headers: forwardedHeaders(event.headers, ip),
      body,
      signal: AbortSignal.timeout(10_000),
    });
    const payload =
      target.isConfig && response.ok
        ? withDefaultEventPath(await response.text())
        : new Uint8Array(await response.arrayBuffer());

    setResponseStatus(event, response.status);
    const contentType = response.headers.get('content-type');
    if (contentType) setResponseHeader(event, 'content-type', contentType);
    return payload;
  } catch {
    setResponseStatus(event, 502);
    return null;
  }
}
