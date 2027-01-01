import { describe, expect, it } from 'vitest';
import { contentOf, draftOf, isUnchanged } from './entry-draft';

describe('entry draft', () => {
  it('tells an edit from a save of what was already there', () => {
    const saved = { action: 'Old', result: 'Faster' };
    const draft = draftOf(saved);

    expect(isUnchanged({ ...draft, action: ' Old ' }, saved)).toBe(true);
    expect(isUnchanged({ ...draft, result: '' }, saved)).toBe(false);
  });

  it('leaves out the fields left blank, and trims the rest', () => {
    const draft = { ...draftOf({ action: 'Old' }), action: ' New ' };

    expect(contentOf({ ...draft, problem: '  ', result: ' Faster ' })).toEqual({
      action: 'New',
      result: 'Faster',
    });
  });
});
