// Ordinary ends of a session or sign-in, as opposed to a broken setup or an outage.
const EXPECTED_CODES = new Set([
  'bad_code_verifier',
  'flow_state_expired',
  'flow_state_not_found',
  'refresh_token_already_used',
  'refresh_token_not_found',
  'session_expired',
  'session_not_found',
]);

const EXPECTED_NAMES = new Set([
  'AuthPKCECodeVerifierMissingError',
  'AuthSessionMissingError',
]);

export function isUnexpectedAuthError(error: { name: string; code?: string }) {
  return (
    !EXPECTED_NAMES.has(error.name) && !EXPECTED_CODES.has(error.code ?? '')
  );
}
