const API_ORIGIN = 'https://eu.i.posthog.com';
const ASSETS_ORIGIN = 'https://eu-assets.i.posthog.com';

// Only what the browser SDK needs, so the route cannot be used for anything else.
const ALLOWED_PATH = /^(e\/|i\/v0\/e\/|flags\/|array\/\w+\/config(\.js)?)$/;

export interface ProxyTarget {
  url: string;
  isFlags: boolean;
}

export function proxyTarget(
  path: string,
  search: string
): ProxyTarget | undefined {
  if (!ALLOWED_PATH.test(path)) return undefined;

  const isFlags = path === 'flags/';
  const query = new URLSearchParams(search);
  // The scrubbed flags body is sent on as plain JSON.
  if (isFlags) query.delete('compression');

  const origin = path.startsWith('array/') ? ASSETS_ORIGIN : API_ORIGIN;
  const suffix = query.size ? `?${query}` : '';
  return { url: `${origin}/${path}${suffix}`, isFlags };
}
