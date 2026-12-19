/**
 * Error with an HTTP status code. Thrown from controllers/middleware and
 * turned into the standard { success: false, message } response by the
 * central error handler.
 */
class ApiError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

module.exports = ApiError;
