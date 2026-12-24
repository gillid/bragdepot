import { z } from 'zod';

// Supabase names its cookies sb-<project>-auth-token, split into numbered chunks when long.
const SESSION_COOKIE = /^(sb-.+-auth-token)(\.\d+)?$/;

const sessionSchema = z.object({ refresh_token: z.string().min(1) });

export function sessionCookies(names: string[]) {
  return names.filter((name) => SESSION_COOKIE.test(name));
}

function readSession(cookies: Map<string, string>, key: string): unknown {
  let value = cookies.get(key) ?? '';
  if (!value) {
    for (let i = 0; cookies.has(`${key}.${i}`); i++) {
      value += cookies.get(`${key}.${i}`);
    }
  }

  try {
    return JSON.parse(
      value.startsWith('base64-')
        ? Buffer.from(value.slice('base64-'.length), 'base64url').toString()
        : value
    );
  } catch {
    return undefined;
  }
}

// The library throws from a background task, uncatchably, on a forged session without a refresh token.
export function withoutUnusableSessions(cookies: Map<string, string>) {
  const usable = new Map(cookies);
  for (const name of sessionCookies([...cookies.keys()])) {
    const key = name.replace(SESSION_COOKIE, '$1');
    if (!sessionSchema.safeParse(readSession(cookies, key)).success) {
      usable.delete(name);
    }
  }

  return usable;
}
