const { ROLES, GLOBAL_PERMISSIONS } = require("./constants");

/**
 * Canonical module keys used across backend route guards and frontend UI/routes.
 * Layer 1 (Module RBAC): controls access to pages, menus, and dashboard panels.
 * Layer 2 (Product-wise Region Permissions) is enforced separately per record.
 */
const RBAC_MODULES = Object.freeze({
  HOME: "home",
  REPORTS: "reports",
  ANALYTICS: "analytics",
  USER_PROGRESS: "userProgress",
  SETTINGS: "settings",
  CLIENTS: "clients",
  USERS: "users",
  CREATE_USER: "createUser",
  CLIENT_DIRECTORY: "clientDirectory",
  IMPORT: "import",
  SCHEDULE_OPTIMA: "scheduleOptima",
  ASSIGN_TASK: "assignTask",
  MY_WORK: "myWork",
  MASTER_DATA: "masterData",
  REMINDER: "reminder",
  QUICK_OVERVIEW: "quickOverview",
  BACKUP: "backup",
  USER_CONFIGURATION: "userConfiguration",
  VIEW_EXCEL: "viewExcel",
  DELETE_CONTROL: "deleteControl",
  UPLOAD_CONTROL: "uploadControl",
  DOWNLOAD_CONTROL: "downloadControl",
});

// Modules always allowed for Admin and Executive roles
const STANDARD_MEMBER_MODULES = Object.freeze([
  RBAC_MODULES.HOME,
  RBAC_MODULES.USER_PROGRESS,
  RBAC_MODULES.CLIENTS,
  RBAC_MODULES.USERS,
  RBAC_MODULES.CLIENT_DIRECTORY,
  RBAC_MODULES.SCHEDULE_OPTIMA,
  RBAC_MODULES.MY_WORK,
  RBAC_MODULES.REMINDER,
  RBAC_MODULES.QUICK_OVERVIEW,
  RBAC_MODULES.VIEW_EXCEL,
]);

// Modules gated by Superadmin-assigned per-user permissions (UserModel.permissions / *_P)
const PERMISSION_GATED_MODULES = Object.freeze({
  [RBAC_MODULES.CREATE_USER]: {
    permKey: GLOBAL_PERMISSIONS.CREATE_USER,
    legacyKey: "create_P",
  },
  [RBAC_MODULES.IMPORT]: {
    permKey: GLOBAL_PERMISSIONS.UPLOAD_FILE,
    legacyKey: "uploadFile_P",
  },
  [RBAC_MODULES.UPLOAD_CONTROL]: {
    permKey: GLOBAL_PERMISSIONS.UPLOAD_FILE,
    legacyKey: "uploadFile_P",
  },
  [RBAC_MODULES.DOWNLOAD_CONTROL]: {
    permKey: GLOBAL_PERMISSIONS.DOWNLOAD,
    legacyKey: "download_P",
  },
  [RBAC_MODULES.DELETE_CONTROL]: {
    permKey: GLOBAL_PERMISSIONS.DELETE_USER,
    legacyKey: "delete_P",
  },
});

const ROLE_ALLOWED_BASE_MODULES = Object.freeze({
  [ROLES.SUPERADMIN]: Object.freeze(Object.values(RBAC_MODULES)),
  [ROLES.ADMIN]: STANDARD_MEMBER_MODULES,
  [ROLES.EXECUTIVE]: STANDARD_MEMBER_MODULES,
});

function normalizeRole(roleType) {
  return String(roleType || "").toLowerCase().trim();
}

function readPermissionsMap(user) {
  if (!user) return {};
  if (user.permissions instanceof Map) {
    return Object.fromEntries(user.permissions.entries());
  }
  if (user.permissions && typeof user.permissions === "object") {
    return user.permissions;
  }
  return {};
}

function hasGrantedPermission(user, permKey, legacyKey) {
  const perms = readPermissionsMap(user);
  if (typeof perms[permKey] === "boolean") {
    return perms[permKey];
  }
  if (user?.permission && typeof user.permission[legacyKey] === "boolean") {
    return user.permission[legacyKey];
  }
  return Boolean(user?.[legacyKey]);
}

function hasModuleAccess(user, moduleKey) {
  if (!user || !moduleKey) return false;
  const role = normalizeRole(user.roleType);
  if (role === ROLES.SUPERADMIN) return true;

  const baseModules = ROLE_ALLOWED_BASE_MODULES[role];
  if (!baseModules) return false;

  if (baseModules.includes(moduleKey)) {
    return true;
  }

  const gatedRule = PERMISSION_GATED_MODULES[moduleKey];
  if (gatedRule) {
    return hasGrantedPermission(user, gatedRule.permKey, gatedRule.legacyKey);
  }

  return false;
}

function getAllowedModulesForUser(user) {
  const allowed = {};
  for (const moduleKey of Object.values(RBAC_MODULES)) {
    allowed[moduleKey] = hasModuleAccess(user, moduleKey);
  }
  return allowed;
}

module.exports = {
  RBAC_MODULES,
  PERMISSION_GATED_MODULES,
  normalizeRole,
  hasModuleAccess,
  getAllowedModulesForUser,
};
