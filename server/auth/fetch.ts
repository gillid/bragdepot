const REQUEST_TIMEOUT_MS = 5_000;

// The GitHub tokens are removed before the library can save them: nothing here uses them.
export async function authFetch(
  input: string | URL | Request,
  init?: RequestInit
) {
  const response = await fetch(input, {
    ...init,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const url = input instanceof Request ? input.url : String(input);
  if (!response.ok || !new URL(url).pathname.endsWith('/token'))
    return response;

  const session: unknown = await response.json();

  return new Response(
    JSON.stringify(session, (key, value: unknown) =>
      key.startsWith('provider_') && key.endsWith('token') ? undefined : value
    ),
    { status: response.status, headers: response.headers }
  );
}
