import { z } from 'zod';

const cookie = z.object({ distinct_id: z.string().min(1).max(200) });

export function parseVisitorId(value: string | undefined) {
  if (!value) return undefined;
  try {
    return cookie.parse(JSON.parse(value)).distinct_id;
  } catch {
    return undefined;
  }
}
