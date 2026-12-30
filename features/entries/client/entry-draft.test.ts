import { describe, expect, it } from 'vitest';
import { contentLength, contentOf, draftOf } from './entry-draft';

describe('entry draft', () => {
  it('leaves out the fields left blank, and trims the rest', () => {
    const draft = { ...draftOf({ action: 'Old' }), action: ' New ' };

    expect(contentOf({ ...draft, problem: '  ', result: ' Faster ' })).toEqual({
      action: 'New',
      result: 'Faster',
    });
  });

  it('counts an emoji as one character', () => {
    expect(contentLength({ action: 'ab🚀', occurred: '2026' })).toBe(7);
  });
});
