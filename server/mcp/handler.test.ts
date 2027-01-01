import { createApp, toWebHandler } from 'h3';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { track } from '#libs/analytics/server/track';
import { authenticateAccessToken } from '#features/access-tokens/server/access-tokens';
import { Refusal } from '#libs/http/server/refusal';
import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { pullEntries } from '#features/entries/server/pull';
import { reportError } from '#libs/analytics/server/report-error';
import handler from './handler';
import { createMcpServer } from './server';

vi.mock('#libs/analytics/server/track', () => ({ track: vi.fn() }));
vi.mock('#libs/analytics/server/report-error', () => ({
  reportError: vi.fn(),
}));
vi.mock('./server', async (importOriginal) => {
  const original = await importOriginal<typeof import('./server')>();

  return { createMcpServer: vi.fn(original.createMcpServer) };
});
vi.mock('#features/encryption-keys/server/encryption-key', () => ({
  openEncryptionKey: vi.fn(),
}));
vi.mock('#features/entries/server/pull', () => ({ pullEntries: vi.fn() }));
vi.mock('#features/access-tokens/server/access-tokens', () => ({
  authenticateAccessToken: vi.fn(),
}));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';

async function send(
  message: object,
  headers: Record<string, string> = {},
  method = 'POST'
) {
  const app = createApp().use(handler);
  const response = await toWebHandler(app)(
    new Request('http://localhost/mcp', {
      method,
      headers: {
        accept: 'application/json, text/event-stream',
        'content-type': 'application/json',
        ...headers,
      },
      body: method === 'POST' ? JSON.stringify(message) : undefined,
    })
  );

  return { response, text: await response.text() };
}

const rpc = (method: string, params: object = {}) => ({
  jsonrpc: '2.0',
  id: 1,
  method,
  params,
});

const signIn = () =>
  vi.mocked(authenticateAccessToken).mockResolvedValue(userId);

afterEach(() => {
  vi.clearAllMocks();
});

describe('the MCP endpoint', () => {
  it('asks for a token when there is no valid one', async () => {
    vi.mocked(authenticateAccessToken).mockResolvedValue(undefined);

    const { response, text } = await send(rpc('tools/list'));

    expect(response.status).toBe(401);
    expect(text).toContain('Connect page');
    expect(response.headers.get('www-authenticate')).toBe('Bearer');
  });

  it('refuses a page of another site before reading the token', async () => {
    signIn();

    const { response } = await send(rpc('tools/list'), {
      origin: 'https://example.com',
    });

    expect(response.status).toBe(403);
    expect(authenticateAccessToken).not.toHaveBeenCalled();
  });

  it('introduces itself to a client', async () => {
    signIn();

    const { response, text } = await send(
      rpc('initialize', {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'test', version: '1' },
      })
    );

    expect(response.status).toBe(200);
    expect(text).toContain('"name":"bragdepot"');
    expect(text).toContain('"tools":{"listChanged":false}');
  });

  it('answers a ping and records it for the token owner', async () => {
    signIn();

    const { text } = await send(
      rpc('tools/call', { name: 'ping', arguments: {} })
    );

    expect(text).toContain('Connected ✓ Key ✓');
    expect(track).toHaveBeenCalledWith(
      expect.anything(),
      'mcp_tool_called',
      { tool: 'ping' },
      userId
    );
  });

  it.each([
    [{}, false],
    [{ metadata: true }, true],
  ])(
    'tells when an entry was edited only when a pull with %o asks',
    async (args, metadata) => {
      signIn();
      vi.mocked(pullEntries).mockResolvedValue([
        {
          id: '2d8f6a3e-9f0e-4a55-8d55-3f6f0a1c2b33',
          action: 'Fixed a timeout',
          createdAt: '2026-03-01T10:00:00.000Z',
          editedAt: '2026-04-01T10:00:00.000Z',
        },
      ]);

      const { text } = await send(
        rpc('tools/call', { name: 'pull', arguments: args })
      );

      expect(text.includes('2026-04-01')).toBe(metadata);
      expect(track).toHaveBeenCalledExactlyOnceWith(
        expect.anything(),
        'mcp_tool_called',
        { tool: 'pull', metadata },
        userId
      );
    }
  );

  it('says in a ping why the key is not accepted', async () => {
    signIn();
    vi.mocked(openEncryptionKey).mockRejectedValueOnce(
      new Refusal('wrong_key', 'Wrong encryption key.', 403)
    );

    const { text } = await send(
      rpc('tools/call', { name: 'ping', arguments: {} })
    );

    expect(text).toContain('Connected ✓ Wrong encryption key.');
    expect(reportError).not.toHaveBeenCalled();
  });

  it('reports what made a request fail', async () => {
    signIn();
    const failure = new Error('broken');
    vi.mocked(createMcpServer).mockImplementationOnce(() => {
      throw failure;
    });

    const { response } = await send(rpc('tools/list'));

    expect(response.status).toBe(500);
    expect(reportError).toHaveBeenCalledWith(expect.anything(), failure);
  });

  it('holds no stream open for a client without a session', async () => {
    signIn();

    const { response } = await send({}, {}, 'GET');

    expect(response.status).toBe(405);
  });
});
