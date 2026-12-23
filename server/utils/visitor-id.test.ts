import { describe, expect, it } from 'vitest';
import { parseVisitorId } from './visitor-id';

describe('parseVisitorId', () => {
  it('reads the id from the PostHog cookie', () => {
    expect(parseVisitorId('{"distinct_id":"abc","$sesid":[1]}')).toBe('abc');
  });

  it.each([undefined, '', 'not json', '{}', '{"distinct_id":42}'])(
    'ignores %s',
    (value) => {
      expect(parseVisitorId(value)).toBeUndefined();
    }
  );
});
