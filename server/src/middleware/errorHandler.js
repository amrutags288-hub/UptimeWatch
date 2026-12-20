const ApiError = require('../utils/ApiError');

const notFound = (req, res, next) => next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;

  if (err.name === 'CastError') { status = 400; message = 'Invalid id'; }
  else if (err.name === 'ValidationError') { status = 400; }
  else if (err.code === 11000) { status = 409; message = 'A record with this value already exists'; }
  else if (err.type === 'entity.parse.failed') { status = 400; message = 'Malformed JSON body'; }

  if (status >= 500) {
    console.error(err);
    if (process.env.NODE_ENV === 'production') message = 'Internal server error';
  }
  res.status(status).json({ message, ...(err.details && { details: err.details }) });
};

module.exports = { notFound, errorHandler };
