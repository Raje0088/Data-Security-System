export const RBAC_MODULES = Object.freeze({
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

const STANDARD_MEMBER_MODULES = new Set([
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

const PERMISSION_GATED_MODULES = {
  [RBAC_MODULES.CREATE_USER]: { permKey: "createUser", legacyKey: "create_P" },
  [RBAC_MODULES.IMPORT]: { permKey: "uploadFile", legacyKey: "uploadFile_P" },
  [RBAC_MODULES.UPLOAD_CONTROL]: { permKey: "uploadFile", legacyKey: "uploadFile_P" },
  [RBAC_MODULES.DOWNLOAD_CONTROL]: { permKey: "download", legacyKey: "download_P" },
  [RBAC_MODULES.DELETE_CONTROL]: { permKey: "deleteUser", legacyKey: "delete_P" },
};

export function normalizeRole(userOrRole) {
  const raw =
    typeof userOrRole === "string" ? userOrRole : userOrRole?.roleType;
  return String(raw || "").toLowerCase().trim();
}

export function isSuperadmin(user) {
  return normalizeRole(user) === "superadmin";
}

function hasGrantedPermission(user, permKey, legacyKey) {
  if (user?.permissions && typeof user.permissions[permKey] === "boolean") {
    return user.permissions[permKey];
  }
  if (user?.permission && typeof user.permission[legacyKey] === "boolean") {
    return user.permission[legacyKey];
  }
  return Boolean(user?.[legacyKey]);
}

export function canAccessModule(user, moduleKey) {
  if (!user || !moduleKey) return false;
  if (isSuperadmin(user)) return true;

  if (
    user.allowedModules &&
    typeof user.allowedModules[moduleKey] === "boolean"
  ) {
    return user.allowedModules[moduleKey];
  }

  const role = normalizeRole(user);
  if (role !== "admin" && role !== "executive") return false;

  if (STANDARD_MEMBER_MODULES.has(moduleKey)) {
    return true;
  }

  const gated = PERMISSION_GATED_MODULES[moduleKey];
  if (gated) {
    return hasGrantedPermission(user, gated.permKey, gated.legacyKey);
  }

  return false;
}

export function getDefaultDashboardAction(user) {
  return isSuperadmin(user) ? "UserConfiguration" : "quickTeritory";
}
