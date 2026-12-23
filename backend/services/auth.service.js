const bcrypt = require("bcryptjs");
const geoip = require("geoip-lite");
const { UserModel } = require("../models/user");
const { USER_STATUS } = require("../config/constants");
const { MESSAGES } = require("../config/messages");
const { AppError } = require("../utils/AppError");
const {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} = require("../utils/token");
const { toAuthUserDTO } = require("../dto/auth.dto");
const loginSessionRepo = require("../repositories/loginSession.repository");

function extractClientIp(rawIp) {
  let ip = String(rawIp || "").split(",")[0].trim();
  if (ip.startsWith("::ffff:")) {
    ip = ip.slice(7);
  }
  return ip;
}

function isUserDeactivated(user) {
  return user.status === USER_STATUS.DEACTIVE || user.isActive === "Deactive";
}

async function login({ userId, password, rawIp }) {
  const user = await UserModel.findOne({ userID: userId });

  // Generic message prevents account enumeration
  if (!user) {
    throw AppError.unauthorized(MESSAGES.AUTH.INVALID_CREDENTIALS);
  }

  if (isUserDeactivated(user)) {
    throw AppError.forbidden(MESSAGES.AUTH.ACCOUNT_DEACTIVATED);
  }

  const isPasswordMatch = await bcrypt.compare(password, user.password);
  if (!isPasswordMatch) {
    throw AppError.unauthorized(MESSAGES.AUTH.INVALID_CREDENTIALS);
  }

  const ip = extractClientIp(rawIp);
  const geo = geoip.lookup(ip) || { city: "Local Network", ll: [null, null] };

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken();

  // Store only SHA-256 hash of refresh token in DB
  user.refreshToken = hashRefreshToken(refreshToken);
  await user.save();

  await loginSessionRepo.createSession({
    userId: user._id,
    userCode: user.generateUniqueId,
    ip,
    location: geo.city || "Local Network",
    lat: geo.ll?.[0] ?? null,
    lon: geo.ll?.[1] ?? null,
  });

  return {
    accessToken,
    refreshToken,
    user: toAuthUserDTO(user),
  };
}

async function refreshSession(rawRefreshToken) {
  if (!rawRefreshToken) {
    throw AppError.unauthorized(MESSAGES.AUTH.NO_REFRESH_TOKEN);
  }

  const hashed = hashRefreshToken(rawRefreshToken);
  const user = await UserModel.findOne({ refreshToken: hashed });

  if (!user) {
    throw AppError.unauthorized(MESSAGES.AUTH.INVALID_REFRESH_TOKEN);
  }

  if (isUserDeactivated(user)) {
    user.refreshToken = null;
    await user.save();
    throw AppError.forbidden(MESSAGES.AUTH.ACCOUNT_DEACTIVATED);
  }

  // Rotate refresh token on every refresh
  const accessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken();
  user.refreshToken = hashRefreshToken(newRefreshToken);
  await user.save();

  return {
    accessToken,
    refreshToken: newRefreshToken,
    user: toAuthUserDTO(user),
  };
}

async function logout(rawRefreshToken) {
  if (!rawRefreshToken) {
    return null;
  }

  const hashed = hashRefreshToken(rawRefreshToken);
  const user = await UserModel.findOne({ refreshToken: hashed });

  if (!user) {
    return null;
  }

  user.refreshToken = null;
  await user.save();

  return loginSessionRepo.closeLatestActiveSession(user._id);
}

module.exports = {
  login,
  refreshSession,
  logout,
};
