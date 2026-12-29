import { createApp, eventHandler, toWebHandler } from 'h3';
import { describe, expect, it } from 'vitest';
import type { CurrentUser } from '#libs/http/shared/current-user';
import { requireUser } from './require-user';

const user = { id: '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11', name: 'octocat' };

async function request(context: {
  user?: CurrentUser;
  authUnavailable?: boolean;
}) {
  const app = createApp().use(
    eventHandler((event) => {
      Object.assign(event.context, context);

      return requireUser(event).name;
    })
  );
  const response = await toWebHandler(app)(new Request('http://localhost/'));

  return response.status;
}

describe('requireUser', () => {
  it.each([
    ['a signed-in user', { user }, 200],
    ['no session', {}, 401],
    ['a session that could not be checked', { authUnavailable: true }, 503],
  ])('answers %s with %s', async (_case, context, status) => {
    expect(await request(context)).toBe(status);
  });
});
