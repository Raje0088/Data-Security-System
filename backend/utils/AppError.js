const { HTTP_STATUS, ERROR_CODES } = require("../config/constants");
const { MESSAGES } = require("../config/messages");

class AppError extends Error {
  /**
   * @param {string} message - Safe user-facing error message
   * @param {number} [statusCode=500] - HTTP status code
   * @param {string} [code="INTERNAL_ERROR"] - Machine-readable error code
   * @param {unknown} [details=null] - Optional validation/debug details
   */
  constructor(
    message = MESSAGES.COMMON.INTERNAL_ERROR,
    statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    code = ERROR_CODES.INTERNAL_ERROR,
    details = null
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message = MESSAGES.COMMON.BAD_REQUEST, details = null) {
    return new AppError(message, HTTP_STATUS.BAD_REQUEST, ERROR_CODES.BAD_REQUEST, details);
  }

  static unauthorized(message = MESSAGES.AUTH.UNAUTHORIZED) {
    return new AppError(message, HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.UNAUTHORIZED);
  }

  static forbidden(message = "Forbidden") {
    return new AppError(message, HTTP_STATUS.FORBIDDEN, ERROR_CODES.FORBIDDEN);
  }

  static notFound(message = MESSAGES.COMMON.NOT_FOUND) {
    return new AppError(message, HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND);
  }

  static conflict(message = MESSAGES.COMMON.DUPLICATE_ENTRY) {
    return new AppError(message, HTTP_STATUS.CONFLICT, ERROR_CODES.CONFLICT);
  }

  static internal(message = MESSAGES.COMMON.INTERNAL_ERROR) {
    return new AppError(message, HTTP_STATUS.INTERNAL_SERVER_ERROR, ERROR_CODES.INTERNAL_ERROR);
  }
}

module.exports = {
  AppError,
};
