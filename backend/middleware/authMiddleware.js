const { verifyAccessToken } = require("../utils/Authenthecation");
const { HTTP_STATUS, ERROR_CODES } = require("../config/constants");
const { MESSAGES } = require("../config/messages");
const { AppError } = require("../utils/AppError");

const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(
        new AppError(
          MESSAGES.AUTH.NO_TOKEN,
          HTTP_STATUS.UNAUTHORIZED,
          ERROR_CODES.UNAUTHORIZED
        )
      );
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return next(
        new AppError(
          MESSAGES.AUTH.NO_TOKEN,
          HTTP_STATUS.UNAUTHORIZED,
          ERROR_CODES.UNAUTHORIZED
        )
      );
    }

    const decoded = verifyAccessToken(token);
    if (!decoded) {
      return next(
        new AppError(
          MESSAGES.AUTH.INVALID_TOKEN,
          HTTP_STATUS.UNAUTHORIZED,
          ERROR_CODES.INVALID_TOKEN
        )
      );
    }

    req.user = {
      userId: decoded.userId,
      roleType: decoded.roleType,
      userName: decoded.userName,
      permission: decoded.permission,
    };

    return next();
  } catch (err) {
    // Forward TokenExpiredError / JsonWebTokenError to centralized errorHandler (returns 401 with clear message)
    return next(err);
  }
};

module.exports = { authMiddleware };
