// Error messages can quote brag content (parse and database errors), so none leave the app.
const REDACTED = '[redacted]';
// Page titles may one day show entry content.
const DROPPED_KEY = /^\$exception_(message|values)$|title$/i;
// A parser can read lines of a multi-line message as frames; code names a file.
const CODE_FILE = /^node:|\.([cm]?[jt]sx?|vue)(\?[^:]*)?$/i;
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

const isCodeFrame = (frame: unknown) =>
  isRecord(frame) &&
  typeof frame.lineno === 'number' &&
  typeof frame.filename === 'string' &&
  CODE_FILE.test(frame.filename);

function codeFrames(stacktrace: unknown) {
  if (!isRecord(stacktrace) || !Array.isArray(stacktrace.frames)) {
    return undefined;
  }
  const frames = stacktrace.frames.filter(isCodeFrame);
  return scrubProperties({ ...stacktrace, frames });
}

function redact(exceptions: unknown) {
  if (!Array.isArray(exceptions)) return [];
  return exceptions.filter(isRecord).map((exception) => ({
    ...scrubProperties(exception),
    value: REDACTED,
    stacktrace: codeFrames(exception.stacktrace),
  }));
}

export function scrubProperties(
  properties: Record<string, unknown>
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(properties)
      .filter(([key]) => !DROPPED_KEY.test(key))
      .map(([key, value]) => [
        key,
        key === '$exception_list' ? redact(value) : clean(value, key),
      ])
  );
}
