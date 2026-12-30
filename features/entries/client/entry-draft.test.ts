import { describe, expect, it } from 'vitest';
import { contentOf, draftOf } from './entry-draft';

describe('entry draft', () => {
  it('leaves out the fields left blank, and trims the rest', () => {
    const draft = { ...draftOf({ action: 'Old' }), action: ' New ' };

    expect(contentOf({ ...draft, problem: '  ', result: ' Faster ' })).toEqual({
      action: 'New',
      result: 'Faster',
    });
  });
});
