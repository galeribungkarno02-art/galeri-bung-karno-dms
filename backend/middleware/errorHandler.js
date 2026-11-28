const env = require('../config/environment');

function notFoundHandler(req, res, next) {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({
      success: false,
      message: 'Endpoint API tidak ditemukan.',
      path: req.originalUrl,
    });
  }
  return next();
}

function globalErrorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const response = {
    success: false,
    message: err.message || 'Terjadi kesalahan internal pada server.',
  };
  if (env.nodeEnv === 'development') response.stack = err.stack;
  console.error(`[ERROR ${statusCode}] ${req.method} ${req.originalUrl}:`, err.message);
  res.status(statusCode).json(response);
}

module.exports = { notFoundHandler, globalErrorHandler };
