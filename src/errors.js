export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function errorResponse(err) {
  if (err instanceof HttpError) return [err.status, { error: err.message }];
  if (err.type === 'entity.parse.failed') return [400, { error: 'Invalid JSON body' }];
  if (err.type === 'entity.too.large') return [413, { error: 'Request body too large' }];
  if (err.type === 'encoding.unsupported' || err.type === 'charset.unsupported')
    return [415, { error: 'Unsupported request encoding' }];
  console.error(err);
  return [500, { error: 'Internal server error' }];
}
