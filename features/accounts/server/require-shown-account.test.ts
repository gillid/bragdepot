import { describe, expect, it } from 'vitest';
import { requireShownAccount } from './require-shown-account';

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';

describe('requireShownAccount', () => {
  it('passes a page that shows the signed-in account', () => {
    expect(() => requireShownAccount(userId, userId)).not.toThrow();
  });

  it('refuses a page that shows another account', () => {
    expect(() =>
      requireShownAccount(userId, '7d9d1b52-57a4-4a43-9a53-0e4f4a0c9b77')
    ).toThrow(
      expect.objectContaining({
        statusCode: 409,
        statusMessage: 'Account changed',
      })
    );
  });
});
