const { HTTP_STATUS, ERROR_CODES } = require("../config/constants");
const { MESSAGES } = require("../config/messages");

/**
 * Sends a standardized success response.
 * @param {import("express").Response} res
 * @param {object} [options]
 * @param {number} [options.statusCode=200]
 * @param {string} [options.message]
 * @param {unknown} [options.data=null]
 * @param {object} [options.meta]
 */
function sendSuccess(
  res,
  {
    statusCode = HTTP_STATUS.OK,
    message = MESSAGES.COMMON.SUCCESS,
    data = null,
    meta,
  } = {}
) {
  const payload = {
    success: true,
    message,
    data,
  };

  if (meta !== undefined) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
}

/**
 * Convenience helper for 201 Created responses.
 */
function sendCreated(res, { message = MESSAGES.COMMON.CREATED, data = null, meta } = {}) {
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message,
    data,
    meta,
  });
}

/**
 * Sends a standardized error response.
 * @param {import("express").Response} res
 * @param {object} [options]
 * @param {number} [options.statusCode=500]
 * @param {string} [options.message]
 * @param {string} [options.code]
 * @param {unknown} [options.details]
 */
function sendError(
  res,
  {
    statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    message = MESSAGES.COMMON.INTERNAL_ERROR,
    code = ERROR_CODES.INTERNAL_ERROR,
    details,
  } = {}
) {
  const error = { code };
  if (details !== undefined && details !== null) {
    error.details = details;
  }

  return res.status(statusCode).json({
    success: false,
    message,
    error,
  });
}

module.exports = {
  sendSuccess,
  sendCreated,
  sendError,
};
