// Supabase names its cookies sb-<project>-auth-token, split into numbered chunks when long.
const SESSION_COOKIE = /^sb-.+-auth-token(\.\d+)?$/;

export function sessionCookies(names: string[]) {
  return names.filter((name) => SESSION_COOKIE.test(name));
}
