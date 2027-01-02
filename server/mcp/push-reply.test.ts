import { describe, expect, it } from 'vitest';
import { pushReply } from './push-reply';

describe('push reply', () => {
  it('lists each entry with what it lacks', () => {
    expect(
      pushReply(
        [
          { title: 'Auth timeout fix', lacks: [] },
          { title: 'Dark mode.', lacks: ['problem', 'date'] },
        ],
        0
      )
    ).toBe(
      'Saved ✓ 2 new.\n- Auth timeout fix.\n- Dark mode. Lacks: problem, date.\nFill gaps on the Entries page.'
    );
  });

  it('says nothing about gaps when there are none', () => {
    expect(pushReply([{ title: 'Auth timeout fix', lacks: [] }], 0)).toBe(
      'Saved ✓ 1 new.\n- Auth timeout fix.'
    );
  });

  it('ends with how many were left out for stating no action', () => {
    expect(pushReply([{ title: 'Dark mode', lacks: ['date'] }], 2)).toBe(
      'Saved ✓ 1 new.\n- Dark mode. Lacks: date.\nFill gaps on the Entries page.\n2 not saved: no action stated. Push only what was left out, saying what was done.'
    );
  });

  it('says when nothing was saved', () => {
    expect(pushReply([], 0)).toBe(
      'Nothing to save: no achievement in the notes.'
    );
    expect(pushReply([], 1)).toBe(
      'Nothing saved: no action stated. Push again, saying what was done.'
    );
  });
});
