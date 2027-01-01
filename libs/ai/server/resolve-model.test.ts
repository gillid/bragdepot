import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveModel } from './resolve-model';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('the model of a request', () => {
  it('takes the environment over the caller, and the caller over the default', () => {
    vi.stubEnv('AI_MODEL', '');
    expect(resolveModel()).toBe('deepseek/deepseek-v4.1-flash');
    expect(resolveModel('zai/glm-4.7-flash')).toBe('zai/glm-4.7-flash');

    vi.stubEnv('AI_MODEL', 'some/model');
    expect(resolveModel('zai/glm-4.7-flash')).toBe('some/model');
  });
});
