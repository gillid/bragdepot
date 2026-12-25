import { createEvent } from 'h3';
import { IncomingMessage, ServerResponse } from 'node:http';
import { Socket } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';

const waitUntil = vi.hoisted(() => vi.fn());

vi.mock('@vercel/functions', () => ({ waitUntil }));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('wait-until plugin', () => {
  it('hands Nitro the function that keeps a Vercel instance alive', async () => {
    let onRequest: unknown;
    vi.stubGlobal('defineNitroPlugin', (plugin: unknown) => plugin);
    const { default: plugin } = await import('./wait-until');
    Reflect.apply(plugin, undefined, [
      {
        hooks: {
          hook: (_: string, handler: unknown) => (onRequest = handler),
        },
      },
    ]);
    const request = new IncomingMessage(new Socket());
    const event = createEvent(request, new ServerResponse(request));
    if (typeof onRequest !== 'function') throw new Error('no request hook');

    Reflect.apply(onRequest, undefined, [event]);

    expect(event.context.waitUntil).toBe(waitUntil);
  });
});
