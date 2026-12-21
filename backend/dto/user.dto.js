const { AppError } = require("../utils/AppError");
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

function pickCommonFields(body = {}) {
  return {
    roleName: body.roleName ? String(body.roleName).trim() : "",
    name: body.name ? String(body.name).trim() : "",
    mobile: validateMobile(body.mobile),
    email: validateEmail(body.email),
    division: Array.isArray(body.division) ? body.division : [],
    assignProduct: Array.isArray(body.assignProduct) ? body.assignProduct : [],
    create_P: Boolean(body.create_P),
    update_P: Boolean(body.update_P),
    delete_P: Boolean(body.delete_P),
    edit_P: Boolean(body.edit_P),
    view_P: Boolean(body.view_P),
    uploadFile_P: Boolean(body.uploadFile_P),
    download_P: Boolean(body.download_P),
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
 * Strips sensitive fields (password, refreshToken, __v) before returning any user to clients.
 */
function toUserResponseDTO(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const {
    password: _password,
    refreshToken: _refreshToken,
    __v: _v,
    ...safeUser
  } = obj;
  return safeUser;
}

module.exports = {
  parseCreateUserDTO,
  parseUpdateUserDTO,
  toUserResponseDTO,
};
