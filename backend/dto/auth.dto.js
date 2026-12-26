const { AppError } = require("../utils/AppError");
const { getAllowedModulesForUser } = require("../config/rbac");
const { MESSAGES } = require("../config/messages");

function parseLoginDTO(body = {}) {
  const userId = body.userId ? String(body.userId).trim() : "";
  const password = body.password ? String(body.password) : "";

  if (!userId || !password) {
    throw AppError.badRequest(MESSAGES.AUTH.CREDENTIALS_REQUIRED);
  }

  return { userId, password };
}

function toAuthUserDTO(user) {
  if (!user) return null;
  const permissions =
    user.permissions instanceof Map
      ? Object.fromEntries(user.permissions.entries())
      : user.permissions && typeof user.permissions === "object"
      ? { ...user.permissions }
      : {};

  return {
    id: String(user._id),
    userId: user.generateUniqueId,
    userName: user.name,
    roleType: user.roleType,
    roleName: user.roleName,
    permissions,
    allowedModules: getAllowedModulesForUser({
      roleType: user.roleType,
      permissions,
    }),
  };
}

module.exports = {
  parseLoginDTO,
  toAuthUserDTO,
};
