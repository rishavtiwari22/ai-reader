import { HttpError } from './httpError.js';

export function notFound(req, _res, next) {
  next(new HttpError(404, `No route for ${req.method} ${req.path}`, 'NOT_FOUND'));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err?.type === 'entity.too.large') {
    err = new HttpError(413, 'Request is too large.', 'PAYLOAD_TOO_LARGE');
  } else if (err?.type === 'entity.parse.failed') {
    err = new HttpError(400, 'Request body is not valid JSON.', 'INVALID_JSON');
  }

  const status = err instanceof HttpError ? err.status : 500;
  if (!(err instanceof HttpError)) console.error('[error]', err);
  else if (status >= 500) console.warn(`[${err.code}] ${err.message}`);

  res.status(status).json({
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: status >= 500 && !(err instanceof HttpError)
        ? 'Something went wrong on the server.'
        : err.message,
    },
  });
}
