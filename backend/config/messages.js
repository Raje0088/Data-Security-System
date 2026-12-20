const MESSAGES = Object.freeze({
  COMMON: {
    SUCCESS: "Request completed successfully",
    CREATED: "Resource created successfully",
    UPDATED: "Resource updated successfully",
    DELETED: "Resource deleted successfully",
    NOT_FOUND: "Resource not found",
    BAD_REQUEST: "Invalid request",
    VALIDATION_FAILED: "Validation failed",
    INVALID_ID: "Invalid resource identifier",
    DUPLICATE_ENTRY: "Duplicate entry already exists",
    INTERNAL_ERROR: "Internal server error",
    INVALID_JSON: "Invalid JSON payload",
  },
  AUTH: {
    NO_TOKEN: "No access token provided",
    INVALID_TOKEN: "Invalid or expired access token",
    TOKEN_EXPIRED: "Access token has expired",
    UNAUTHORIZED: "Authentication required",
  },
  PERMISSION: {
    USER_ID_MISSING: "User ID is missing",
    USER_NOT_FOUND: "User not found",
    DENIED: (permissionKey) => `Permission denied for ${permissionKey}`,
  },
  SERVER: {
    DB_CONNECTED: "Database connected",
    DB_CONNECTION_FAILED: "Database connection failed",
    REDIS_READY: "Redis ready for operations",
    REDIS_CONNECTION_FAILED: "Redis connection failed",
  },
});

module.exports = {
  MESSAGES,
};
