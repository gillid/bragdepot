import { relay } from '#libs/analytics/server/proxy/relay';
import { proxyTarget } from '#libs/analytics/server/proxy/target';

// Same-origin proxy for the PostHog browser SDK.
export default defineEventHandler((event) => {
  const { publicKey } = useRuntimeConfig(event).public.posthog;
  // Not the router param, which drops the trailing slash PostHog expects.
  const { pathname, search } = getRequestURL(event);
  const target = proxyTarget(pathname.slice('/api/ev/'.length), search);
  if (!publicKey || !target) throw createError({ statusCode: 404 });

  return relay(event, target);
});
