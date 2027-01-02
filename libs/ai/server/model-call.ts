// For the complete answer of a model, as nothing is streamed.
export const DEFAULT_TIMEOUT_MS = 5000;

// What is known of one request to a model. Never anything it was given or answered.
export interface ModelCall {
  model: string;
  provider?: string;
  durationMs: number;
  inputTokens?: number;
  outputTokens?: number;
  costUsd?: number;
  errorName?: string;
  httpStatus?: number;
}

export class ModelError extends Error {
  readonly status?: number;

  constructor(name: string, status?: number) {
    super('The model request failed');
    this.name = name;
    this.status = status;
  }
}

// Refused by the gateway before a model ran, so nothing was charged.
export const isRateLimited = (error: unknown) =>
  error instanceof ModelError && error.status === 429;

const sum = (values: (number | undefined)[]) =>
  values.every((value) => value === undefined)
    ? undefined
    : values.reduce<number>((total, value) => total + (value ?? 0), 0);

export function totalUse(calls: ModelCall[]) {
  const cost = sum(calls.map(({ costUsd }) => costUsd));

  return {
    model: [...new Set(calls.map(({ model }) => model))].join(', '),
    inputTokens: sum(calls.map(({ inputTokens }) => inputTokens)),
    outputTokens: sum(calls.map(({ outputTokens }) => outputTokens)),
    costMicroUsd: cost === undefined ? undefined : Math.round(cost * 1_000_000),
  };
}
