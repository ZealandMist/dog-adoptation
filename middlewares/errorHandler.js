// Centralized error handler (last middleware)
module.exports = function (err, req, res, next) {
  // Duplicate key error (e.g., unique username)
  if (err && err.code === 11000) {
    return res.status(409).json({ error: 'resource conflict', details: err.keyValue });
  }

  // Mongoose validation errors
  if (err && err.name === 'ValidationError') {
    return res.status(400).json({ error: 'validation error', details: err.errors });
  }

  // Default
  console.error(err); // log for server ops
  res.status(500).json({ error: 'internal server error' });
};
