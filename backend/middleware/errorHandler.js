const { config } = require("../config");
const { HTTP_STATUS, ERROR_CODES } = require("../config/constants");
const { MESSAGES } = require("../config/messages");
const { sendError } = require("../utils/apiResponse");

/**
 * Normalizes known framework, database, and JWT errors into a safe response shape.
 */
function normalizeError(err) {
  if (err.isOperational) {
    return {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details,
    };
  }

  // Mongoose invalid ObjectId
  if (err.name === "CastError") {
    return {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      code: ERROR_CODES.INVALID_ID,
      message: MESSAGES.COMMON.INVALID_ID,
    };
  }

  // Mongoose schema validation error
  if (err.name === "ValidationError") {
    const details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      code: ERROR_CODES.VALIDATION_ERROR,
      message: MESSAGES.COMMON.VALIDATION_FAILED,
      details,
    };
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    return {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.DUPLICATE_KEY,
      message: MESSAGES.COMMON.DUPLICATE_ENTRY,
      details: fields.length ? { fields } : undefined,
    };
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    return {
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      code: ERROR_CODES.INVALID_TOKEN,
      message: MESSAGES.AUTH.INVALID_TOKEN,
    };
  }

  if (err.name === "TokenExpiredError") {
    return {
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      code: ERROR_CODES.TOKEN_EXPIRED,
      message: MESSAGES.AUTH.TOKEN_EXPIRED,
    };
  }

  // Malformed JSON request body
  if (err instanceof SyntaxError && err.status === HTTP_STATUS.BAD_REQUEST && "body" in err) {
    return {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      code: ERROR_CODES.BAD_REQUEST,
      message: MESSAGES.COMMON.INVALID_JSON,
    };
  }

  // Unknown / programmer error — never leak internals in production
  return {
    statusCode: err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR,
    code: ERROR_CODES.INTERNAL_ERROR,
    message: config.isProduction ? MESSAGES.COMMON.INTERNAL_ERROR : err.message || MESSAGES.COMMON.INTERNAL_ERROR,
  };
}

/**
 * Centralized Express error-handling middleware (must have 4 args).
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (!config.isProduction) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err);
  } else if (!err.isOperational) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message);
  }

  const normalized = normalizeError(err);
  return sendError(res, normalized);
}

module.exports = {
  errorHandler,
};
