const mongoose = require("mongoose");
const { USER_STATUS } = require("../../config/constants");

const productTargetSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    min: { type: Number, default: 0, min: 0 },
    max: { type: Number, default: 0, min: 0 },
    // Flexible task -> daily count map (e.g., { "New Calls": 10, "Leads": 3 })
    tasks: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  { _id: false }
);

const userExtraTaskSchema = new mongoose.Schema(
  {
    assignToUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserModel",
      required: true,
      index: true,
    },
    assignByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserModel",
      required: true,
    },
    taskType: {
      type: String,
      default: "extra_task",
      trim: true,
    },
    // Grouped per product so min/max and task counts live together cleanly
    productTargets: {
      type: [productTargetSchema],
      default: [],
    },
    // 1 = latest active target, 0 = archived history snapshot
    status: {
      type: Number,
      enum: [USER_STATUS.DEACTIVE, USER_STATUS.ACTIVE],
      default: USER_STATUS.ACTIVE,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: "userExtraTasks",
  }
);

userExtraTaskSchema.index({ assignToUserId: 1, createdAt: -1 });

const UserExtraTaskModel =
  mongoose.models.UserExtraTask ||
  mongoose.model("UserExtraTask", userExtraTaskSchema);

module.exports = {
  UserExtraTaskModel,
  // Backward-compatible alias for legacy imports
  userFormModel: UserExtraTaskModel,
};
