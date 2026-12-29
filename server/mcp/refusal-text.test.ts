import { describe, expect, it } from 'vitest';
import { Refusal } from '#libs/http/server/refusal';
import { refusalText } from './refusal-text';

describe('refusalText', () => {
  it('tells an agent where to send a missing key', () => {
    const refusal = new Refusal('missing_key', 'Missing encryption key.', 400);

    expect(refusalText(refusal)).toBe(
      'Missing encryption key. Send it in the BragDepot-Key header.'
    );
  });

  it('adds nothing to other refusals', () => {
    const refusal = new Refusal('wrong_key', 'Wrong encryption key.', 403);

    expect(refusalText(refusal)).toBe('Wrong encryption key.');
  });
});
