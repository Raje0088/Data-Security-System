const { MESSAGES } = require("../config/messages");
const { normalizeRole, hasModuleAccess } = require("../config/rbac");
const { AppError } = require("../utils/AppError");

/**
 * Restricts route access to one or more canonical roleType values.
 */
function requireRoles(...allowedRoles) {
  const normalizedAllowed = new Set(allowedRoles.map(normalizeRole));
  return (req, res, next) => {
    const role = normalizeRole(req.user?.roleType);
    if (!role || !normalizedAllowed.has(role)) {
      return next(AppError.forbidden(MESSAGES.PERMISSION.MODULE_DENIED));
    }
    return next();
  };
}

/**
 * Enforces Layer-1 module RBAC for the authenticated user.
 */
function requireModuleAccess(moduleKey) {
  return (req, res, next) => {
    if (!req.user || !hasModuleAccess(req.user, moduleKey)) {
      return next(AppError.forbidden(MESSAGES.PERMISSION.MODULE_DENIED));
    }
    return next();
  };
}

module.exports = {
  requireRoles,
  requireModuleAccess,
};
