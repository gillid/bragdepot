import { z } from 'zod';
import { completeSignIn } from '../../services/auth';

const querySchema = z.object({ code: z.string().min(1) });

export default defineEventHandler(async (event) => {
  // A cancelled or failed GitHub sign-in comes back without a code.
  const query = await getValidatedQuery(event, querySchema.safeParse);
  const signedIn =
    query.success && (await completeSignIn(event, query.data.code));

  return sendRedirect(event, signedIn ? '/dashboard' : '/auth?error=sign-in');
});
