import ApiError from '../utils/ApiError.js';

export function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route ${req.method} ${req.originalUrl} was not found`));
}

export function errorHandler(error, req, res, next) {
  const statusCode = error.statusCode || (error.name === 'ValidationError' ? 400 : 500);
  const payload = { success: false, message: statusCode === 500 ? 'Internal server error' : error.message };
  if (error.details) payload.details = error.details;
  if (process.env.NODE_ENV !== 'production') payload.stack = error.stack;
  res.status(statusCode).json(payload);
}
