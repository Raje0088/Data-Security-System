const { UserModel, userHistorModel } = require("../models/user");
const { USER_STATUS } = require("../config/constants");

const SAFE_PROJECTION = { password: 0, refreshToken: 0, __v: 0, master_data_db: 0 };

async function createUser(data) {
  return UserModel.create(data);
}

async function updateByUniqueId(generateUniqueId, updateFields) {
  return UserModel.findOneAndUpdate(
    { generateUniqueId },
    { $set: updateFields },
    { new: true, runValidators: true }
  )
    .select(SAFE_PROJECTION)
    .lean();
}

async function deactivateByUniqueId(generateUniqueId, actorId) {
  const nowUtc = new Date();
  return UserModel.findOneAndUpdate(
    { generateUniqueId },
    {
      $set: {
        status: USER_STATUS.DEACTIVE,
        isActive: "Deactive",
        refreshToken: null,
        updatedBy: actorId,
        deactivatedBy: actorId,
        deactivatedAt: nowUtc,
      },
    },
    { new: true }
  )
    .select(SAFE_PROJECTION)
    .lean();
}

async function findByUniqueId(generateUniqueId) {
  return UserModel.findOne({ generateUniqueId })
    .select(SAFE_PROJECTION)
    .lean();
}

async function findActiveUsers() {
  return UserModel.find({
    $or: [{ status: USER_STATUS.ACTIVE }, { status: { $exists: false }, isActive: "Active" }],
  })
    .select(SAFE_PROJECTION)
    .lean();
}

async function findFilteredActiveUsers(filters = {}) {
  return UserModel.find({
    ...filters,
    $or: [{ status: USER_STATUS.ACTIVE }, { status: { $exists: false }, isActive: "Active" }],
  })
    .select(SAFE_PROJECTION)
    .lean();
}

async function findByEmail(email, excludeUniqueId = null) {
  const query = { email };
  if (excludeUniqueId) query.generateUniqueId = { $ne: excludeUniqueId };
  return UserModel.findOne(query).select("_id generateUniqueId").lean();
}

async function findByMobile(mobile, excludeUniqueId = null) {
  const query = { mobile };
  if (excludeUniqueId) query.generateUniqueId = { $ne: excludeUniqueId };
  return UserModel.findOne(query).select("_id generateUniqueId").lean();
}

async function findByLoginUserId(userID, excludeUniqueId = null) {
  const query = { userID };
  if (excludeUniqueId) query.generateUniqueId = { $ne: excludeUniqueId };
  return UserModel.findOne(query).select("_id").lean();
}

async function recordHistorySnapshot(userSnapshot) {
  return userHistorModel.create({ userHistory: userSnapshot });
}

async function findHistoryByUniqueId(generateUniqueId) {
  return userHistorModel
    .find({ "userHistory.generateUniqueId": generateUniqueId })
    .sort({ _id: 1 })
    .lean();
}

module.exports = {
  createUser,
  updateByUniqueId,
  deactivateByUniqueId,
  findByUniqueId,
  findActiveUsers,
  findFilteredActiveUsers,
  findByEmail,
  findByMobile,
  findByLoginUserId,
  recordHistorySnapshot,
  findHistoryByUniqueId,
};
