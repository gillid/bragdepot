import type { H3Event } from 'h3';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { track } from '#libs/analytics/server/track';
import { recordTokenUse, saveTokenHash } from '../db/access-tokens';
import { authenticateAccessToken, generateAccessToken } from './access-tokens';
import { ensureAccount } from '#features/accounts/server/account';

vi.mock('../auth/access-token', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../auth/access-token')>()),
  createAccessToken: () => `bd_${'b'.repeat(43)}`,
}));
vi.mock('#features/accounts/server/account', () => ({
  ensureAccount: vi.fn(),
}));
vi.mock('#libs/analytics/server/track', () => ({ track: vi.fn() }));
vi.mock('../db/access-tokens', () => ({
  readTokenState: vi.fn(),
  recordTokenUse: vi.fn(),
  saveTokenHash: vi.fn(),
}));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
// SHA-256 of the made-up tokens, worked out ahead of time.
const generatedHash = Buffer.from(
  '83706912aa7c87b928e5b2f04849410138112caf931f213dec5850a5a4b45d79',
  'hex'
);
// The collaborators that read the event are mocked.
const event = {} as H3Event;

afterEach(() => {
  vi.resetAllMocks();
});

describe('generateAccessToken', () => {
  const shown = { userId, replace: false };

  it.each([false, true])(
    'stores only the hash (replacing a token: %s)',
    async (replace) => {
      vi.mocked(saveTokenHash).mockResolvedValue(true);

      const token = await generateAccessToken(event, userId, {
        userId,
        replace,
      });

      expect(token).toBe(`bd_${'b'.repeat(43)}`);
      expect(saveTokenHash).toHaveBeenCalledWith(
        userId,
        generatedHash,
        replace
      );
      expect(track).toHaveBeenCalledWith(
        event,
        'access_token_generated',
        { replaced: replace },
        userId
      );
    }
  );

  it('changes nothing when the page showed another account', async () => {
    await expect(
      generateAccessToken(event, userId, {
        ...shown,
        userId: '7d9d1b52-57a4-4a43-9a53-0e4f4a0c9b77',
      })
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(saveTokenHash).not.toHaveBeenCalled();
  });

  it('refuses a page unaware of the token it would replace', async () => {
    vi.mocked(saveTokenHash).mockResolvedValue(false);

    await expect(
      generateAccessToken(event, userId, shown)
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(track).not.toHaveBeenCalled();
  });

  it('makes sure of the account row before storing a token in it', async () => {
    vi.mocked(saveTokenHash).mockResolvedValue(true);

    await generateAccessToken(event, userId, shown);

    expect(ensureAccount).toHaveBeenCalledBefore(vi.mocked(saveTokenHash));
  });
});

describe('authenticateAccessToken', () => {
  const token = `bd_${'a'.repeat(43)}`;

  it('looks nothing up without a well-formed token', async () => {
    expect(await authenticateAccessToken('Bearer nope')).toBeUndefined();
    expect(recordTokenUse).not.toHaveBeenCalled();
  });

  it('answers with the owner of the hash', async () => {
    vi.mocked(recordTokenUse).mockResolvedValue(userId);

    expect(await authenticateAccessToken(`Bearer ${token}`)).toBe(userId);
    expect(recordTokenUse).toHaveBeenCalledWith(
      Buffer.from(
        'fa74ffdbddb18bf81026227a9e0327af7b138db453edc945514311f0250bbb9c',
        'hex'
      )
    );
  });
});
