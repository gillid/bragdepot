import { describe, expect, it } from 'vitest';
import { hasSessionCookie } from './session-cookie';

describe('hasSessionCookie', () => {
  it.each(['sb-abcd-auth-token', 'sb-127-auth-token.0'])(
    'recognizes %s',
    (name) => {
      expect(hasSessionCookie(['other', name])).toBe(true);
    }
  );

  it.each(['sb-abcd-auth-token-code-verifier', 'bragdepot-color-mode'])(
    'ignores %s',
    (name) => {
      expect(hasSessionCookie([name])).toBe(false);
    }
  );
});
