export function sendSuccess(res, statusCode = 200, data = null, message = 'Success', meta) {
  return res.status(statusCode).json({ success: true, message, data, ...(meta ? { meta } : {}) });
}
