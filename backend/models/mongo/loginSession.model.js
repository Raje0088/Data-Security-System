const mongoose = require("mongoose");
const { USER_STATUS } = require("../../config/constants");

const loginSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserModel",
      required: true,
      index: true,
    },
    userCode: {
      type: String,
      required: true,
      trim: true,
    },
    loginAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    logoutAt: {
      type: Date,
      default: null,
    },
    durationSeconds: {
      type: Number,
      default: null,
    },
    ip: {
      type: String,
      default: "",
    },
    location: {
      type: String,
      default: "Unknown",
    },
    lat: {
      type: Number,
      default: null,
    },
    lon: {
      type: Number,
      default: null,
    },
    // 1 = active session, 0 = logged out
    status: {
      type: Number,
      enum: [USER_STATUS.DEACTIVE, USER_STATUS.ACTIVE],
      default: USER_STATUS.ACTIVE,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: "loginSessions",
  }
);

loginSessionSchema.index({ userId: 1, status: 1 });
loginSessionSchema.index({ userId: 1, loginAt: -1 });

const LoginSessionModel =
  mongoose.models.LoginSession ||
  mongoose.model("LoginSession", loginSessionSchema);

module.exports = { LoginSessionModel };
