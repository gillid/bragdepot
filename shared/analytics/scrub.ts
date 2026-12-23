// Error messages can quote brag content (parse and database errors), so none leave the app.
const REDACTED = '[redacted]';
const MESSAGE_KEYS = new Set([
  '$exception_message',
  '$exception_values',
]);
const URL_KEY = /url|path|referrer/i;
const UUID = /[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const maskUrl = (url: string) =>
  url.replace(/[?#].*$/, '').replace(UUID, ':id');

function clean(value: unknown, key: string): unknown {
  if (typeof value === 'string') {
    return URL_KEY.test(key) ? maskUrl(value) : value;
  }
  if (Array.isArray(value)) return value.map((item) => clean(item, key));
  return isRecord(value) ? scrubProperties(value) : value;
}

function redact(exceptions: unknown) {
  if (!Array.isArray(exceptions)) return [];
  return exceptions.filter(isRecord).map((exception) => ({
    ...scrubProperties(exception),
    value: REDACTED,
  }));
}

export function scrubProperties(
  properties: Record<string, unknown>
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(properties)
      .filter(([key]) => !MESSAGE_KEYS.has(key))
      .map(([key, value]) => [
        key,
        key === '$exception_list' ? redact(value) : clean(value, key),
      ])
  );
}
