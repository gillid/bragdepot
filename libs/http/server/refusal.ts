import { H3Error } from 'h3';
import type { RefusalBody, RefusalCode } from '../shared/refusal';

// An h3 error, so that a route answers it as is. The caller sees the message, so it never quotes input.
export class Refusal extends H3Error<RefusalBody> {
  readonly code: RefusalCode;

  constructor(code: RefusalCode, message: string, statusCode: number) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    // Without one, the response calls every refusal a server error.
    this.statusMessage = 'Refused';
    this.data = { code, message };
  }
}
