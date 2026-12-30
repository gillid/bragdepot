import { test } from '@playwright/test';

export function skipWithoutE2eKey() {
  test.skip(
    !process.env.E2E_KEY && !process.env.CI,
    'E2E_KEY is not set, see docs/testing.md'
  );
}

export function e2eKeyHeader() {
  return { 'x-e2e-key': process.env.E2E_KEY ?? '' };
}

// Node's fetch, which Playwright does not record in its reports.
export function send(
  site: string,
  path: string,
  method: 'GET' | 'POST' | 'DELETE',
  body: object | undefined,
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
    body: body && JSON.stringify(body),
  });
}
