import { describe, expect, it } from 'vitest';
import { isRefusal } from './is-refusal';

const failureWith = (body: unknown) =>
  Object.assign(new Error('Conflict'), { data: body });

describe('isRefusal', () => {
  const failure = failureWith({
    statusCode: 409,
    data: { code: 'account_changed', message: 'The account changed.' },
  });

  it('matches any of the codes asked about', () => {
    expect(isRefusal(failure, 'page_out_of_date', 'account_changed')).toBe(
      true
    );
  });

  it('does not match another code', () => {
    expect(isRefusal(failure, 'wrong_key')).toBe(false);
  });

  it('does not match a failure that is not a refusal', () => {
    expect(isRefusal(new Error('offline'), 'wrong_key')).toBe(false);
    expect(isRefusal(failureWith({ statusCode: 500 }), 'wrong_key')).toBe(
      false
    );
    expect(isRefusal(undefined, 'wrong_key')).toBe(false);
  });
});
