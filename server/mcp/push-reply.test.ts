import { describe, expect, it } from 'vitest';
import { pushReply } from './push-reply';

describe('push reply', () => {
  it('lists each entry with what it lacks', () => {
    expect(
      pushReply([
        { title: 'Auth timeout fix', lacks: [] },
        { title: 'Dark mode.', lacks: ['problem', 'date'] },
      ])
    ).toBe(
      'Saved ✓ 2 new.\n- Auth timeout fix.\n- Dark mode. Lacks: problem, date.'
    );
  });

  it('says when nothing was saved', () => {
    expect(pushReply([])).toBe('Nothing to save: no achievement in the notes.');
  });
});
