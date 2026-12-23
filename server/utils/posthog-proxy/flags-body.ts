import { gunzipSync } from 'node:zlib';
import { z } from 'zod';
import { scrubProperties } from '#shared/analytics/scrub';

const flagsBody = z.looseObject({
  person_properties: z.record(z.string(), z.unknown()).optional(),
});

// The SDK sends JSON as is, gzipped, base64 encoded or as a form field.
function decode(body: Buffer) {
  const isGzip = body[0] === 0x1f && body[1] === 0x8b;
  const text = (isGzip ? gunzipSync(body) : body).toString();
  if (text.startsWith('{')) return text;

  const encoded = text.startsWith('data=')
    ? decodeURIComponent(text.slice('data='.length))
    : text;
  return Buffer.from(encoded, 'base64').toString();
}

// Feature flag requests bypass the SDK's `before_send`. Throws on a body it
// cannot read, so nothing unscrubbed is ever forwarded.
export function scrubFlagsBody(body: Buffer) {
  const parsed = flagsBody.parse(JSON.parse(decode(body)));
  return JSON.stringify({
    ...parsed,
    person_properties:
      parsed.person_properties && scrubProperties(parsed.person_properties),
  });
}
