import { z } from 'zod';
import { completeSignIn, recordRefusedSignIn } from '../../services/auth';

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
  const signedIn = data?.code ? await completeSignIn(event, data.code) : false;

  return sendRedirect(event, signedIn ? '/dashboard' : '/auth?error=sign-in');
});
