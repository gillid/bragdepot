// Node's fetch, which Playwright does not record in its reports.
export async function deleteTestAccounts(baseURL: string, tag: string) {
  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  const response = await fetch(new URL('/api/e2e/users', baseURL), {
    method: 'DELETE',
    // A redirect would carry the key elsewhere.
    redirect: 'error',
    headers: {
      'x-e2e-key': process.env.E2E_KEY ?? '',
      'content-type': 'application/json',
      ...(bypass && { 'x-vercel-protection-bypass': bypass }),
    },
    body: JSON.stringify({ tag }),
  });
  if (!response.ok) {
    throw new Error(`Test account cleanup failed: ${response.status}`);
  }
}
