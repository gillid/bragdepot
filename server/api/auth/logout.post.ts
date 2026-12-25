import { issueVisitorId } from '../../analytics/visitor';
import { signOut } from '../../services/auth';

export default defineEventHandler(async (event) => {
  await signOut(event);
  if (useRuntimeConfig(event).public.posthog.publicKey) issueVisitorId(event);

  return sendNoContent(event);
});
