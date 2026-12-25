import { describe, expect, it } from 'vitest';
import { visitorIdIn } from './visitor';

const id = '7d8e4c1a-2b3f-4a6d-9c0e-5f1a2b3c4d5e';

describe('visitorIdIn', () => {
  it.each([
    [`theme=dark; bragdepot-visitor=${id}; a=b`, id],
    ['bragdepot-visitor=not-an-id', undefined],
    [`other-bragdepot-visitor=${id}`, undefined],
    ['', undefined],
  ])('reads %j', (cookies, expected) => {
    expect(visitorIdIn(cookies)).toBe(expected);
  });
});
