import type { CallRefusal } from '#libs/analytics/server/events';

// The message is shown to the caller, so it never quotes what was sent.
export class CallerError extends Error {
  readonly reason: CallRefusal;

  constructor(reason: CallRefusal, message: string) {
    super(message);
    this.reason = reason;
  }
}
