import { SUPABASE_CA } from './supabase-ca';

const SSL_PARAMETERS = ['ssl', 'sslmode', 'sslrootcert', 'sslcert', 'sslkey'];
// pg waits forever by default.
const CONNECTION_TIMEOUT_MS = 5_000;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export function connectionOptions(databaseUrl: string) {
  const url = new URL(databaseUrl);
  // pg lets these URL parameters override the ssl option.
  for (const name of SSL_PARAMETERS) url.searchParams.delete(name);

  return {
    connectionString: url.toString(),
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    ssl: LOCAL_HOSTS.has(url.hostname) ? false : { ca: SUPABASE_CA },
  };
}
