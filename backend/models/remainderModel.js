const mongoose = require("mongoose");
const { RECORD_CATEGORIES, REMINDER_STATUS } = require("../config/constants");

const remainderSchema = new mongoose.Schema(
  {
    client_id: { type: String, index: true },
    userId_db: { type: String, index: true },
    client_name_db: String,
    product_db: String,
    stage_db: String,
    date_db: { type: String, index: true },
    time_db: String,
    status_db: { type: Boolean, default: false, index: true },
    operation_db: { type: String, default: "Schedule" },
    database_db: String,
    taskId_db: String,

    // Normalized lifecycle & shared Client/User fields
    category: {
      type: String,
      enum: [RECORD_CATEGORIES.CLIENT, RECORD_CATEGORIES.USER],
      default: RECORD_CATEGORIES.CLIENT,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(REMINDER_STATUS),
      default: REMINDER_STATUS.PENDING,
      index: true,
    },
    scheduledAt: { type: Date, default: null, index: true },
    note: { type: String, default: "" },
    parentReminderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "remainderModel",
      default: null,
    },
    visitRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "clientHistoryModel",
      default: null,
    },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

remainderSchema.index({ userId_db: 1, category: 1, status: 1, scheduledAt: 1 });

const remainderModel = mongoose.model("remainderModel", remainderSchema);
module.exports = { remainderModel };
