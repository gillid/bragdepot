import { describe, expect, it } from 'vitest';
import { retryWhile } from './retry';

function answers(...results: string[]) {
  let asked = 0;

  return {
    call: async () => results[asked++] ?? 'none left',
    asked: () => asked,
  };
}

const isRefused = (result: string) => result === 'refused';

describe('retryWhile', () => {
  it('asks again until it is not refused', async () => {
    const { call, asked } = answers('refused', 'done', 'extra');

    expect(await retryWhile(call, isRefused, [0, 0])).toBe('done');
    expect(asked()).toBe(2);
  });

  it('gives the last refusal when the waits run out', async () => {
    const { call, asked } = answers('refused', 'refused', 'refused', 'done');

    expect(await retryWhile(call, isRefused, [0, 0])).toBe('refused');
    expect(asked()).toBe(3);
  });
});
