import { z } from 'zod';

const remoteConfig = z.record(z.string(), z.unknown());

// Ad blockers block the event path this config asks for (`/i/v0/e/`); without it the SDK uses `/e/`.
export function withDefaultEventPath(body: string) {
  const config = remoteConfig.parse(JSON.parse(body));
  delete config.analytics;
  return JSON.stringify(config);
}
