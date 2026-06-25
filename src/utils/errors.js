const logger = require('./logger');

class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

class ValidationError extends AppError {
  constructor(message) {
    super(400, message);
  }
}

class NotFoundError extends AppError {
  constructor(message) {
    super(404, message);
  }
}

function handleError(err) {
  const errorType = err.constructor.name;
  if (err instanceof AppError) {
    logger.warn('handled_error', { errorType, statusCode: err.statusCode, message: err.message });
    return { statusCode: err.statusCode, message: err.message };
  }
  logger.error('unhandled_error', { errorType, message: err.message });
  return { statusCode: 500, message: 'Internal server error' };
}

module.exports = { AppError, ValidationError, NotFoundError, handleError };
