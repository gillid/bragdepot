// Supabase names its cookies sb-<project>-auth-token, split into numbered chunks when long.
const SESSION_COOKIE = /^sb-.+-auth-token(\.\d+)?$/;

export function hasSessionCookie(names: string[]) {
  return names.some((name) => SESSION_COOKIE.test(name));
}
