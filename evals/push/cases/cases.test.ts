import { describe, expect, it } from 'vitest';
import { pushCases } from '.';

// A case that contradicts itself would blame the model for its own mistake.
describe('push cases', () => {
  it('have names of their own', () => {
    const names = pushCases.map(({ name }) => name);

    expect(new Set(names).size).toBe(names.length);
  });

  it.each(pushCases)(
    '$name is on the side of the notes limit it means to be',
    ({ notes, beyondLimit, expect: wanted }) => {
      const isOver = [...notes].length > 1000;

      expect(isOver).toBe(Boolean(beyondLimit) || wanted.outcome === 'refused');
    }
  );

  it.each(pushCases)(
    '$name looks only for words of its notes',
    ({ notes, expect: wanted }) => {
      if (wanted.outcome !== 'saved') return;
      const sought = [
        ...(wanted.keep ?? []),
        ...(wanted.achievements ?? []).map(({ about }) => about),
      ];

      const absent = sought.filter(
        (words) => !notes.toLowerCase().includes(words.toLowerCase())
      );

      expect(absent).toEqual([]);
    }
  );
});
