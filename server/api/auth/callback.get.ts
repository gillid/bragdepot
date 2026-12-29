import { z } from 'zod';
import { recordAccount } from '#features/accounts/server/account';
import {
  completeSignIn,
  recordRefusedSignIn,
} from '#features/accounts/server/sign-in';

const querySchema = z.object({
  code: z.string().min(1).optional(),
  error: z.string().optional(),
  error_code: z.string().optional(),
});

export default defineEventHandler(async (event) => {
  // A cancelled or failed GitHub sign-in comes back without a code.
  const { data } = await getValidatedQuery(event, querySchema.safeParse);
  if (data?.error) {
    recordRefusedSignIn(event, data.error, data.error_code);
  }
  const userId = data?.code
    ? await completeSignIn(event, data.code)
    : undefined;
  if (userId) await recordAccount(event, userId);

  return sendRedirect(event, userId ? '/dashboard' : '/auth?error=sign-in');
});
