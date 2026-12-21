const { ROLES } = require("../config/constants");
const { MESSAGES } = require("../config/messages");
const { AppError } = require("../utils/AppError");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");
const { parseCreateUserDTO, parseUpdateUserDTO } = require("../dto/user.dto");
const userService = require("../services/user.service");

function isSuperadmin(req) {
  return String(req.user?.roleType || "").toLowerCase().trim() === ROLES.SUPERADMIN;
}

function requireCreateOrUpdateUserPermission(req, res, next) {
  if (isSuperadmin(req) || req.user?.permission?.create_P === true) {
    return next();
  }
  return next(AppError.forbidden(MESSAGES.USER.CREATE_PERMISSION_REQUIRED));
}

function requireDeactivateUserPermission(req, res, next) {
  if (isSuperadmin(req) || req.user?.permission?.delete_P === true) {
    return next();
  }
  return next(AppError.forbidden(MESSAGES.USER.DELETE_PERMISSION_REQUIRED));
}

async function createUser(req, res) {
  const dto = parseCreateUserDTO(req.body);
  const user = await userService.createUser(dto, req.user);
  return sendCreated(res, {
    message: MESSAGES.USER.CREATED,
    data: user,
  });
}

async function updateUser(req, res) {
  const dto = parseUpdateUserDTO(req.body);
  const user = await userService.updateUser(req.params.id, dto, req.user);
  return sendSuccess(res, {
    message: MESSAGES.USER.UPDATED,
    data: user,
  });
}

async function getAllUser(req, res) {
  const users = await userService.listActiveUsers();
  return sendSuccess(res, {
    message: MESSAGES.USER.FETCHED,
    data: users,
    meta: { total: users.length },
  });
}

async function searchUserById(req, res) {
  const user = await userService.getUserByUniqueId(req.params.id);
  return sendSuccess(res, {
    message: MESSAGES.USER.FOUND,
    data: user,
  });
}

async function filterUserBySearch(req, res) {
  const users = await userService.filterUsers(req.query);
  return sendSuccess(res, {
    message: MESSAGES.USER.FETCHED,
    data: users,
    meta: { total: users.length },
  });
}

async function userIdExist(req, res) {
  const exists = await userService.checkUserIdExists(
    req.query.userId,
    req.query.uniqueUserIdGenerator
  );
  return sendSuccess(res, {
    message: MESSAGES.COMMON.SUCCESS,
    data: { exists },
  });
}

// Soft delete / deactivate only — never hard deletes user records
async function deleteUser(req, res) {
  const user = await userService.deactivateUser(req.params.id, req.user);
  return sendSuccess(res, {
    message: MESSAGES.USER.DEACTIVATED,
    data: user,
  });
}

async function getUserHistory(req, res) {
  const history = await userService.getUserHistory(req.params.id);
  return sendSuccess(res, {
    message: MESSAGES.COMMON.SUCCESS,
    data: history,
    meta: { total: history.length },
  });
}

module.exports = {
  requireCreateOrUpdateUserPermission,
  requireDeactivateUserPermission,
  createUser,
  updateUser,
  getAllUser,
  searchUserById,
  filterUserBySearch,
  deleteUser,
  userIdExist,
  getUserHistory,
};
