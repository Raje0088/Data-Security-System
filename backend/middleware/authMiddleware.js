const { verifyAccessToken } = require("../utils/token");
const { HTTP_STATUS, ERROR_CODES } = require("../config/constants");
const { getAllowedModulesForUser } = require("../config/rbac");
const { MESSAGES } = require("../config/messages");
const { AppError } = require("../utils/AppError");

function createAuthMiddleware({ allowQueryToken = false } = {}) {
  return (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      let token = null;

      if (authHeader && authHeader.startsWith("Bearer ")) {
        token = authHeader.split(" ")[1];
      } else if (allowQueryToken && typeof req.query?.token === "string") {
        token = req.query.token.trim();
      }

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

      const userPayload = {
        userId: decoded.userId,
        roleType: decoded.roleType,
        userName: decoded.userName,
        permissions: decoded.permissions || {},
        permission: decoded.permission || {},
      };

      req.user = {
        ...userPayload,
        allowedModules: getAllowedModulesForUser(userPayload),
      };

      return next();
    } catch (err) {
      // Forward TokenExpiredError / JsonWebTokenError to centralized errorHandler (returns 401 with clear message)
      return next(err);
    }
  };
}

const authMiddleware = createAuthMiddleware();
const authMiddlewareWithQueryToken = createAuthMiddleware({ allowQueryToken: true });

module.exports = { authMiddleware, authMiddlewareWithQueryToken };
