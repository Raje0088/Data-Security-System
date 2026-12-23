const { ROLES } = require("../config/constants");
const { MESSAGES } = require("../config/messages");
const { AppError } = require("../utils/AppError");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");
const { parseSaveUserExtraTaskDTO } = require("../dto/userExtraTask.dto");
const userExtraTaskService = require("../services/userExtraTask.service");

function requireSuperadminForTask(req, res, next) {
  const role = String(req.user?.roleType || "").toLowerCase().trim();
  if (role !== ROLES.SUPERADMIN) {
    return next(AppError.forbidden(MESSAGES.PERMISSION.SUPERADMIN_ONLY));
  }
  return next();
}

async function saveUserExtraTask(req, res) {
  const dto = parseSaveUserExtraTaskDTO(req.body);
  const task = await userExtraTaskService.saveExtraTask(dto, req.user);
  return sendCreated(res, {
    message: "Extra task saved successfully",
    data: task,
  });
}

async function getLatestUserExtraTask(req, res) {
  const task = await userExtraTaskService.getLatestExtraTask(req.params.id);
  return sendSuccess(res, {
    message: task ? "Extra task found" : "No extra task assigned yet",
    data: task,
  });
}

async function getUserExtraTaskHistory(req, res) {
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 5));
  const history = await userExtraTaskService.getExtraTaskHistory(req.params.id, limit);
  return sendSuccess(res, {
    message: "Extra task history fetched successfully",
    data: history,
    meta: { total: history.length },
  });
}

module.exports = {
  requireSuperadminForTask,
  saveUserExtraTask,
  getLatestUserExtraTask,
  getUserExtraTaskHistory,
};
