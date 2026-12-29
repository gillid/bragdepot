import { getAccessTokenState } from '#features/access-tokens/server/access-tokens';
import { requireUser } from '#features/accounts/server/require-user';

export default defineEventHandler((event) =>
  getAccessTokenState(requireUser(event).id)
);
