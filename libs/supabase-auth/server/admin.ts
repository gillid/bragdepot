import { createClient, isAuthApiError } from '@supabase/supabase-js';
import { useAuthAdminEnv } from '#libs/env/server/auth';
import { fetchWithTimeout } from './fetch-with-timeout';

export function adminAuth() {
  const env = useAuthAdminEnv();
  return createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetchWithTimeout },
  }).auth;
}

// The secret key acts on any account, so pass only an id that authentication resolved or that carries the test mark.
export async function deleteAuthUser(userId: string) {
  const { error } = await adminAuth().admin.deleteUser(userId);
  // Already gone, for example deleted from another device.
  if (error && !(isAuthApiError(error) && error.code === 'user_not_found')) {
    // Wrapped, or h3 would answer with Auth's status and a 4xx would go unreported.
    throw new Error('Account deletion failed', { cause: error });
  }
}
