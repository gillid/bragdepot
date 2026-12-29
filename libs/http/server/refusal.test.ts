import { createError, isError } from 'h3';
import { describe, expect, it } from 'vitest';
import { Refusal } from './refusal';

describe('Refusal', () => {
  const refusal = new Refusal('wrong_key', 'Wrong encryption key.', 403);

  // What Nitro does with anything a route throws.
  it('is answered as it is, not as a server failure', () => {
    expect(isError(refusal)).toBe(true);
    expect(createError(refusal)).toBe(refusal);
  });

  it('carries its status, code and message', () => {
    expect(refusal.toJSON()).toMatchObject({
      statusCode: 403,
      statusMessage: 'Refused',
      data: { code: 'wrong_key', message: 'Wrong encryption key.' },
    });
  });
});
