const { LoginSessionModel } = require("../models/mongo/loginSession.model");
const { USER_STATUS } = require("../config/constants");

async function createSession({ userId, userCode, ip, location, lat, lon }) {
  return LoginSessionModel.create({
    userId,
    userCode,
    loginAt: new Date(),
    ip,
    location,
    lat,
    lon,
    status: USER_STATUS.ACTIVE,
  });
}

async function closeLatestActiveSession(userId) {
  const active = await LoginSessionModel.findOne({
    userId,
    status: USER_STATUS.ACTIVE,
  }).sort({ loginAt: -1 });

  if (!active) return null;

  const logoutAt = new Date();
  const durationSeconds = Math.max(
    0,
    Math.floor((logoutAt.getTime() - active.loginAt.getTime()) / 1000)
  );

  active.logoutAt = logoutAt;
  active.durationSeconds = durationSeconds;
  active.status = USER_STATUS.DEACTIVE;
  await active.save();
  return active.toObject();
}

module.exports = {
  createSession,
  closeLatestActiveSession,
};
