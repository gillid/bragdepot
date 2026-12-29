import {
  createMcpHandler,
  originValidationResponse,
} from '@modelcontextprotocol/server';
import {
  defineEventHandler,
  getRequestHeader,
  setResponseHeader,
  setResponseStatus,
  toWebRequest,
} from 'h3';
import { authenticateAccessToken } from '#features/access-tokens/server/access-tokens';
import { reportError } from '#libs/analytics/server/report-error';
import { createMcpServer } from './server';

const discard = () => {};
// The SDK logs to the console by default, and what it says can quote the request.
const silentLogger = {
  debug: discard,
  info: discard,
  warn: discard,
  error: discard,
};

export default defineEventHandler(async (event) => {
  const request = toWebRequest(event);
  // Asked for by the spec. The token is what protects, also against DNS rebinding.
  const refused = originValidationResponse(request, [
    new URL(request.url).hostname,
  ]);
  if (refused) return refused;

  const userId = await authenticateAccessToken(
    getRequestHeader(event, 'authorization')
  );
  if (!userId) {
    setResponseStatus(event, 401);
    setResponseHeader(event, 'WWW-Authenticate', 'Bearer');

    return {
      error:
        'Missing or invalid access token. Generate or replace one on the Connect page of the BragDepot web app.',
    };
  }

  // Built per request, so nothing of one user outlives it on a reused instance.
  let cause: Error | undefined;
  const handler = createMcpHandler(() => createMcpServer(event, userId), {
    logger: silentLogger,
    // Also told of refused requests, so only used when the answer is a failure.
    onerror: (error) => {
      cause = error;
    },
    // A subscription would hold the function open with nothing to send.
    maxSubscriptions: 0,
  });
  const response = await handler.fetch(request);
  if (response.status >= 500) {
    reportError(event, cause ?? new Error('MCP request failed'));
  }

  return response;
});
