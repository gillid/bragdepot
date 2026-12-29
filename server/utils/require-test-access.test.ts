import { createApp, eventHandler, toWebHandler } from 'h3';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { reportError } from '#libs/analytics/server/report-error';
import { requireTestAccess } from './require-test-access';

vi.mock('#libs/analytics/server/report-error', () => ({
  reportError: vi.fn(),
}));

const key = 'k'.repeat(40);

async function request({
  configured = key,
  sent = key,
  runtime = 'preview',
  build = 'preview',
}) {
  vi.stubEnv('E2E_KEY', configured);
  vi.stubEnv('VERCEL_ENV', runtime);
  vi.stubGlobal('useRuntimeConfig', () => ({
    public: { environment: build },
  }));
  const app = createApp().use(
    eventHandler((event) => {
      requireTestAccess(event);

      return 'allowed';
    })
  );
  const response = await toWebHandler(app)(
    new Request('http://localhost/', { headers: { 'x-e2e-key': sent } })
  );

  return response.status;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('requireTestAccess', () => {
  it('lets the right key through outside production', async () => {
    expect(await request({})).toBe(200);
  });

  it.each([
    ['no key is configured', { configured: '', sent: '' }],
    ['the configured key is short', { configured: 'short', sent: 'short' }],
    ['no key is sent', { sent: '' }],
    ['the key is wrong', { sent: 'x'.repeat(40) }],
  ])('answers 404 when %s', async (_case, options) => {
    expect(await request(options)).toBe(404);
    expect(reportError).not.toHaveBeenCalled();
  });

  it.each([
    ['the runtime', { runtime: 'production' }],
    ['the build', { build: 'production' }],
  ])(
    'answers 404 and reports when %s is production',
    async (_case, options) => {
      expect(await request(options)).toBe(404);
      expect(reportError).toHaveBeenCalled();
    }
  );
});
