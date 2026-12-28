export function statusCodeOf(error: unknown) {
  return error instanceof Error && 'statusCode' in error
    ? error.statusCode
    : undefined;
}
