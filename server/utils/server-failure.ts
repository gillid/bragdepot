// Expected 4xx responses, such as unknown pages, are not errors worth tracking.
// Unhandled rejections arrive as whatever was thrown, not always an object.
export function isServerFailure(error: unknown) {
  if (!(error instanceof Object && 'statusCode' in error)) return true;
  return Number(error.statusCode) >= 500;
}
