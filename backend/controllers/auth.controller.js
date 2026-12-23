const { MESSAGES } = require("../config/messages");
const { parseLoginDTO } = require("../dto/auth.dto");
const {
  getRefreshCookieOptions,
  getClearRefreshCookieOptions,
} = require("../utils/token");
const authService = require("../services/auth.service");

async function login(req, res) {
  const { userId, password } = parseLoginDTO(req.body);
  const rawIp =
    req.ip || req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "";

  const result = await authService.login({ userId, password, rawIp });

  res.cookie("refreshToken", result.refreshToken, getRefreshCookieOptions());

  // Preserve top-level `accessToken` for existing frontend Login.jsx compatibility
  return res.status(200).json({
    success: true,
    message: MESSAGES.AUTH.LOGIN_SUCCESS,
    accessToken: result.accessToken,
    user: result.user,
  });
}

async function refresh(req, res) {
  const token = req.cookies?.refreshToken;
  try {
    const result = await authService.refreshSession(token);
    res.cookie("refreshToken", result.refreshToken, getRefreshCookieOptions());

    // Preserve top-level `accessToken` for existing apiClient.js / AuthContext.jsx
    return res.status(200).json({
      success: true,
      accessToken: result.accessToken,
      user: result.user,
    });
  } catch (err) {
    res.clearCookie("refreshToken", getClearRefreshCookieOptions());
    throw err;
  }
}

async function logout(req, res) {
  const token = req.cookies?.refreshToken;
  await authService.logout(token);
  res.clearCookie("refreshToken", getClearRefreshCookieOptions());

  return res.status(200).json({
    success: true,
    message: MESSAGES.AUTH.LOGOUT_SUCCESS,
  });
}

async function decode(req, res) {
  // Preserve `userData` key for existing AuthContext.jsx
  return res.status(200).json({
    success: true,
    userData: req.user,
  });
}

module.exports = {
  login,
  refresh,
  logout,
  decode,
};
