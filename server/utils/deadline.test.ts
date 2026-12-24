import { describe, expect, it } from 'vitest';
import { withDeadline } from './deadline';

describe('withDeadline', () => {
  it('passes on what finishes in time', async () => {
    await expect(withDeadline(Promise.resolve('done'), 1000)).resolves.toBe(
      'done'
    );
  });

  it('gives up on what does not', async () => {
    const never = new Promise(() => {});

    await expect(withDeadline(never, 1)).rejects.toThrow('Deadline exceeded');
  });
});
