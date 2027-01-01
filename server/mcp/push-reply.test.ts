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
      'Saved ✓ 2 new.\n- Auth timeout fix.\n- Dark mode. Lacks: problem, date.\nFill gaps on the Entries page.'
    );
  });

  it('says nothing about gaps when there are none', () => {
    expect(pushReply([{ title: 'Auth timeout fix', lacks: [] }])).toBe(
      'Saved ✓ 1 new.\n- Auth timeout fix.'
    );
  });

  it('says when nothing was saved', () => {
    expect(pushReply([])).toBe('Nothing to save: no achievement in the notes.');
  });
});
