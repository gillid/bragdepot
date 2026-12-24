import { startGithubSignIn } from '../../services/auth';

export default defineEventHandler(async (event) => {
  const callbackUrl = new URL('/api/auth/callback', getRequestURL(event));

  return sendRedirect(event, await startGithubSignIn(event, callbackUrl.href));
});
