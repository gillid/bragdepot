import { SUPABASE_CA } from './supabase-ca';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

export function connectionOptions(databaseUrl: string) {
  const url = new URL(databaseUrl);
  // pg lets sslmode in the URL override the ssl option.
  url.searchParams.delete('sslmode');

  return {
    connectionString: url.toString(),
    ssl: LOCAL_HOSTS.has(url.hostname) ? false : { ca: SUPABASE_CA },
  };
}
