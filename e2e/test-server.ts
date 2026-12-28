import { test } from '@playwright/test';

export function skipWithoutE2eKey() {
  test.skip(
    !process.env.E2E_KEY && !process.env.CI,
    'E2E_KEY is not set, see docs/testing.md'
  );
}

// Node's fetch, which Playwright does not record in its reports.
export function send(
  site: string,
  path: string,
  method: 'POST' | 'DELETE',
  body: object,
  headers: Record<string, string>
) {
  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

  return fetch(new URL(path, site), {
    method,
    // A redirect would carry the secrets elsewhere.
    redirect: 'error',
    headers: {
      'content-type': 'application/json',
      ...(bypass && { 'x-vercel-protection-bypass': bypass }),
      ...headers,
    },
    body: JSON.stringify(body),
  });
}
