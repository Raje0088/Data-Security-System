const HTTP_STATUS = Object.freeze({
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  GATEWAY_TIMEOUT: 504,
});

const ERROR_CODES = Object.freeze({
  BAD_REQUEST: "BAD_REQUEST",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  DUPLICATE_KEY: "DUPLICATE_KEY",
  INVALID_ID: "INVALID_ID",
  INVALID_TOKEN: "INVALID_TOKEN",
  TOKEN_EXPIRED: "TOKEN_EXPIRED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
});

// Canonical role names (keep lowercase everywhere when comparing)
const ROLES = Object.freeze({
  SUPERADMIN: "superadmin",
  ADMIN: "admin",
  EXECUTIVE: "executive",
});

// User account status (1 = Active, 0 = Deactive)
const USER_STATUS = Object.freeze({
  ACTIVE: 1,
  DEACTIVE: 0,
});

// Flexible global module permissions stored in UserModel.permissions (Map<string, boolean>)
const GLOBAL_PERMISSIONS = Object.freeze({
  CREATE_USER: "createUser",
  UPDATE_USER: "updateUser",
  DELETE_USER: "deleteUser",
  VIEW_USER: "viewUser",
  EDIT_USER: "editUser",
  UPLOAD_FILE: "uploadFile",
  DOWNLOAD: "download",
});

// Ordered geography levels supported by countryRuleEngines
const REGION_LEVELS = Object.freeze({
  COUNTRY: "country",
  STATE: "state",
  DISTRICT: "district",
  CITY: "city",
  PINCODE: "pincode",
});

const REGION_LEVEL_LIST = Object.freeze(Object.values(REGION_LEVELS));

// Flexible permission action registry — add new actions here (no DB migration needed)
// view: read records | create: add new | editInfo: edit basic client/user details
// update: feedback/follow-up/pitch/reminder | delete: remove records
const PERMISSION_ACTIONS = Object.freeze({
  VIEW: "view",
  CREATE: "create",
  EDIT_INFO: "editInfo",
  UPDATE: "update",
  DELETE: "delete",
  // Future actions: EXPORT: "export", DOWNLOAD: "download", APPROVE: "approve"
});

const PERMISSION_ACTION_LIST = Object.freeze(Object.values(PERMISSION_ACTIONS));

const REQUEST_LIMITS = Object.freeze({
  BODY_SIZE: "10mb",
});

const SOCKET_ROOMS = Object.freeze({
  ADMIN: "ADMIN",
  SUPERADMIN: "SUPERADMIN",
  userRoom: (userId) => `userRoom:${userId}`,
});

module.exports = {
  HTTP_STATUS,
  ERROR_CODES,
  ROLES,
  USER_STATUS,
  GLOBAL_PERMISSIONS,
  REGION_LEVELS,
  REGION_LEVEL_LIST,
  PERMISSION_ACTIONS,
  PERMISSION_ACTION_LIST,
  REQUEST_LIMITS,
  SOCKET_ROOMS,
};
