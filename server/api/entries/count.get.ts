import { requireUser } from '#features/accounts/server/require-user';
import { countEntries } from '#features/entries/server/queries';

export default defineEventHandler(async (event) => {
  const { id } = requireUser(event);

  return { count: await countEntries(id) };
});
