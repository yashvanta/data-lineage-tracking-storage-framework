// backend/middleware/errorHandler.js

const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.path} →`, err.message);

  if (err.code === '23505') return res.status(409).json({ error: 'Duplicate entry — record already exists', detail: err.detail });
  if (err.code === '23503') return res.status(400).json({ error: 'Referenced record does not exist', detail: err.detail });
  if (err.code === '23514') return res.status(400).json({ error: 'Value violates check constraint', detail: err.detail });
  if (err.code === '22P02') return res.status(400).json({ error: 'Invalid UUID or data format' });

  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

const notFound = (req, res) =>
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });

module.exports = { errorHandler, notFound };