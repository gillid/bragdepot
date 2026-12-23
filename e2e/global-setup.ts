import { request, type FullConfig } from '@playwright/test';
import { bypassStatePath } from './bypass-state';

// A cookie stays on the deployment's origin; a header set in `use` would reach third parties too.
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL;
  const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  if (!baseURL || !secret) return;

  const context = await request.newContext({ baseURL });
  let response;
  try {
    response = await context.get('/', {
      headers: {
        'x-vercel-protection-bypass': secret,
        'x-vercel-set-bypass-cookie': 'true',
      },
    });
  } catch {
    // Playwright's error lists the request headers, and CI uploads the report from a public repository.
    throw new Error(`Protection bypass request to ${baseURL} failed`);
  }
  if (!response.ok()) {
    throw new Error(`Protection bypass failed: ${response.status()}`);
  }
  await context.storageState({ path: bypassStatePath });
  await context.dispose();
}
