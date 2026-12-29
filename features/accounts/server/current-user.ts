import { z } from 'zod';
import type { CurrentUser } from '#libs/http/shared/current-user';

const claimsSchema = z.object({
  sub: z.uuid(),
  email: z.string().optional(),
  // User-editable, so good for display only, never for authorization.
  user_metadata: z
    .object({ user_name: z.string().optional() })
    .optional()
    .catch(undefined),
});

export function toCurrentUser(claims: unknown): CurrentUser | undefined {
  const parsed = claimsSchema.safeParse(claims);
  if (!parsed.success) return undefined;

  const { sub, email, user_metadata: metadata } = parsed.data;

  return { id: sub, name: metadata?.user_name || email || 'Account' };
}
