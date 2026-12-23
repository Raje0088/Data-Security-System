const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { config } = require("../config");

const ACCESS_TOKEN_EXPIRY = "15m";
const REFRESH_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getPermissionsObject(userData) {
  if (userData.permissions instanceof Map) {
    return Object.fromEntries(userData.permissions.entries());
  }
  if (userData.permissions && typeof userData.permissions === "object") {
    return { ...userData.permissions };
  }
  return {};
}

function generateAccessToken(userData) {
  const permissions = getPermissionsObject(userData);
  return jwt.sign(
    {
      userId: userData.generateUniqueId,
      userName: userData.name,
      roleType: userData.roleType,
      permissions,
      // Backward-compatible legacy permission object
      permission: {
        create_P: Boolean(permissions.createUser ?? userData.create_P),
        uploadFile_P: Boolean(permissions.uploadFile ?? userData.uploadFile_P),
        download_P: Boolean(permissions.download ?? userData.download_P),
        delete_P: Boolean(permissions.deleteUser ?? userData.delete_P),
      },
    },
    process.env.SECRET_ACCESS_TOKEN,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, process.env.SECRET_ACCESS_TOKEN);
}

function generateRefreshToken() {
  return crypto.randomBytes(64).toString("hex");
}

function hashRefreshToken(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}

function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: config.isProduction ? "none" : "lax",
    path: "/",
    maxAge: REFRESH_TOKEN_MAX_AGE_MS,
  };
}

function getClearRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: config.isProduction ? "none" : "lax",
    path: "/",
  };
}

module.exports = {
  REFRESH_TOKEN_MAX_AGE_MS,
  generateAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  getRefreshCookieOptions,
  getClearRefreshCookieOptions,
};
