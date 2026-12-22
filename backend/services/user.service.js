const bcrypt = require("bcryptjs");
const { generateUserId } = require("../utils/generateUserId");
const { ROLES, USER_STATUS } = require("../config/constants");
const { MESSAGES } = require("../config/messages");
const { AppError } = require("../utils/AppError");
const { toUserResponseDTO } = require("../dto/user.dto");
const userRepo = require("../repositories/user.repository");

function deriveRoleType(roleName) {
  const normalized = String(roleName || "").toUpperCase().trim();
  if (normalized === "ADMIN" || normalized === "MANAGER") {
    return "Admin";
  }
  return "Executive";
}

function normalizeRole(roleType) {
  return String(roleType || "").toLowerCase().trim();
}

async function ensureUniqueContact({ email, mobile, excludeUniqueId = null }) {
  const [existingMobile, existingEmail] = await Promise.all([
    userRepo.findByMobile(mobile, excludeUniqueId),
    userRepo.findByEmail(email, excludeUniqueId),
  ]);

  if (existingMobile) {
    throw AppError.conflict(MESSAGES.USER.MOBILE_EXISTS);
  }
  if (existingEmail) {
    throw AppError.conflict(MESSAGES.USER.EMAIL_EXISTS);
  }
}

async function createUser(dto, actor) {
  await ensureUniqueContact({ email: dto.email, mobile: dto.mobile });

  const createdBy = actor?.userId || dto.createdById || "system";
  const generateUniqueId = await generateUserId(dto.roleName, createdBy);
  const hashedPassword = await bcrypt.hash(dto.passwordText, 10);

  const created = await userRepo.createUser({
    roleName: dto.roleName,
    roleType: deriveRoleType(dto.roleName),
    name: dto.name,
    mobile: dto.mobile,
    email: dto.email,
    division: dto.division,
    assignProduct: dto.assignProduct,
    generateUniqueId,
    createdBy,
    permissions: dto.permissions,
    create_P: dto.create_P,
    update_P: dto.update_P,
    delete_P: dto.delete_P,
    edit_P: dto.edit_P,
    view_P: dto.view_P,
    uploadFile_P: dto.uploadFile_P,
    download_P: dto.download_P,
    userID: dto.userID,
    password: hashedPassword,
    status: USER_STATUS.ACTIVE,
    isActive: "Active",
  });

  const safeUser = toUserResponseDTO(created);
  await userRepo.recordHistorySnapshot(safeUser);
  return safeUser;
}

async function updateUser(id, dto, actor) {
  const existing = await userRepo.findByUniqueId(id);
  if (!existing) {
    throw AppError.notFound(MESSAGES.USER.NOT_FOUND);
  }

  await ensureUniqueContact({
    email: dto.email,
    mobile: dto.mobile,
    excludeUniqueId: id,
  });

  const updateFields = {
    roleName: dto.roleName,
    roleType: deriveRoleType(dto.roleName),
    name: dto.name,
    mobile: dto.mobile,
    email: dto.email,
    division: dto.division,
    assignProduct: dto.assignProduct,
    updatedBy: actor?.userId || dto.updatedById || "system",
    permissions: dto.permissions,
    create_P: dto.create_P,
    update_P: dto.update_P,
    delete_P: dto.delete_P,
    edit_P: dto.edit_P,
    view_P: dto.view_P,
    uploadFile_P: dto.uploadFile_P,
    download_P: dto.download_P,
    ...(dto.userID ? { userID: dto.userID } : {}),
  };

  // Only re-hash and overwrite password when a new password is explicitly provided
  if (dto.passwordText) {
    updateFields.password = await bcrypt.hash(dto.passwordText, 10);
  }

  const updated = await userRepo.updateByUniqueId(id, updateFields);
  const safeUser = toUserResponseDTO(updated);
  await userRepo.recordHistorySnapshot(safeUser);
  return safeUser;
}

async function listActiveUsers() {
  const users = await userRepo.findActiveUsers();
  return users.map(toUserResponseDTO);
}

async function getUserByUniqueId(id) {
  const user = await userRepo.findByUniqueId(id);
  if (!user) {
    throw AppError.notFound(MESSAGES.USER.NOT_FOUND);
  }
  return toUserResponseDTO(user);
}

async function filterUsers(query = {}) {
  const filters = {};
  if (query.searchField) filters.generateUniqueId = String(query.searchField).trim();
  if (query.name) filters.name = { $regex: String(query.name).trim(), $options: "i" };
  if (query.email) filters.email = { $regex: String(query.email).trim(), $options: "i" };
  if (query.mobile) filters.mobile = String(query.mobile).trim();

  const users = await userRepo.findFilteredActiveUsers(filters);
  return users.map(toUserResponseDTO);
}

async function checkUserIdExists(userId, excludeUniqueId = null) {
  if (!userId || !String(userId).trim()) {
    throw AppError.badRequest(MESSAGES.USER.USER_ID_REQUIRED);
  }
  const found = await userRepo.findByLoginUserId(
    String(userId).trim(),
    excludeUniqueId || null
  );
  return Boolean(found);
}

async function deactivateUser(id, actor) {
  const existing = await userRepo.findByUniqueId(id);
  if (!existing) {
    throw AppError.notFound(MESSAGES.USER.NOT_FOUND);
  }

  if (normalizeRole(existing.roleType) === ROLES.SUPERADMIN) {
    throw AppError.forbidden(MESSAGES.USER.CANNOT_DEACTIVATE_SUPERADMIN);
  }

  if (actor?.userId && actor.userId === existing.generateUniqueId) {
    throw AppError.badRequest(MESSAGES.USER.CANNOT_DEACTIVATE_SELF);
  }

  const deactivated = await userRepo.deactivateByUniqueId(
    id,
    actor?.userId || "system"
  );
  const safeUser = toUserResponseDTO(deactivated);
  await userRepo.recordHistorySnapshot(safeUser);
  return safeUser;
}

async function getUserHistory(id) {
  return userRepo.findHistoryByUniqueId(id);
}

module.exports = {
  createUser,
  updateUser,
  listActiveUsers,
  getUserByUniqueId,
  filterUsers,
  checkUserIdExists,
  deactivateUser,
  getUserHistory,
};
