const API_ORIGIN = 'https://eu.i.posthog.com';
const ASSETS_ORIGIN = 'https://eu-assets.i.posthog.com';

// Only what the browser SDK needs, so the route cannot be used for anything else.
const ALLOWED_PATH = /^(e\/|i\/v0\/e\/|flags\/|array\/\w+\/config)$/;

export interface ProxyTarget {
  url: string;
  isFlags: boolean;
  isConfig: boolean;
}

export function proxyTarget(
  path: string,
  search: string
): ProxyTarget | undefined {
  if (!ALLOWED_PATH.test(path)) return undefined;

  const origin = path.startsWith('array/') ? ASSETS_ORIGIN : API_ORIGIN;
  return {
    url: `${origin}/${path}${search}`,
    isFlags: path === 'flags/',
    isConfig: path.startsWith('array/'),
  };
}
