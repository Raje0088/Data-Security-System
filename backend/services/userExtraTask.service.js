const mongoose = require("mongoose");
const { UserModel } = require("../models/user");
const { SOCKET_ROOMS } = require("../config/constants");
const { MESSAGES } = require("../config/messages");
const { AppError } = require("../utils/AppError");
const { getIO } = require("../socketio/socketInstance");
const { toUserExtraTaskDTO } = require("../dto/userExtraTask.dto");
const userExtraTaskRepo = require("../repositories/userExtraTask.repository");

async function resolveUser(identifier) {
  if (!identifier) {
    throw AppError.badRequest(MESSAGES.USER.USER_ID_REQUIRED);
  }
  const query = mongoose.Types.ObjectId.isValid(identifier)
    ? { _id: identifier }
    : { generateUniqueId: String(identifier).trim() };

  const user = await UserModel.findOne(query)
    .select("_id name generateUniqueId")
    .lean();

  if (!user) {
    throw AppError.notFound(MESSAGES.USER.NOT_FOUND);
  }
  return user;
}

async function saveExtraTask(dto, actor) {
  const [targetUser, actorUser] = await Promise.all([
    resolveUser(dto.assignToId),
    resolveUser(actor?.userId),
  ]);

  // Archive previous active target so history is preserved and only 1 record is status: 1
  await userExtraTaskRepo.archiveActiveTasks(targetUser._id);

  const created = await userExtraTaskRepo.createTask({
    assignToUserId: targetUser._id,
    assignByUserId: actorUser._id,
    taskType: dto.taskType,
    productTargets: dto.productTargets,
  });

  const taskDTO = toUserExtraTaskDTO(created);

  try {
    const io = getIO();
    if (io) {
      io.to(SOCKET_ROOMS.userRoom(targetUser.generateUniqueId)).emit(
        "extra-task-assigned",
        {
          message: `${actorUser.name} assigned you a new extra task target`,
          newTask: taskDTO,
        }
      );
    }
  } catch (socketErr) {
    console.warn("Socket emit skipped:", socketErr.message);
  }

  return taskDTO;
}

async function getLatestExtraTask(identifier) {
  const targetUser = await resolveUser(identifier);
  const doc = await userExtraTaskRepo.findLatestByUser(targetUser._id);
  return doc ? toUserExtraTaskDTO(doc) : null;
}

async function getExtraTaskHistory(identifier, limit = 5) {
  const targetUser = await resolveUser(identifier);
  const docs = await userExtraTaskRepo.findHistoryByUser(targetUser._id, limit);
  return docs.map(toUserExtraTaskDTO);
}

module.exports = {
  saveExtraTask,
  getLatestExtraTask,
  getExtraTaskHistory,
};
