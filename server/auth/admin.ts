import { createClient, isAuthApiError } from '@supabase/supabase-js';
import { useAuthAdminEnv } from '../utils/env';
import { fetchWithTimeout } from './fetch-with-timeout';

// The secret key acts on any account, so pass only an id that authentication resolved.
export async function deleteAuthUser(userId: string) {
  const env = useAuthAdminEnv();
  const { auth } = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetchWithTimeout },
  });

  const { error } = await auth.admin.deleteUser(userId);
  // Already gone, for example deleted from another device.
  if (error && !(isAuthApiError(error) && error.code === 'user_not_found')) {
    // Wrapped, or h3 would answer with Auth's status and a 4xx would go unreported.
    throw new Error('Account deletion failed', { cause: error });
  }
}
