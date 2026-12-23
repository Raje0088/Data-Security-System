const { AppError } = require("../utils/AppError");
const { GLOBAL_PERMISSIONS, USER_STATUS } = require("../config/constants");
const { MESSAGES } = require("../config/messages");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^\d{10}$/;

function validateEmail(email) {
  const value = String(email || "").trim();
  if (!EMAIL_REGEX.test(value)) {
    throw AppError.badRequest(MESSAGES.USER.EMAIL_INVALID);
  }
  return value;
}

function validateMobile(mobile) {
  const value = String(mobile || "").trim();
  if (!MOBILE_REGEX.test(value)) {
    throw AppError.badRequest(MESSAGES.USER.MOBILE_INVALID);
  }
  return value;
}

function mapPermissionsToPlain(raw) {
  if (!raw) return {};
  if (raw instanceof Map) return Object.fromEntries(raw.entries());
  return { ...raw };
}

/**
 * Builds the flexible `permissions` map from either the new `permissions` object
 * or legacy `*_P` boolean flags so existing frontend callers continue working.
 */
function buildPermissionsMap(body = {}) {
  const incoming =
    body.permissions && typeof body.permissions === "object"
      ? body.permissions
      : {};

  return {
    [GLOBAL_PERMISSIONS.CREATE_USER]: Boolean(
      incoming.createUser ?? body.create_P
    ),
    [GLOBAL_PERMISSIONS.UPDATE_USER]: Boolean(
      incoming.updateUser ?? body.update_P
    ),
    [GLOBAL_PERMISSIONS.DELETE_USER]: Boolean(
      incoming.deleteUser ?? body.delete_P
    ),
    [GLOBAL_PERMISSIONS.EDIT_USER]: Boolean(
      incoming.editUser ?? body.edit_P
    ),
    [GLOBAL_PERMISSIONS.VIEW_USER]: Boolean(
      incoming.viewUser ?? body.view_P
    ),
    [GLOBAL_PERMISSIONS.UPLOAD_FILE]: Boolean(
      incoming.uploadFile ?? body.uploadFile_P
    ),
    [GLOBAL_PERMISSIONS.DOWNLOAD]: Boolean(
      incoming.download ?? body.download_P
    ),
  };
}

function pickCommonFields(body = {}) {
  const permissions = buildPermissionsMap(body);
  return {
    roleName: body.roleName ? String(body.roleName).trim() : "",
    name: body.name ? String(body.name).trim() : "",
    mobile: validateMobile(body.mobile),
    email: validateEmail(body.email),
    division: Array.isArray(body.division) ? body.division : [],
    assignProduct: Array.isArray(body.assignProduct) ? body.assignProduct : [],
    permissions,
    // Keep legacy booleans in sync temporarily for untouched pages
    create_P: permissions[GLOBAL_PERMISSIONS.CREATE_USER],
    update_P: permissions[GLOBAL_PERMISSIONS.UPDATE_USER],
    delete_P: permissions[GLOBAL_PERMISSIONS.DELETE_USER],
    edit_P: permissions[GLOBAL_PERMISSIONS.EDIT_USER],
    view_P: permissions[GLOBAL_PERMISSIONS.VIEW_USER],
    uploadFile_P: permissions[GLOBAL_PERMISSIONS.UPLOAD_FILE],
    download_P: permissions[GLOBAL_PERMISSIONS.DOWNLOAD],
    userID: body.userIdText ? String(body.userIdText).trim() : "",
  };
}

function parseCreateUserDTO(body = {}) {
  const fields = pickCommonFields(body);
  if (!fields.userID) {
    throw AppError.badRequest(MESSAGES.USER.USER_ID_REQUIRED);
  }
  if (!body.passwordText || !String(body.passwordText).trim()) {
    throw AppError.badRequest(MESSAGES.USER.PASSWORD_REQUIRED);
  }
  return {
    ...fields,
    passwordText: String(body.passwordText),
    createdById: body.createdById ? String(body.createdById).trim() : "",
  };
}

function parseUpdateUserDTO(body = {}) {
  const fields = pickCommonFields(body);
  const passwordText =
    body.passwordText !== undefined && String(body.passwordText).trim() !== ""
      ? String(body.passwordText)
      : null;

  return {
    ...fields,
    passwordText,
    updatedById: body.updatedById ? String(body.updatedById).trim() : "",
  };
}

/**
 * Strips sensitive fields (password, refreshToken, __v) and normalizes status & permissions.
 */
function toUserResponseDTO(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const {
    password: _password,
    refreshToken: _refreshToken,
    __v: _v,
    master_data_db: _legacyMaster,
    ...safeUser
  } = obj;

  const permissions = mapPermissionsToPlain(safeUser.permissions);
  const status =
    typeof safeUser.status === "number"
      ? safeUser.status
      : safeUser.isActive === "Deactive"
        ? USER_STATUS.DEACTIVE
        : USER_STATUS.ACTIVE;

  return {
    ...safeUser,
    status,
    permissions,
    deactivatedBy: safeUser.deactivatedBy || null,
    deactivatedAt: safeUser.deactivatedAt || null,
  };
}

module.exports = {
  parseCreateUserDTO,
  parseUpdateUserDTO,
  toUserResponseDTO,
  mapPermissionsToPlain,
};
