import { getCookie, type H3Event } from 'h3';
import { z } from 'zod';

// posthog-js starts a new session after this long without activity.
const SESSION_IDLE_MS = 30 * 60 * 1000;

// What posthog-js keeps in its cookie.
const sdkState = z.object({
  distinct_id: z.uuid().optional().catch(undefined),
  $sesid: z
    .tuple([z.number(), z.uuid()], z.unknown())
    .optional()
    .catch(undefined),
  $user_state: z.string().optional().catch(undefined),
});

function readSdkState(event: H3Event) {
  const { publicKey } = useRuntimeConfig(event).public.posthog;
  const cookie = getCookie(event, `ph_${publicKey}_posthog`);

  try {
    return sdkState.parse(JSON.parse(cookie ?? '{}'));
  } catch {
    return {};
  }
}

// The cookie is client controlled, so for analytics only.
export function analyticsIdentity(event: H3Event | undefined) {
  if (!event) {
    return { distinctId: 'server', sessionId: undefined, isAccount: false };
  }

  const state = readSdkState(event);
  const { user } = event.context;
  const [lastActivity = 0, sessionId] = state.$sesid ?? [];
  const isActive = Date.now() - lastActivity < SESSION_IDLE_MS;

  return {
    distinctId: user?.id ?? state.distinct_id ?? 'server',
    sessionId: isActive ? sessionId : undefined,
    // Without an id of its own, an `identified` cookie would make `server` a person.
    isAccount:
      Boolean(user) ||
      (state.$user_state === 'identified' && Boolean(state.distinct_id)),
  };
}
