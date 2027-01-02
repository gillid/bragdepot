import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateStructured } from '#libs/ai/server/generate-structured';
import { planPush } from './plan-push';

vi.mock('#libs/ai/server/generate-structured', () => ({
  generateStructured: vi.fn(() => ({ output: { entries: [] } })),
}));

const requested = () => vi.mocked(generateStructured).mock.lastCall?.[0];

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

describe('planning a push', () => {
  it('tells the model today, this week and last week', async () => {
    await planPush('notes', { today: new Date('2027-01-01T12:00:00Z') });

    expect(requested()?.system).toContain('Today is 2027-01-01');
    expect(requested()?.system).toContain(
      'are 2026-W53; "last week" is 2026-W52'
    );
  });

  it.each([
    [500, undefined],
    [501, 10_000],
  ])(
    'gives notes of %i characters a timeout of %s',
    async (length, timeout) => {
      await planPush('a'.repeat(length));

      expect(requested()?.timeoutMs).toBe(timeout);
    }
  );

  it('saves the notes as written with the stand-in, asking no model', async () => {
    vi.stubEnv('AI_STAND_IN', 'true');

    const { entries } = await planPush('Fixed a timeout');

    expect(entries.map(({ content }) => content)).toEqual([
      { action: 'Fixed a timeout' },
    ]);
    expect(generateStructured).not.toHaveBeenCalled();
  });
});
