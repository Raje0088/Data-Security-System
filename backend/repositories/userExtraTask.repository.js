const { UserExtraTaskModel } = require("../models/mongo/userExtraTask.model");
const { USER_STATUS } = require("../config/constants");

async function archiveActiveTasks(assignToUserId) {
  return UserExtraTaskModel.updateMany(
    { assignToUserId, status: USER_STATUS.ACTIVE },
    { $set: { status: USER_STATUS.DEACTIVE } }
  );
}

async function createTask({ assignToUserId, assignByUserId, taskType, productTargets }) {
  const created = await UserExtraTaskModel.create({
    assignToUserId,
    assignByUserId,
    taskType,
    productTargets,
    status: USER_STATUS.ACTIVE,
  });
  return UserExtraTaskModel
    .findById(created._id)
    .populate("assignToUserId", "name generateUniqueId")
    .populate("assignByUserId", "name generateUniqueId")
    .lean();
}

async function findLatestByUser(assignToUserId) {
  return UserExtraTaskModel
    .findOne({ assignToUserId })
    .sort({ createdAt: -1 })
    .populate("assignToUserId", "name generateUniqueId")
    .populate("assignByUserId", "name generateUniqueId")
    .lean();
}

async function findHistoryByUser(assignToUserId, limit = 5) {
  return UserExtraTaskModel
    .find({ assignToUserId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("assignToUserId", "name generateUniqueId")
    .populate("assignByUserId", "name generateUniqueId")
    .lean();
}

module.exports = {
  archiveActiveTasks,
  createTask,
  findLatestByUser,
  findHistoryByUser,
};
