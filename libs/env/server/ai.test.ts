import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAiEnv } from './ai';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('the model stand-in', () => {
  it.each([
    ['true', 'preview', true],
    ['true', '', true],
    ['true', 'production', false],
    ['', 'preview', false],
  ])('set to "%s" on "%s" is %s', (standIn, vercelEnv, expected) => {
    vi.stubEnv('AI_STAND_IN', standIn);
    vi.stubEnv('VERCEL_ENV', vercelEnv);

    expect(useAiEnv().AI_STAND_IN).toBe(expected);
  });
});
